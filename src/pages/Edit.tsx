import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Loader2,
  MoreHorizontal,
  Save,
  Sparkles,
  SlidersHorizontal,
  Smartphone,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ChatPanel } from '@/components/edit/ChatPanel';
import { EditLogin } from '@/components/edit/EditLogin';
import { ActionsSheet, DocumentSheet } from '@/components/edit/EditSheets';
import { FieldTree } from '@/components/edit/FieldTree';
import { fieldElementId } from '@/content/editor-utils';
import { PreviewPane } from '@/components/edit/PreviewPane';
import { useAgentChat, type PatchItem } from '@/components/edit/use-agent-chat';
import { useEditorSession } from '@/components/edit/use-editor-session';
import type { Json } from '@/lib/api-types';

type Tab = 'chat' | 'fields' | 'preview';

const TABS: Array<{ id: Tab; label: string; icon: typeof Sparkles }> = [
  { id: 'chat', label: 'Chat', icon: Sparkles },
  { id: 'fields', label: 'Fields', icon: SlidersHorizontal },
  { id: 'preview', label: 'Preview', icon: Smartphone },
];

/**
 * The editor at /edit, and at /admin, which is the same screen under its older
 * address.
 *
 * Mobile is the design target, not an adaptation: one column, one visible
 * surface at a time, tabs at the bottom and the composer just above them. From
 * 1024px the preview moves alongside instead of becoming a third column, which
 * is what made the previous layout unusable on a phone.
 *
 * Chat is first. The field tree is still there, one tap away, for the things a
 * model should not be doing — a booking URL, an image, an exact address.
 */
export default function Edit() {
  const editor = useEditorSession();
  const location = useLocation();
  const [tab, setTab] = useState<Tab>('chat');
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [inlineEdit, setInlineEdit] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  const {
    phase,
    session,
    selected,
    selectedKey,
    selectedField,
    setSelectedField,
    draft,
    documents,
    changesByDocument,
    dirtyKeys,
    overlay,
  } = editor;

  // /edit/preview and /admin/preview are the same page; the frame follows
  // whichever address the editor itself was opened at.
  const previewSrc = location.pathname.startsWith('/edit') ? '/edit/preview' : '/admin/preview';

  const documentTitles = useMemo(
    () => Object.fromEntries(documents.map(document => [document.key, document.title])),
    [documents],
  );

  const chat = useAgentChat({
    documentKey: selectedKey,
    draft: draft as Json,
    selectedField,
  });

  const changedPaths = useMemo(
    () => new Set((changesByDocument[selectedKey] ?? []).map(edit => edit.path)),
    [changesByDocument, selectedKey],
  );

  const dirty = dirtyKeys.includes(selectedKey);

  /** Selection and inline commits arriving from the preview frame. */
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; document?: string; field?: string; value?: string };

      if (data?.type === 'cms:select' && data.document && data.field) {
        editor.selectDocument(data.document);
        setSelectedField(data.field);
        return;
      }

      if (data?.type === 'cms:edit' && data.document && data.field && typeof data.value === 'string') {
        editor.setInlineField(data.document, data.field, data.value);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [editor, setSelectedField]);

  /** A field picked in the preview scrolls into view once the tree is showing. */
  useEffect(() => {
    if (!selectedField || tab !== 'fields') return;
    const node = document.getElementById(fieldElementId(selectedField));
    node?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [selectedField, tab]);

  const applyPatch = useCallback(
    (item: PatchItem) => {
      const { applied, skipped } = editor.applyPatch(item.patch);
      chat.setPatchState(item.id, 'applied', { applied: applied.length, skipped: skipped.length });
      if (item.patch.documentKey !== selectedKey) editor.selectDocument(item.patch.documentKey);
    },
    [chat, editor, selectedKey],
  );

  const undoPatch = useCallback(
    (item: PatchItem) => {
      editor.undo();
      chat.setPatchState(item.id, 'pending');
    },
    [chat, editor],
  );

  async function publish() {
    if (!selected) return;
    const confirmed = window.confirm(
      `Publish "${selected.title}" to the live site? This replaces what visitors see.`,
    );
    if (!confirmed) return;
    setActionsOpen(false);
    if (await editor.publish()) setRefreshToken(token => token + 1);
  }

  async function save() {
    if (await editor.save()) setRefreshToken(token => token + 1);
  }

  if (phase === 'loading') {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[#070b12]">
        <Loader2 className="h-8 w-8 animate-spin text-[#FF1A1A]" />
      </div>
    );
  }

  if (phase === 'signed-out') {
    return <EditLogin onSession={next => void editor.signIn(next)} />;
  }

  if (phase === 'forbidden') {
    return (
      <main className="grid min-h-[100dvh] place-items-center overflow-x-hidden bg-[#070b12] px-4 text-white">
        <div className="max-w-sm text-center">
          <h1 className="font-oswald text-2xl uppercase">Access denied</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-400">
            This account is signed in but is not on the editor's administrator list.
          </p>
          <Button variant="outline" className="mt-6" onClick={() => void editor.signOut()}>
            Sign out
          </Button>
        </div>
      </main>
    );
  }

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#070b12] text-slate-100">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-white/10 bg-[#0d131d] px-2.5 sm:px-4">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#FF1A1A] font-oswald text-[13px] font-bold">
          LP
        </div>

        <button
          type="button"
          onClick={() => setDocumentsOpen(true)}
          className="flex min-w-0 items-center gap-1 rounded-lg px-1.5 py-1.5 text-left hover:bg-white/5"
        >
          <span className="min-w-0 truncate text-[14px] font-medium">
            {selected?.title ?? 'Loading…'}
          </span>
          {dirty && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />}
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
        </button>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {editor.notice && (
            <span className="mr-1 hidden items-center gap-1.5 text-[12px] text-emerald-400 lg:flex">
              <Check className="h-3.5 w-3.5" />
              {editor.notice}
            </span>
          )}

          <button
            type="button"
            onClick={editor.undo}
            disabled={!editor.canUndo}
            aria-label="Undo the last change"
            title={editor.canUndo ? `Undo ${editor.lastUndoLabel}` : 'Nothing to undo'}
            className="grid h-10 w-10 place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <Button
            size="sm"
            onClick={() => void save()}
            disabled={Boolean(editor.busy) || !dirty}
            aria-label={dirty ? 'Save the draft' : 'Nothing to save'}
            className={cn(
              'h-10 px-2.5 disabled:opacity-100 sm:px-3',
              dirty
                ? 'bg-[#FF1A1A] text-white hover:bg-red-600'
                : 'bg-white/[0.06] text-slate-400 hover:bg-white/[0.06]',
            )}
          >
            {editor.busy === 'save' ? (
              <Loader2 className="h-4 w-4 animate-spin sm:mr-1.5" />
            ) : (
              <Save className="h-4 w-4 sm:mr-1.5" />
            )}
            <span className="hidden sm:inline">Save</span>
          </Button>

          <button
            type="button"
            onClick={() => setActionsOpen(true)}
            aria-label="More actions"
            className="grid h-10 w-10 place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>
        </div>
      </header>

      {editor.error && (
        <p
          role="alert"
          className="shrink-0 break-words border-b border-red-500/25 bg-red-500/10 px-3 py-2 text-[12px] text-red-200"
        >
          {editor.error}
        </p>
      )}

      <main className="flex min-h-0 flex-1 lg:grid lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
        <section
          className={cn(
            'flex min-h-0 min-w-0 flex-1 flex-col lg:flex lg:border-r lg:border-white/10',
            tab === 'preview' && 'hidden lg:flex',
          )}
        >
          <div className="hidden shrink-0 gap-1 border-b border-white/10 px-2 pt-2 lg:flex">
            {TABS.filter(entry => entry.id !== 'preview').map(entry => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setTab(entry.id)}
                className={cn(
                  'rounded-t-lg px-3 py-2 text-[13px]',
                  tab === entry.id
                    ? 'bg-white/[0.06] text-white'
                    : 'text-slate-500 hover:text-slate-300',
                )}
              >
                {entry.label}
                {entry.id === 'fields' && dirty && (
                  <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" />
                )}
              </button>
            ))}
          </div>

          {tab === 'fields' ? (
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3 pb-10 sm:p-4">
              {selected ? (
                <FieldTree
                  value={draft}
                  selectedPath={selectedField}
                  changedPaths={changedPaths}
                  onChange={editor.setField}
                  onSelect={setSelectedField}
                  onUpload={(path, file) => void editor.upload(path, file)}
                />
              ) : (
                <p className="p-4 text-[13px] text-slate-500">
                  No content found. Apply the database migration first.
                </p>
              )}
            </div>
          ) : (
            <ChatPanel
              items={chat.items}
              running={chat.running}
              status={chat.status}
              aiStatus={editor.aiStatus}
              documentTitle={selected?.title ?? ''}
              documentTitles={documentTitles}
              selectedField={selectedField}
              onClearField={() => setSelectedField('')}
              onSend={prompt => void chat.send(prompt)}
              onStop={chat.stop}
              onClear={chat.clear}
              onApplyPatch={applyPatch}
              onDismissPatch={item => chat.setPatchState(item.id, 'dismissed')}
              onUndoPatch={undoPatch}
              onPickDocument={() => setDocumentsOpen(true)}
            />
          )}
        </section>

        {/* Kept mounted while hidden so switching tabs never reloads the frame. */}
        <section
          className={cn('flex min-h-0 min-w-0 flex-1 lg:flex', tab !== 'preview' && 'hidden lg:flex')}
        >
          <PreviewPane
            src={previewSrc}
            overlay={overlay}
            refreshToken={refreshToken}
            inlineEdit={inlineEdit}
            onToggleInlineEdit={setInlineEdit}
          />
        </section>
      </main>

      <nav
        className="flex shrink-0 border-t border-white/10 bg-[#0d131d] pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Editor sections"
      >
        {TABS.map(entry => {
          const Icon = entry.icon;
          const active = tab === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setTab(entry.id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-[54px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px]',
                active ? 'text-white' : 'text-slate-500',
              )}
            >
              <span className="relative">
                <Icon className={cn('h-5 w-5', active && 'text-[#FF6B6B]')} />
                {entry.id === 'fields' && dirty && (
                  <span className="absolute -right-1.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-amber-400" />
                )}
              </span>
              {entry.label}
            </button>
          );
        })}
      </nav>

      <DocumentSheet
        open={documentsOpen}
        onOpenChange={setDocumentsOpen}
        documents={documents}
        selectedKey={selectedKey}
        dirtyKeys={dirtyKeys}
        onSelect={editor.selectDocument}
      />

      <ActionsSheet
        open={actionsOpen}
        onOpenChange={setActionsOpen}
        documentTitle={selected?.title ?? ''}
        version={selected?.version ?? 0}
        dirty={dirty}
        busy={editor.busy}
        email={session?.email ?? ''}
        revisions={editor.revisions}
        onPublish={() => void publish()}
        onDiscard={() => {
          editor.discardDocument(selectedKey);
          setActionsOpen(false);
        }}
        onRestore={revision => void editor.restore(revision)}
        onSignOut={() => void editor.signOut()}
      />
    </div>
  );
}
