import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Check,
  ChevronsUpDown,
  ExternalLink,
  Loader2,
  LogOut,
  MessageSquare,
  MonitorSmartphone,
  MoreVertical,
  Save,
  SlidersHorizontal,
  History as HistoryIcon,
  UploadCloud,
} from 'lucide-react';
import { api, streamAgent } from '@/lib/api';
import type { AgentToolName, CmsDocument, CmsRevision, Json, SessionInfo, VoiceStatus } from '@/lib/api-types';
import type { CmsDocumentContent } from '@/content/default-content';
import { cloneContent, setAtPath } from '@/content/editor-utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ChatPanel } from '@/components/editor/ChatPanel';
import { ListenBar } from '@/components/editor/ListenBar';
import { EditorLogin } from '@/components/editor/EditorLogin';
import { FieldsPanel } from '@/components/editor/FieldsPanel';
import { HistoryPanel } from '@/components/editor/HistoryPanel';
import { PreviewPanel } from '@/components/editor/PreviewPanel';
import type { ChatEntry, EditorTab } from '@/components/editor/types';

const TABS: Array<{ id: EditorTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'chat', label: 'AI', icon: MessageSquare },
  { id: 'fields', label: 'Fields', icon: SlidersHorizontal },
  { id: 'preview', label: 'Preview', icon: MonitorSmartphone },
  { id: 'history', label: 'History', icon: HistoryIcon },
];

function useIsWide() {
  const [wide, setWide] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia('(min-width: 1024px)').matches,
  );
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const update = () => setWide(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return wide;
}

let entryCounter = 0;
const nextId = () => `entry-${(entryCounter += 1)}`;

/**
 * The site editor, served at both /edit and /admin.
 *
 * One screen, laid out for a phone first: a document, four tabs, and a composer
 * within reach of a thumb. On a wide screen the same panels sit side by side.
 * /edit opens on the assistant, /admin opens on the fields, which is the only
 * difference between the two.
 */
export default function Editor({ defaultTab = 'chat' }: { defaultTab?: EditorTab }) {
  const { pathname } = useLocation();
  const basePath = pathname.startsWith('/edit') ? '/edit' : '/admin';
  const wide = useIsWide();

  const [session, setSession] = useState<SessionInfo | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  const [documents, setDocuments] = useState<CmsDocument[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [draft, setDraft] = useState<CmsDocumentContent>({});
  const [revisions, setRevisions] = useState<CmsRevision[]>([]);

  const [tab, setTab] = useState<EditorTab>(defaultTab);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [changedFields, setChangedFields] = useState<string[]>([]);

  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [prompt, setPrompt] = useState('');
  const [running, setRunning] = useState(false);
  const [agent, setAgent] = useState<{ configured: boolean; tools: AgentToolName[] }>({
    configured: false,
    tools: [],
  });

  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const previewRef = useRef<HTMLIFrameElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [voice, setVoice] = useState<VoiceStatus | null>(null);
  const voiceSeen = useRef(new Set<string>());

  const selected = useMemo(
    () => documents.find(document => document.key === selectedKey) ?? null,
    [documents, selectedKey],
  );

  const dirty = useMemo(
    () => Boolean(selected) && JSON.stringify(draft) !== JSON.stringify(selected?.draft_content ?? {}),
    [draft, selected],
  );

  const loadDocuments = useCallback(async (preferredKey?: string) => {
    const rows = await api.documents();
    setDocuments(rows);
    setSelectedKey(current => preferredKey || current || rows[0]?.key || '');
    return rows;
  }, []);

  const loadRevisions = useCallback(async (documentKey: string) => {
    try {
      setRevisions(await api.revisions(documentKey));
    } catch {
      setRevisions([]);
    }
  }, []);

  const verifySession = useCallback(
    async (next: SessionInfo | null) => {
      setSession(next?.email ? next : null);
      setAuthorized(next?.isAdmin === true);
      setAuthReady(true);
      if (!next?.isAdmin) return;
      try {
        await loadDocuments();
        setAgent(await api.agentStatus());
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Could not load CMS content.');
      }
    },
    [loadDocuments],
  );

  useEffect(() => {
    void api
      .session()
      .then(verifySession)
      .catch(() => verifySession(null));
  }, [verifySession]);

  // Switching documents starts a clean turn: the assistant only ever works on
  // the section that is open, so carrying the transcript across would be a lie.
  useEffect(() => {
    if (!selected) return;
    setDraft(cloneContent(selected.draft_content));
    setSelectedFields([]);
    setChangedFields([]);
    setEntries([]);
    void loadRevisions(selected.key);
  }, [selected?.key, loadRevisions]); // eslint-disable-line react-hooks/exhaustive-deps

  // A tap in the preview selects the field behind it, which is the quickest way
  // to point the assistant at something on a phone.
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== 'cms:select') return;
      const { document: documentKey, field } = event.data as { document: string; field: string };
      setSelectedKey(documentKey);
      setSelectedFields(current => (current.includes(field) ? current : [...current, field]));
      setTab('chat');
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!authorized) return undefined;
    let stop = false;
    const tick = async () => {
      try {
        const next = await api.voiceStatus();
        if (stop) return;
        setVoice(next);
        for (const event of next.events || []) {
          const id = `${event.at || ''}:${event.type}:${event.text || event.document || ''}`;
          if (voiceSeen.current.has(id)) continue;
          voiceSeen.current.add(id);
          if (event.type === 'heard' && event.text) {
            setEntries(current => [...current, { kind: 'heard', id: nextId(), text: event.text || '' }]);
          } else if (event.type === 'published') {
            setEntries(current => [
              ...current,
              {
                kind: 'assistant',
                id: nextId(),
                text: event.text || `Live update on ${event.title || 'the site'} from the listen line.`,
              },
            ]);
            void loadDocuments(event.document);
            void loadRevisions(event.document || selectedKey);
            refreshPreview();
            showNotice(event.text || 'Published from the listen line');
          } else if (event.type === 'error' && event.text) {
            setEntries(current => [...current, { kind: 'error', id: nextId(), text: event.text || '' }]);
          }
        }
      } catch {
        /* keep polling */
      }
    };
    const id = window.setInterval(tick, 1200);
    void tick();
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [authorized, loadDocuments, loadRevisions, selectedKey]);

  function showNotice(message: string) {
    setNotice(message);
    setError('');
    window.setTimeout(() => setNotice(''), 3500);
  }

  function refreshPreview() {
    previewRef.current?.contentWindow?.postMessage({ type: 'cms:refresh' }, window.location.origin);
  }

  async function persistDraft(announce: boolean): Promise<boolean> {
    if (!selected) return false;
    setError('');
    try {
      await api.saveDraft(selected.key, draft as Json);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save the draft');
      return false;
    }
    await loadDocuments(selected.key);
    setChangedFields([]);
    refreshPreview();
    if (announce) showNotice('Draft saved');
    return true;
  }

  async function saveDraft() {
    setBusy('save');
    await persistDraft(true);
    setBusy('');
  }

  async function publish() {
    if (!selected) return;
    if (!window.confirm(`Publish ${selected.title} to the live site?`)) return;
    setBusy('publish');
    try {
      if (!(await persistDraft(false))) return;
      await api.publish(selected.key, `Published from ${basePath}`);
      await loadDocuments(selected.key);
      await loadRevisions(selected.key);
      refreshPreview();
      showNotice('Published to the live site');
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : 'Could not publish');
    } finally {
      setBusy('');
    }
  }

  async function restore(revision: CmsRevision) {
    if (!selected || !window.confirm(`Load version ${revision.version} into the draft?`)) return;
    setBusy(`restore-${revision.id}`);
    try {
      await api.restoreRevision(revision.id);
      const rows = await loadDocuments(selected.key);
      const next = rows.find(row => row.key === selected.key);
      if (next) setDraft(cloneContent(next.draft_content));
      refreshPreview();
      showNotice(`Version ${revision.version} loaded into the draft`);
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : 'Could not restore');
    } finally {
      setBusy('');
    }
  }

  async function upload(path: string, file: File) {
    setBusy(`upload-${path}`);
    try {
      const { url } = await api.uploadImage(selectedKey, file);
      setDraft(current => setAtPath(current, path, url));
      showNotice('Image uploaded — save the draft to keep it');
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Upload failed');
    } finally {
      setBusy('');
    }
  }

  async function ask() {
    const instruction = prompt.trim();
    if (!selected || !instruction || running) return;

    const fields = selectedFields;
    const history = entries
      .filter(entry => entry.kind === 'user' || entry.kind === 'assistant')
      .slice(-8)
      .map(entry => ({
        role: entry.kind as 'user' | 'assistant',
        content: (entry as { text: string }).text,
      }));

    setEntries(current => [...current, { kind: 'user', id: nextId(), text: instruction, fields }]);
    setPrompt('');
    setSelectedFields([]);
    setRunning(true);
    setError('');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const stream = streamAgent(
        {
          documentKey: selected.key,
          content: draft as Json,
          prompt: instruction,
          selectedFields: fields,
          history,
        },
        controller.signal,
      );

      for await (const event of stream) {
        if (event.type === 'tool_call') {
          setEntries(current => [
            ...current,
            {
              kind: 'tool',
              id: event.id,
              name: event.name,
              args: event.arguments,
              status: 'running',
              summary: '',
              detail: null,
            },
          ]);
        } else if (event.type === 'tool_result') {
          setEntries(current =>
            current.map(entry =>
              entry.kind === 'tool' && entry.id === event.id
                ? { ...entry, status: event.ok ? 'ok' : 'error', summary: event.summary, detail: event.detail }
                : entry,
            ),
          );
        } else if (event.type === 'patch') {
          setDraft(cloneContent(event.content));
          setChangedFields(event.applied.map(change => change.path));
          setEntries(current => [
            ...current.filter(entry => entry.kind !== 'patch' || entry.id !== 'patch-current'),
            { kind: 'patch', id: 'patch-current', applied: event.applied, note: event.note },
          ]);
        } else if (event.type === 'message') {
          setEntries(current => [...current, { kind: 'assistant', id: nextId(), text: event.text }]);
        } else if (event.type === 'error') {
          setEntries(current => [...current, { kind: 'error', id: nextId(), text: event.message }]);
        }
      }
    } catch (askError) {
      setEntries(current => [
        ...current,
        {
          kind: 'error',
          id: nextId(),
          text: askError instanceof Error ? askError.message : 'The assistant could not finish that request',
        },
      ]);
    } finally {
      abortRef.current = null;
      setRunning(false);
      // A patch id is only unique within its turn.
      setEntries(current =>
        current.map(entry => (entry.kind === 'patch' && entry.id === 'patch-current' ? { ...entry, id: nextId() } : entry)),
      );
    }
  }

  function stop() {
    abortRef.current?.abort();
    abortRef.current = null;
    setRunning(false);
  }

  async function signOut() {
    await api.signOut().catch(() => undefined);
    setSession(null);
    setAuthorized(false);
    setDocuments([]);
  }

  if (!authReady) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[#070b12]">
        <Loader2 className="h-8 w-8 animate-spin text-[#FF1A1A]" />
      </div>
    );
  }

  if (!session) return <EditorLogin onSession={next => void verifySession(next)} />;

  if (!authorized) {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#070b12] px-5 text-white">
        <div className="max-w-md text-center">
          <h1 className="font-oswald text-2xl uppercase">Access denied</h1>
          <p className="mt-2 text-slate-400">
            This account is signed in but is not on the CMS administrator allowlist.
          </p>
          <Button className="mt-6" variant="outline" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </main>
    );
  }

  const centerTab: EditorTab = wide && tab === 'preview' ? 'chat' : tab;
  const previewSrc = `${basePath}/preview`;

  const chat = (
    <ChatPanel
      documentTitle={selected?.title ?? 'this section'}
      entries={entries}
      running={running}
      configured={agent.configured}
      tools={agent.tools}
      prompt={prompt}
      selectedFields={selectedFields}
      onPromptChange={setPrompt}
      onRemoveField={path => setSelectedFields(current => current.filter(field => field !== path))}
      onSubmit={() => void ask()}
      onStop={stop}
      onReviewChanges={() => setTab('fields')}
      pendingChanges={dirty ? Math.max(changedFields.length, 1) : 0}
    />
  );

  const fields = selected ? (
    <FieldsPanel
      draft={draft}
      selectedFields={selectedFields}
      changedFields={changedFields}
      onToggleSelect={path =>
        setSelectedFields(current =>
          current.includes(path) ? current.filter(field => field !== path) : [...current, path],
        )
      }
      onChange={(path, value) => setDraft(current => setAtPath(current, path, value))}
      onUpload={upload}
    />
  ) : (
    <p className="p-6 text-sm text-slate-500">No CMS documents found. Apply the database migration first.</p>
  );

  const history = <HistoryPanel revisions={revisions} busy={busy} onRestore={revision => void restore(revision)} />;
  const preview = <PreviewPanel ref={previewRef} src={previewSrc} saved={!dirty} onRefresh={refreshPreview} />;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#070b12] text-slate-100">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-white/10 bg-[#0d131d] px-3">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-1.5 text-left hover:bg-white/5"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#FF1A1A] font-oswald text-sm font-bold">
            LP
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-oswald text-sm uppercase leading-tight">
              {selected?.title ?? 'Site editor'}
            </span>
            <span className="block truncate text-[11px] leading-tight text-slate-500">
              {dirty ? 'Unsaved draft changes' : `Draft v${selected?.version ?? 0}`}
            </span>
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-500" />
        </button>

        <Button
          size="sm"
          variant="outline"
          onClick={() => void saveDraft()}
          disabled={Boolean(busy) || !dirty}
          className="h-9 shrink-0 border-white/15 px-2.5 sm:px-3"
        >
          {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span className="ml-1.5 hidden sm:inline">Save</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost" aria-label="More actions" className="h-9 w-9 shrink-0 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onSelect={() => void publish()} disabled={Boolean(busy) || !selected}>
              <UploadCloud className="mr-2 h-4 w-4" /> Publish to the live site
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href="/" target="_blank" rel="noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" /> Open the live site
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled className="text-[11px] opacity-100">
              {session.email}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void signOut()}>
              <LogOut className="mr-2 h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <ListenBar voice={voice} />

      {(notice || error) && (
        <p
          role={error ? 'alert' : 'status'}
          className={`shrink-0 px-4 py-2 text-xs ${
            error ? 'bg-red-500/10 text-red-300' : 'bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {error ? (
            error
          ) : (
            <span className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" />
              {notice}
            </span>
          )}
        </p>
      )}

      <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 bg-[#0d131d] px-2" aria-label="Editor sections">
        {TABS.filter(item => !(wide && item.id === 'preview')).map(item => {
          const active = centerTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-xs font-medium transition-colors ${
                active ? 'border-[#FF1A1A] text-white' : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
              {item.id === 'fields' && changedFields.length > 0 && (
                <span className="rounded-full bg-emerald-500/20 px-1.5 text-[10px] text-emerald-300">
                  {changedFields.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <main className="flex min-h-0 flex-1 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-1 flex-col lg:border-r lg:border-white/10">
          {centerTab === 'chat' && chat}
          {centerTab === 'fields' && fields}
          {centerTab === 'history' && history}
          {centerTab === 'preview' && preview}
        </div>
        {wide && <div className="flex min-w-0 flex-col">{preview}</div>}
      </main>

      <Sheet open={pickerOpen} onOpenChange={setPickerOpen}>
        <SheetContent side="left" className="w-[85vw] max-w-xs border-white/10 bg-[#0a1018] p-0 text-slate-100">
          <SheetHeader className="border-b border-white/10 p-4 text-left">
            <SheetTitle className="font-oswald text-base uppercase text-white">Sections</SheetTitle>
          </SheetHeader>
          <div className="overflow-y-auto p-2">
            {documents.map(document => (
              <button
                key={document.id}
                type="button"
                onClick={() => {
                  setSelectedKey(document.key);
                  setPickerOpen(false);
                }}
                className={`mb-1 w-full rounded-lg px-3 py-3 text-left text-sm ${
                  selectedKey === document.key ? 'bg-[#FF1A1A]/15 text-red-300' : 'text-slate-400 hover:bg-white/5'
                }`}
              >
                <span className="block font-medium">{document.title}</span>
                <span className="mt-0.5 block text-[11px] text-slate-500">{document.description}</span>
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
