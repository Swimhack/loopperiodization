import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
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
import { supabase } from '@/integrations/supabase/client';
import type { Database, Json } from '@/integrations/supabase/types';
import type { CmsDocumentContent } from '@/content/default-content';
import { cloneContent, fieldLabel, setAtPath } from '@/content/editor-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type CmsDocument = Database['public']['Tables']['cms_documents']['Row'];
type CmsRevision = Database['public']['Tables']['cms_revisions']['Row'];

const AI_ENDPOINT = import.meta.env.VITE_CMS_AI_ENDPOINT || '/admin-api/cms/chat';

function Login({ onSession }: { onSession: (session: Session) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError || !data.session) {
      setError(signInError?.message ?? 'Sign in failed');
      return;
    }
    onSession(data.session);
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
  const [session, setSession] = useState<Session | null>(null);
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
    const { data, error: queryError } = await supabase
      .from('cms_documents')
      .select('*')
      .order('title');
    if (queryError) throw queryError;
    const rows = data ?? [];
    setDocuments(rows);
    const key = preferredKey || selectedKey || rows[0]?.key || '';
    setSelectedKey(key);
    const next = rows.find(row => row.key === key);
    if (next) setDraft(cloneContent(next.draft_content));
  }, [selectedKey]);

  const loadRevisions = useCallback(async (documentId: string) => {
    const { data } = await supabase
      .from('cms_revisions')
      .select('*')
      .eq('document_id', documentId)
      .order('version', { ascending: false })
      .limit(20);
    setRevisions(data ?? []);
  }, []);

  async function verifySession(nextSession: Session | null) {
    setSession(nextSession);
    if (!nextSession) {
      setAuthorized(false);
      setAuthReady(true);
      return;
    }
    const { data, error: accessError } = await supabase.rpc('is_cms_admin');
    setAuthorized(!accessError && data === true);
    setAuthReady(true);
    if (!accessError && data === true) {
      try {
        await loadDocuments();
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Could not load CMS content.');
      }
    }
  }

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => verifySession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void verifySession(nextSession);
    });
    return () => data.subscription.unsubscribe();
    // verifySession is intentionally tied to auth events, not render identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selected) {
      setDraft(cloneContent(selected.draft_content));
      void loadRevisions(selected.id);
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
    const { error: updateError } = await supabase
      .from('cms_documents')
      .update({ draft_content: draft as Json })
      .eq('id', selected.id);
    if (updateError) {
      setError(updateError.message);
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
    const { error: publishError } = await supabase.rpc('publish_cms_document', {
      document_key: selected.key,
      revision_note: `Published from /admin`,
    });
    setBusy('');
    if (publishError) {
      setError(publishError.message);
      return;
    }
    await loadDocuments(selected.key);
    await loadRevisions(selected.id);
    refreshPreview();
    showNotice('Published to the live site');
  }

  async function restore(revision: CmsRevision) {
    if (!selected || !window.confirm(`Restore version ${revision.version} into the draft?`)) return;
    setBusy(`restore-${revision.id}`);
    const { error: restoreError } = await supabase.rpc('restore_cms_revision', { revision_id: revision.id });
    setBusy('');
    if (restoreError) {
      setError(restoreError.message);
      return;
    }
    await loadDocuments(selected.key);
    refreshPreview();
    showNotice(`Version ${revision.version} restored to draft`);
  }

  async function upload(path: string, file: File) {
    setBusy(`upload-${path}`);
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
    const objectPath = `${selectedKey}/${Date.now()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from('cms-media').upload(objectPath, file, { upsert: false });
    setBusy('');
    if (uploadError) {
      setError(uploadError.message);
      return;
    }
    const { data } = supabase.storage.from('cms-media').getPublicUrl(objectPath);
    setDraft(current => setAtPath(current, path, data.publicUrl));
    showNotice('Image uploaded — save the draft to keep it');
  }

  async function askAi() {
    if (!selected || !session || !aiPrompt.trim() || !aiKey.trim()) return;
    setBusy('ai');
    setError('');
    sessionStorage.setItem('cms_anthropic_key', aiKey);
    try {
      const response = await fetch(AI_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          apiKey: aiKey,
          documentKey: selected.key,
          documentTitle: selected.title,
          content: draft,
          selectedField,
          prompt: aiPrompt,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.content) throw new Error(result.error ?? `AI request failed (${response.status})`);
      setDraft(result.content);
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
          <Button className="mt-6" variant="outline" onClick={() => supabase.auth.signOut()}>Sign out</Button>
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
            <p className="text-[11px] text-slate-500 mt-1">{session.user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {notice && <span className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400 mr-2"><Check className="w-3.5 h-3.5" />{notice}</span>}
          <a href="/" target="_blank" rel="noreferrer" className="p-2 text-slate-400 hover:text-white" title="Open live site"><ExternalLink className="w-4 h-4" /></a>
          <Button size="sm" variant="ghost" onClick={() => supabase.auth.signOut()}><LogOut className="w-4 h-4 mr-1.5" /> Sign out</Button>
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
