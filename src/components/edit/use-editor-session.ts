import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api';
import type { AiStatus, CmsDocument, CmsRevision, Json, SessionInfo } from '@/lib/api-types';
import type { CmsDocumentContent, CmsValue } from '@/content/default-content';
import { cloneContent } from '@/content/editor-utils';
import {
  applyEdits,
  diffLeaves,
  readPath,
  writePath,
  type FieldEdit,
  type ProposedPatch,
} from '@/content/patch';

export type EditorPhase = 'loading' | 'signed-out' | 'forbidden' | 'ready';

const UNDO_LIMIT = 40;

type DraftMap = Record<string, CmsDocumentContent>;

interface UndoEntry {
  key: string;
  content: CmsDocumentContent;
  label: string;
}

/**
 * The editor's working state.
 *
 * A working copy is held per document rather than per selection, because the
 * assistant can propose a change to a document the administrator is not looking
 * at — a request about the homepage touches about, mission, and values — and
 * losing those on a tab switch would make the whole surface untrustworthy.
 *
 * Nothing here writes on its own. Every path to the server is a function an
 * administrator has to call.
 */
export function useEditorSession() {
  const [phase, setPhase] = useState<EditorPhase>('loading');
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [documents, setDocuments] = useState<CmsDocument[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [selectedField, setSelectedField] = useState('');
  const [drafts, setDrafts] = useState<DraftMap>({});
  const [revisions, setRevisions] = useState<CmsRevision[]>([]);
  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // What the server last told us each draft contains, so a local change can be
  // told apart from a change that arrived from elsewhere.
  const serverDrafts = useRef<DraftMap>({});
  const noticeTimer = useRef<number>();

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    setError('');
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(''), 4000);
  }, []);

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  const absorb = useCallback((rows: CmsDocument[]) => {
    setDocuments(rows);
    setDrafts(current => {
      const next: DraftMap = {};
      for (const row of rows) {
        const incoming = cloneContent(row.draft_content);
        const local = current[row.key];
        const previous = serverDrafts.current[row.key];
        // An unsaved local edit survives a reload. If the stored draft also
        // moved, the local copy still wins until it is saved or discarded —
        // saving is explicit, so nothing is lost silently either way.
        const locallyEdited =
          local !== undefined &&
          previous !== undefined &&
          JSON.stringify(local) !== JSON.stringify(previous);
        next[row.key] = locallyEdited ? local : incoming;
      }
      return next;
    });
    serverDrafts.current = Object.fromEntries(
      rows.map(row => [row.key, cloneContent(row.draft_content)]),
    );
    return rows;
  }, []);

  const loadDocuments = useCallback(
    async (preferredKey?: string) => {
      const rows = absorb(await api.documents());
      setSelectedKey(current => preferredKey || current || rows[0]?.key || '');
      return rows;
    },
    [absorb],
  );

  const start = useCallback(
    async (next: SessionInfo | null) => {
      setSession(next?.email ? next : null);
      if (!next?.email) {
        setPhase('signed-out');
        return;
      }
      if (!next.isAdmin) {
        setPhase('forbidden');
        return;
      }
      setPhase('ready');
      try {
        await loadDocuments();
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Could not load the site content.');
      }
      // A missing status is reported as unavailable rather than as an outage:
      // the editor still works by hand without it.
      setAiStatus(await api.aiStatus().catch(() => null));
    },
    [loadDocuments],
  );

  useEffect(() => {
    void api
      .session()
      .then(start)
      .catch(() => start(null));
    // Runs once, for the initial auth check only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = useMemo(
    () => documents.find(document => document.key === selectedKey) ?? null,
    [documents, selectedKey],
  );

  const draft = useMemo<CmsDocumentContent>(() => drafts[selectedKey] ?? {}, [drafts, selectedKey]);

  const changesByDocument = useMemo(() => {
    const map: Record<string, FieldEdit[]> = {};
    for (const [key, content] of Object.entries(drafts)) {
      const base = serverDrafts.current[key];
      if (!base) continue;
      const edits = diffLeaves(base, content);
      if (edits.length > 0) map[key] = edits;
    }
    return map;
  }, [drafts]);

  const dirtyKeys = useMemo(() => Object.keys(changesByDocument), [changesByDocument]);

  /** `document -> { path: value }` for every unsaved change, for the preview. */
  const overlay = useMemo(() => {
    const map: Record<string, Record<string, CmsValue>> = {};
    for (const [key, edits] of Object.entries(changesByDocument)) {
      map[key] = Object.fromEntries(edits.map(edit => [edit.path, edit.after]));
    }
    return map;
  }, [changesByDocument]);

  const remember = useCallback((key: string, label: string) => {
    setDrafts(current => {
      const snapshot = current[key];
      if (snapshot) {
        setUndoStack(stack =>
          [...stack, { key, content: snapshot, label }].slice(-UNDO_LIMIT),
        );
      }
      return current;
    });
  }, []);

  const setField = useCallback(
    (path: string, value: CmsValue) => {
      const key = selectedKey;
      if (!key) return;
      remember(key, 'field edit');
      setDrafts(current => ({ ...current, [key]: writePath(current[key] ?? {}, path, value) }));
    },
    [remember, selectedKey],
  );

  /**
   * Applies an assistant patch to the working draft, or as much of it as still
   * fits. Skipped edits are reported rather than forced, so a field edited by
   * hand in the meantime is never quietly overwritten.
   */
  const applyPatch = useCallback(
    (patch: ProposedPatch) => {
      const key = patch.documentKey;
      let result = { applied: [] as FieldEdit[], skipped: patch.edits };
      remember(key, patch.summary);
      setDrafts(current => {
        const base = current[key];
        if (!base) return current;
        const outcome = applyEdits(base, patch.edits);
        result = { applied: outcome.applied, skipped: outcome.skipped };
        return { ...current, [key]: outcome.content };
      });
      return result;
    },
    [remember],
  );

  /**
   * A commit from typing directly in the preview. Only replaces text, and only
   * where the field is already text, which keeps inline editing inside the same
   * rules as everything else.
   */
  const setInlineField = useCallback(
    (documentKey: string, path: string, value: string) => {
      let accepted = false;
      const current = readPath(drafts[documentKey], path);
      if (typeof current !== 'string' || current === value) return false;
      accepted = true;
      remember(documentKey, 'inline edit');
      setDrafts(existing => ({
        ...existing,
        [documentKey]: writePath(existing[documentKey] ?? {}, path, value),
      }));
      return accepted;
    },
    [drafts, remember],
  );

  const undo = useCallback(() => {
    setUndoStack(stack => {
      const last = stack.at(-1);
      if (!last) return stack;
      setDrafts(current => ({ ...current, [last.key]: last.content }));
      return stack.slice(0, -1);
    });
  }, []);

  const discardDocument = useCallback((key: string) => {
    const base = serverDrafts.current[key];
    if (!base) return;
    remember(key, 'discard');
    setDrafts(current => ({ ...current, [key]: cloneContent(base as Json) }));
  }, [remember]);

  const selectDocument = useCallback((key: string) => {
    setSelectedKey(key);
    setSelectedField('');
  }, []);

  const loadRevisions = useCallback(async (key: string) => {
    setRevisions(await api.revisions(key).catch(() => []));
  }, []);

  useEffect(() => {
    if (selectedKey) void loadRevisions(selectedKey);
  }, [selectedKey, loadRevisions]);

  const save = useCallback(
    async (key = selectedKey) => {
      const content = drafts[key];
      if (!key || !content) return false;
      setBusy('save');
      setError('');
      try {
        await api.saveDraft(key, content as Json);
        serverDrafts.current[key] = cloneContent(content as Json);
        absorb(await api.documents());
        showNotice('Draft saved');
        return true;
      } catch (saveError) {
        setError(saveError instanceof Error ? saveError.message : 'Could not save the draft');
        return false;
      } finally {
        setBusy('');
      }
    },
    [absorb, drafts, selectedKey, showNotice],
  );

  const publish = useCallback(
    async (key = selectedKey) => {
      if (!key) return false;
      const content = drafts[key];
      setBusy('publish');
      setError('');
      try {
        if (content) {
          await api.saveDraft(key, content as Json);
          serverDrafts.current[key] = cloneContent(content as Json);
        }
        await api.publish(key, 'Published from /edit');
        absorb(await api.documents());
        await loadRevisions(key);
        showNotice('Published to the live site');
        return true;
      } catch (publishError) {
        setError(publishError instanceof Error ? publishError.message : 'Could not publish');
        return false;
      } finally {
        setBusy('');
      }
    },
    [absorb, drafts, loadRevisions, selectedKey, showNotice],
  );

  const restore = useCallback(
    async (revision: CmsRevision) => {
      setBusy(`restore-${revision.id}`);
      setError('');
      try {
        await api.restoreRevision(revision.id);
        const rows = await api.documents();
        // A restore replaces the stored draft, so the working copy follows it.
        const row = rows.find(candidate => candidate.id === revision.document_id);
        if (row) {
          remember(row.key, `restore v${revision.version}`);
          serverDrafts.current[row.key] = cloneContent(row.draft_content);
          setDrafts(current => ({ ...current, [row.key]: cloneContent(row.draft_content) }));
        }
        absorb(rows);
        showNotice(`Version ${revision.version} restored to the draft`);
      } catch (restoreError) {
        setError(restoreError instanceof Error ? restoreError.message : 'Could not restore');
      } finally {
        setBusy('');
      }
    },
    [absorb, remember, showNotice],
  );

  const upload = useCallback(
    async (path: string, file: File) => {
      if (!selectedKey) return;
      setBusy(`upload-${path}`);
      try {
        const { url } = await api.uploadImage(selectedKey, file);
        setField(path, url);
        showNotice('Image uploaded — save the draft to keep it');
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : 'Upload failed');
      } finally {
        setBusy('');
      }
    },
    [selectedKey, setField, showNotice],
  );

  const signOut = useCallback(async () => {
    await api.signOut().catch(() => undefined);
    setSession(null);
    setPhase('signed-out');
    setDocuments([]);
    setDrafts({});
    setUndoStack([]);
    serverDrafts.current = {};
  }, []);

  return {
    phase,
    session,
    signIn: start,
    signOut,

    documents,
    selected,
    selectedKey,
    selectDocument,
    selectedField,
    setSelectedField,

    draft,
    setField,
    applyPatch,
    setInlineField,
    changesByDocument,
    dirtyKeys,
    overlay,

    undo,
    canUndo: undoStack.length > 0,
    lastUndoLabel: undoStack.at(-1)?.label ?? '',
    discardDocument,

    revisions,
    save,
    publish,
    restore,
    upload,

    aiStatus,
    busy,
    error,
    notice,
    setError,
  };
}

export type EditorSession = ReturnType<typeof useEditorSession>;
