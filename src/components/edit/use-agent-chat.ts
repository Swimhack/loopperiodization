import { useCallback, useEffect, useRef, useState } from 'react';
import { streamAgent, type SearchResult } from '@/lib/agent-client';
import type { Json } from '@/lib/api-types';
import type { ProposedPatch } from '@/content/patch';

export type ToolName = 'web_search' | 'fetch_url' | 'read_cms_document' | 'propose_cms_patch';

export interface ActivityItem {
  kind: 'activity';
  id: string;
  name: ToolName | string;
  args: Record<string, unknown>;
  state: 'running' | 'ok' | 'failed';
  summary?: string;
  error?: string;
  results?: SearchResult[];
  answer?: string;
  url?: string;
}

export interface PatchItem {
  kind: 'patch';
  id: string;
  patch: ProposedPatch;
  state: 'pending' | 'applied' | 'dismissed';
  applied?: number;
  skipped?: number;
}

export type ChatItem =
  | { kind: 'user'; id: string; text: string }
  | { kind: 'assistant'; id: string; text: string }
  | { kind: 'error'; id: string; text: string }
  | ActivityItem
  | PatchItem;

interface AgentChatOptions {
  documentKey: string;
  draft: Json;
  selectedField: string;
}

let sequence = 0;
const nextId = (prefix: string) => `${prefix}-${(sequence += 1)}`;

/**
 * Chat state for the editor.
 *
 * Tool calls become items in the same list as the messages, so the transcript
 * shows what the assistant actually did — the search it ran, the source it read,
 * the patch it proposed — instead of a spinner followed by an assertion.
 */
export function useAgentChat({ documentKey, draft, selectedField }: AgentChatOptions) {
  const [items, setItems] = useState<ChatItem[]>([]);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('');
  const aborter = useRef<AbortController>();

  useEffect(() => () => aborter.current?.abort(), []);

  const stop = useCallback(() => {
    aborter.current?.abort();
    setRunning(false);
    setStatus('');
  }, []);

  const clear = useCallback(() => {
    stop();
    setItems([]);
  }, [stop]);

  const setPatchState = useCallback(
    (id: string, state: PatchItem['state'], counts?: { applied: number; skipped: number }) => {
      setItems(current =>
        current.map(item =>
          item.kind === 'patch' && item.id === id
            ? { ...item, state, applied: counts?.applied, skipped: counts?.skipped }
            : item,
        ),
      );
    },
    [],
  );

  const send = useCallback(
    async (prompt: string) => {
      const text = prompt.trim();
      if (!text || running) return;

      const history = items
        .filter(
          (item): item is Extract<ChatItem, { kind: 'user' | 'assistant' }> =>
            item.kind === 'user' || item.kind === 'assistant',
        )
        .slice(-8)
        .map(item => ({ role: item.kind === 'user' ? ('user' as const) : ('assistant' as const), content: item.text }));

      setItems(current => [...current, { kind: 'user', id: nextId('user'), text }]);
      setRunning(true);
      setStatus('Thinking');

      const controller = new AbortController();
      aborter.current = controller;

      try {
        await streamAgent(
          { documentKey, draft, selectedField, prompt: text, history },
          event => {
            switch (event.type) {
              case 'status':
                setStatus(event.text);
                break;

              case 'tool_call':
                setItems(current => [
                  ...current,
                  {
                    kind: 'activity',
                    id: event.id,
                    name: event.name,
                    args: event.args ?? {},
                    state: 'running',
                  },
                ]);
                break;

              case 'tool_result':
                setItems(current =>
                  current.map(item =>
                    item.kind === 'activity' && item.id === event.id
                      ? {
                          ...item,
                          state: event.ok ? 'ok' : 'failed',
                          summary: event.summary,
                          error: event.error,
                          results: event.data?.results,
                          answer: event.data?.answer,
                          url: event.data?.url,
                        }
                      : item,
                  ),
                );
                break;

              case 'patch':
                setItems(current => [
                  ...current,
                  { kind: 'patch', id: nextId('patch'), patch: event.patch, state: 'pending' },
                ]);
                break;

              case 'message':
                if (!event.text) break;
                setItems(current => [...current, { kind: 'assistant', id: nextId('reply'), text: event.text }]);
                break;

              case 'error':
                setItems(current => [...current, { kind: 'error', id: nextId('error'), text: event.message }]);
                break;

              case 'done':
                setStatus('');
                break;
            }
          },
          controller.signal,
        );
      } catch (streamError) {
        setItems(current => [
          ...current,
          {
            kind: 'error',
            id: nextId('error'),
            text: streamError instanceof Error ? streamError.message : 'The assistant failed',
          },
        ]);
      } finally {
        setRunning(false);
        setStatus('');
      }
    },
    [documentKey, draft, items, running, selectedField],
  );

  return { items, running, status, send, stop, clear, setPatchState };
}
