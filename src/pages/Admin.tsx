import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Clock3,
  ExternalLink,
  ImagePlus,
  Loader2,
  LogOut,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  UploadCloud,
} from 'lucide-react';
import { api } from '@/lib/api';
import type { CmsDocument, CmsRevision, Json, SessionInfo } from '@/lib/api-types';
import type { CmsDocumentContent } from '@/content/default-content';
import { cloneContent, fieldLabel, setAtPath } from '@/content/editor-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

function Login({ onSession }: { onSession: (session: SessionInfo) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      onSession(await api.signIn(email, password));
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#070b12] text-white grid place-items-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm bg-[#101722] border border-white/10 rounded-2xl p-7 shadow-2xl">
        <div className="w-11 h-11 rounded-xl bg-[#FF1A1A] grid place-items-center font-oswald font-bold mb-5">LP</div>
        <h1 className="font-oswald uppercase text-2xl">Site editor</h1>
        <p className="text-slate-400 text-sm mt-1 mb-6">Sign in with an approved administrator account.</p>
        <div className="space-y-4">
          <div>
            <Label htmlFor="admin-email">Email</Label>
            <Input id="admin-email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1.5 bg-slate-950 border-slate-700" />
          </div>
          <div>
            <Label htmlFor="admin-password">Password</Label>
            <Input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required className="mt-1.5 bg-slate-950 border-slate-700" />
          </div>
        </div>
        {error && <p role="alert" className="text-red-400 text-sm mt-4">{error}</p>}
        <Button type="submit" disabled={loading} className="w-full mt-6 bg-[#FF1A1A] hover:bg-red-600">
          {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Sign in
        </Button>
      </form>
    </main>
  );
}

interface FieldEditorProps {
  value: unknown;
  path?: string;
  selectedPath: string;
  onChange: (path: string, value: unknown) => void;
  onUpload: (path: string, file: File) => Promise<void>;
}

function FieldEditor({ value, path = '', selectedPath, onChange, onUpload }: FieldEditorProps) {
  const uploadRef = useRef<HTMLInputElement>(null);

  if (Array.isArray(value)) {
    return (
      <fieldset className="border border-slate-700/80 rounded-xl p-4 space-y-4">
        <legend className="px-2 text-xs uppercase tracking-wider text-slate-400">{fieldLabel(path)}</legend>
        {value.map((item, index) => (
          <div key={index} className="border-l-2 border-slate-700 pl-4">
            <FieldEditor value={item} path={`${path}.${index}`} selectedPath={selectedPath} onChange={onChange} onUpload={onUpload} />
          </div>
        ))}
      </fieldset>
    );
  }

  if (value && typeof value === 'object') {
    return (
      <div className={path ? 'space-y-4' : 'space-y-5'}>
        {path && <h3 className="text-xs uppercase tracking-wider text-slate-400">{fieldLabel(path)}</h3>}
        {Object.entries(value).map(([key, child]) => (
          <FieldEditor key={key} value={child} path={path ? `${path}.${key}` : key} selectedPath={selectedPath} onChange={onChange} onUpload={onUpload} />
        ))}
      </div>
    );
  }

  const isSelected = selectedPath === path;
  const isMedia = /(?:image|logo).*url$/i.test(path);
  const stringValue = value == null ? '' : String(value);
  const multiline = stringValue.length > 90 || /(?:body|description|intro|statement|paragraph|outro)/i.test(path);

  return (
    <div id={`field-${path.replaceAll('.', '-')}`} className={`rounded-xl transition-all ${isSelected ? 'ring-2 ring-[#FF1A1A] bg-red-500/5 p-3' : ''}`}>
      <div className="flex items-center justify-between gap-3 mb-1.5">
        <Label htmlFor={`cms-${path}`}>{fieldLabel(path)}</Label>
        {isMedia && (
          <>
            <input ref={uploadRef} className="hidden" type="file" accept="image/*" onChange={event => {
              const file = event.target.files?.[0];
              if (file) void onUpload(path, file);
              event.currentTarget.value = '';
            }} />
            <button type="button" onClick={() => uploadRef.current?.click()} className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
              <ImagePlus className="w-3.5 h-3.5" /> Upload
            </button>
          </>
        )}
      </div>
      {typeof value === 'boolean' ? (
        <button type="button" onClick={() => onChange(path, !value)} className={`px-3 py-1.5 rounded-lg text-sm ${value ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
          {value ? 'Enabled' : 'Disabled'}
        </button>
      ) : multiline ? (
        <Textarea id={`cms-${path}`} value={stringValue} onChange={e => onChange(path, e.target.value)} rows={Math.min(8, Math.max(3, Math.ceil(stringValue.length / 75)))} className="bg-slate-950 border-slate-700" />
      ) : (
        <Input id={`cms-${path}`} value={stringValue} onChange={e => onChange(path, typeof value === 'number' ? Number(e.target.value) : e.target.value)} className="bg-slate-950 border-slate-700" />
      )}
    </div>
  );
}

export default function Admin() {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [documents, setDocuments] = useState<CmsDocument[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [draft, setDraft] = useState<CmsDocumentContent>({});
  const [selectedField, setSelectedField] = useState('');
  const [revisions, setRevisions] = useState<CmsRevision[]>([]);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiKey, setAiKey] = useState(() => sessionStorage.getItem('cms_anthropic_key') ?? '');
  const previewRef = useRef<HTMLIFrameElement>(null);

  const selected = useMemo(
    () => documents.find(document => document.key === selectedKey) ?? null,
    [documents, selectedKey],
  );

  const loadDocuments = useCallback(async (preferredKey?: string) => {
    const rows = await api.documents();
    setDocuments(rows);
    const key = preferredKey || selectedKey || rows[0]?.key || '';
    setSelectedKey(key);
    const next = rows.find(row => row.key === key);
    if (next) setDraft(cloneContent(next.draft_content));
  }, [selectedKey]);

  const loadRevisions = useCallback(async (documentKey: string) => {
    try {
      setRevisions(await api.revisions(documentKey));
    } catch {
      setRevisions([]);
    }
  }, []);

  async function verifySession(nextSession: SessionInfo | null) {
    setSession(nextSession?.email ? nextSession : null);
    setAuthorized(nextSession?.isAdmin === true);
    setAuthReady(true);
    if (nextSession?.isAdmin) {
      try {
        await loadDocuments();
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Could not load CMS content.');
      }
    }
  }

  async function signOut() {
    await api.signOut().catch(() => undefined);
    setSession(null);
    setAuthorized(false);
    setDocuments([]);
  }

  useEffect(() => {
    void api
      .session()
      .then(verifySession)
      .catch(() => verifySession(null));
    // verifySession is intentionally tied to the initial auth check, not to
    // render identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selected) {
      setDraft(cloneContent(selected.draft_content));
      void loadRevisions(selected.key);
    }
  }, [selected, loadRevisions]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== 'cms:select') return;
      const { document: documentKey, field } = event.data as { document: string; field: string };
      setSelectedKey(documentKey);
      setSelectedField(field);
      requestAnimationFrame(() => document.getElementById(`field-${field.replaceAll('.', '-')}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  function showNotice(message: string) {
    setNotice(message);
    setError('');
    window.setTimeout(() => setNotice(''), 3500);
  }

  function refreshPreview() {
    previewRef.current?.contentWindow?.postMessage({ type: 'cms:refresh' }, window.location.origin);
  }

  async function persistDraft(showSuccess: boolean): Promise<boolean> {
    if (!selected) return false;
    setError('');
    try {
      await api.saveDraft(selected.key, draft as Json);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not save the draft');
      return false;
    }
    await loadDocuments(selected.key);
    refreshPreview();
    if (showSuccess) showNotice('Draft saved');
    return true;
  }

  async function saveDraft() {
    setBusy('save');
    await persistDraft(true);
    setBusy('');
  }

  async function publish() {
    if (!selected) return;
    setBusy('publish');
    const saved = await persistDraft(false);
    if (!saved) {
      setBusy('');
      return;
    }
    try {
      await api.publish(selected.key, 'Published from /admin');
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : 'Could not publish');
      return;
    } finally {
      setBusy('');
    }
    await loadDocuments(selected.key);
    await loadRevisions(selected.key);
    refreshPreview();
    showNotice('Published to the live site');
  }

  async function restore(revision: CmsRevision) {
    if (!selected || !window.confirm(`Restore version ${revision.version} into the draft?`)) return;
    setBusy(`restore-${revision.id}`);
    try {
      await api.restoreRevision(revision.id);
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : 'Could not restore');
      return;
    } finally {
      setBusy('');
    }
    await loadDocuments(selected.key);
    refreshPreview();
    showNotice(`Version ${revision.version} restored to draft`);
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

  async function askAi() {
    if (!selected || !session || !aiPrompt.trim() || !aiKey.trim()) return;
    setBusy('ai');
    setError('');
    sessionStorage.setItem('cms_anthropic_key', aiKey);
    try {
      const content = await api.editWithAi({
        apiKey: aiKey,
        documentTitle: selected.title,
        content: draft as Json,
        selectedField,
        prompt: aiPrompt,
      });
      setDraft(content as CmsDocumentContent);
      setAiPrompt('');
      showNotice('AI changes applied to the draft — review and save');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'AI request failed');
    } finally {
      setBusy('');
    }
  }

  if (!authReady) {
    return <div className="min-h-screen bg-[#070b12] grid place-items-center"><Loader2 className="w-8 h-8 text-[#FF1A1A] animate-spin" /></div>;
  }
  if (!session) return <Login onSession={nextSession => void verifySession(nextSession)} />;
  if (!authorized) {
    return (
      <main className="min-h-screen bg-[#070b12] text-white grid place-items-center p-6">
        <div className="max-w-md text-center">
          <h1 className="font-oswald text-2xl uppercase">Access denied</h1>
          <p className="text-slate-400 mt-2">This account is authenticated but is not on the CMS administrator allowlist.</p>
          <Button className="mt-6" variant="outline" onClick={() => void signOut()}>Sign out</Button>
        </div>
      </main>
    );
  }

  return (
    <div className="h-screen bg-[#070b12] text-slate-100 flex flex-col overflow-hidden">
      <header className="h-16 shrink-0 border-b border-white/10 bg-[#0d131d] px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#FF1A1A] grid place-items-center font-oswald font-bold">LP</div>
          <div>
            <h1 className="font-oswald uppercase leading-none">LoopPeriodization CMS</h1>
            <p className="text-[11px] text-slate-500 mt-1">{session.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {notice && <span className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400 mr-2"><Check className="w-3.5 h-3.5" />{notice}</span>}
          <a href="/" target="_blank" rel="noreferrer" className="p-2 text-slate-400 hover:text-white" title="Open live site"><ExternalLink className="w-4 h-4" /></a>
          <Button size="sm" variant="ghost" onClick={() => void signOut()}><LogOut className="w-4 h-4 mr-1.5" /> Sign out</Button>
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-[220px_minmax(360px,520px)_1fr]">
        <nav className="border-r border-white/10 bg-[#0a1018] p-3 overflow-y-auto">
          <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500 px-2 py-2">Content</p>
          {documents.map(document => (
            <button key={document.id} onClick={() => { setSelectedKey(document.key); setSelectedField(''); }} className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left text-sm mb-1 ${selectedKey === document.key ? 'bg-red-500/15 text-red-300' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
              <span>{document.title}</span><ChevronRight className="w-3.5 h-3.5" />
            </button>
          ))}
        </nav>

        <section className="border-r border-white/10 bg-[#101722] overflow-y-auto">
          {selected ? (
            <>
              <div className="sticky top-0 z-10 bg-[#101722]/95 backdrop-blur border-b border-white/10 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><h2 className="font-semibold">{selected.title}</h2><p className="text-xs text-slate-500 mt-1">{selected.description}</p></div>
                  <span className="text-[10px] text-slate-500 border border-slate-700 rounded px-2 py-1">v{selected.version}</span>
                </div>
                <div className="flex gap-2 mt-4">
                  <Button size="sm" variant="outline" onClick={saveDraft} disabled={Boolean(busy)}><Save className="w-3.5 h-3.5 mr-1.5" />Save draft</Button>
                  <Button size="sm" onClick={publish} disabled={Boolean(busy)} className="bg-[#FF1A1A] hover:bg-red-600"><UploadCloud className="w-3.5 h-3.5 mr-1.5" />Publish</Button>
                </div>
                {error && <p role="alert" className="text-xs text-red-400 mt-3 bg-red-500/10 border border-red-500/20 rounded p-2">{error}</p>}
              </div>

              <div className="p-4 space-y-7">
                <FieldEditor value={draft} selectedPath={selectedField} onChange={(path, value) => setDraft(current => setAtPath(current, path, value))} onUpload={upload} />

                <div className="border-t border-white/10 pt-6">
                  <h3 className="font-semibold text-sm flex items-center gap-2"><Send className="w-4 h-4 text-purple-400" />AI assistant</h3>
                  <p className="text-xs text-slate-500 mt-1">Changes are applied to the draft only. Review before saving.</p>
                  <Input type="password" placeholder="Anthropic API key (kept in this browser session)" value={aiKey} onChange={e => setAiKey(e.target.value)} className="mt-3 bg-slate-950 border-slate-700" />
                  <Textarea placeholder={selectedField ? `Ask AI to change ${selectedField}…` : 'Describe the content changes you want…'} value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} className="mt-2 bg-slate-950 border-slate-700" rows={3} />
                  <Button size="sm" onClick={askAi} disabled={busy === 'ai' || !aiKey.trim() || !aiPrompt.trim()} className="mt-2 bg-purple-600 hover:bg-purple-500">
                    {busy === 'ai' ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Send className="w-3.5 h-3.5 mr-1.5" />}Apply with AI
                  </Button>
                </div>

                <div className="border-t border-white/10 pt-6 pb-8">
                  <h3 className="font-semibold text-sm flex items-center gap-2 mb-3"><Clock3 className="w-4 h-4 text-blue-400" />Published history</h3>
                  <div className="space-y-2">
                    {revisions.map(revision => (
                      <div key={revision.id} className="flex items-center justify-between gap-3 bg-slate-950/60 border border-slate-800 rounded-lg p-3">
                        <div><p className="text-xs font-medium">Version {revision.version}</p><p className="text-[10px] text-slate-500 mt-0.5">{new Date(revision.created_at).toLocaleString()}</p></div>
                        <button type="button" onClick={() => restore(revision)} className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"><RotateCcw className="w-3 h-3" />Restore</button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : <div className="p-8 text-slate-500">No CMS documents found. Apply the database migration first.</div>}
        </section>

        <section className="bg-[#05080d] flex flex-col min-w-0">
          <div className="h-11 border-b border-white/10 px-4 flex items-center justify-between text-xs text-slate-500">
            <span>Draft preview — click text to select its CMS field</span>
            <button type="button" onClick={refreshPreview} className="hover:text-white"><RefreshCw className="w-3.5 h-3.5" /></button>
          </div>
          <iframe ref={previewRef} src="/admin/preview" title="Draft preview" className="flex-1 w-full border-0 bg-[#0D0D0D]" />
        </section>
      </div>
    </div>
  );
}
