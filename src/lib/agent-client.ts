import { ApiError } from './api';
import type { ProposedPatch } from '@/content/patch';
import type { Json } from './api-types';

/**
 * Reads the editor agent's event stream.
 *
 * The transport is a POST with an event-stream response rather than
 * EventSource, because the request needs the session cookie, a JSON body, and
 * cancellation when the administrator navigates away — none of which EventSource
 * offers.
 */

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  score: number | null;
}

export type AgentEvent =
  | { type: 'status'; text: string }
  | { type: 'message'; text: string; partial?: boolean }
  | { type: 'tool_call'; id: string; name: string; args: Record<string, unknown> }
  | {
      type: 'tool_result';
      id: string;
      name: string;
      ok: boolean;
      summary?: string;
      error?: string;
      data?: { query?: string; answer?: string; results?: SearchResult[]; url?: string; title?: string };
    }
  | { type: 'patch'; id: string; patch: ProposedPatch }
  | { type: 'done'; steps: number; patches: number; truncated?: boolean }
  | { type: 'error'; message: string };

export interface AgentRequest {
  documentKey: string;
  draft: Json;
  selectedField?: string;
  prompt: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/admin-api';

function isAgentEvent(value: unknown): value is AgentEvent {
  return Boolean(value) && typeof value === 'object' && typeof (value as AgentEvent).type === 'string';
}

/**
 * Splits an event-stream body into events.
 *
 * A chunk boundary can fall anywhere, including inside a JSON payload, so
 * frames are only parsed once a blank line has arrived.
 */
export async function* readAgentEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<AgentEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const parse = (frame: string): AgentEvent | null => {
    const data = frame
      .split('\n')
      .filter(line => line.startsWith('data:'))
      .map(line => line.slice(5).trim())
      .join('\n');
    if (!data) return null;
    try {
      const parsed: unknown = JSON.parse(data);
      return isAgentEvent(parsed) ? parsed : null;
    } catch {
      return null;
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (value) buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const event = parse(buffer.slice(0, boundary));
      buffer = buffer.slice(boundary + 2);
      if (event) yield event;
      boundary = buffer.indexOf('\n\n');
    }

    if (done) {
      const event = buffer.trim() ? parse(buffer) : null;
      if (event) yield event;
      return;
    }
  }
}

export async function streamAgent(
  request: AgentRequest,
  onEvent: (event: AgentEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/cms/agent`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(request),
      signal,
    });
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') return;
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  if (!response.ok || !response.body) {
    const body = response.headers.get('content-type')?.includes('application/json')
      ? await response.json().catch(() => null)
      : null;
    throw new ApiError(body?.error ?? `The assistant is unavailable (${response.status})`, response.status);
  }

  try {
    for await (const event of readAgentEvents(response.body)) onEvent(event);
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') return;
    throw error;
  }
}
