import type { AgentFieldChange, Json } from '@/lib/api-types';

export type EditorTab = 'chat' | 'fields' | 'preview' | 'history';

export type ToolStatus = 'running' | 'ok' | 'error';

/**
 * One entry in the chat transcript. Tool calls and proposed changes are
 * transcript entries in their own right rather than decoration on a message,
 * because they are the part of the turn worth watching.
 */
export type ChatEntry =
  | { kind: 'user'; id: string; text: string; fields: string[] }
  | { kind: 'assistant'; id: string; text: string }
  | {
      kind: 'tool';
      id: string;
      name: string;
      args: Record<string, Json>;
      status: ToolStatus;
      summary: string;
      detail: Json;
    }
  | { kind: 'patch'; id: string; applied: AgentFieldChange[]; note: string }
  | { kind: 'error'; id: string; text: string }
  | { kind: 'heard'; id: string; text: string };

export const TOOL_LABELS: Record<string, string> = {
  web_search: 'Searching the web',
  fetch_url: 'Reading a page',
  read_cms_document: 'Reading another section',
  propose_cms_patch: 'Proposing changes',
};

export const TOOL_LABELS_DONE: Record<string, string> = {
  web_search: 'Searched the web',
  fetch_url: 'Read a page',
  read_cms_document: 'Read another section',
  propose_cms_patch: 'Proposed changes',
};

/** The one-line argument summary shown on a tool chip. */
export function toolSubject(name: string, args: Record<string, Json>): string {
  if (name === 'web_search') return String(args.query ?? '');
  if (name === 'fetch_url') return String(args.url ?? '');
  if (name === 'read_cms_document') return String(args.key ?? '');
  if (name === 'propose_cms_patch') {
    const changes = Array.isArray(args.changes) ? args.changes : [];
    return `${changes.length} field${changes.length === 1 ? '' : 's'}`;
  }
  return '';
}
