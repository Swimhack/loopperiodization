import { describe, expect, it } from 'vitest';
import { readAgentEvents, type AgentEvent } from './agent-client';

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

function frames(events: unknown[]): string {
  return events.map(event => `data: ${JSON.stringify(event)}\n\n`).join('');
}

async function drain(stream: ReadableStream<Uint8Array>): Promise<AgentEvent[]> {
  const events: AgentEvent[] = [];
  for await (const event of readAgentEvents(stream)) events.push(event);
  return events;
}

/**
 * A recording of the stream the server produces for "tighten the coaching bio
 * using what's public about Taylor Gohn": search the web, read the document,
 * propose a patch, explain.
 */
const TOOL_LOOP: unknown[] = [
  { type: 'status', text: 'Thinking' },
  { type: 'tool_call', id: 'c1', name: 'web_search', args: { query: 'Taylor Gohn strength coach' } },
  {
    type: 'tool_result',
    id: 'c1',
    name: 'web_search',
    ok: true,
    summary: '2 sources',
    data: {
      query: 'Taylor Gohn strength coach',
      answer: 'Taylor Gohn is a strength coach and licensed massage therapist.',
      results: [
        { title: 'Coach profile', url: 'https://example.com/a', snippet: 'Wrestling and strongman.', score: 0.9 },
        { title: 'Interview', url: 'https://example.com/b', snippet: 'Ten sports.', score: 0.7 },
      ],
    },
  },
  { type: 'status', text: 'Working' },
  { type: 'tool_call', id: 'c2', name: 'read_cms_document', args: { key: 'about' } },
  { type: 'tool_result', id: 'c2', name: 'read_cms_document', ok: true, summary: 'About' },
  { type: 'tool_call', id: 'c3', name: 'propose_cms_patch', args: { document: 'about' } },
  { type: 'tool_result', id: 'c3', name: 'propose_cms_patch', ok: true, summary: '1 field' },
  {
    type: 'patch',
    id: 'c3',
    patch: {
      documentKey: 'about',
      documentTitle: 'About',
      summary: 'Tightened the biography.',
      edits: [{ path: 'paragraphs.1', before: 'Long version.', after: 'Tight version.' }],
    },
  },
  { type: 'message', text: 'I tightened the second paragraph.' },
  { type: 'done', steps: 4, patches: 1 },
];

describe('readAgentEvents', () => {
  it('reads a whole tool loop in order', async () => {
    const events = await drain(streamOf([frames(TOOL_LOOP)]));
    expect(events).toEqual(TOOL_LOOP);
  });

  it('reports the tool activity a chat can render', async () => {
    const events = await drain(streamOf([frames(TOOL_LOOP)]));
    expect(events.filter(event => event.type === 'tool_call').map(event => event.name)).toEqual([
      'web_search',
      'read_cms_document',
      'propose_cms_patch',
    ]);

    const search = events.find(
      (event): event is Extract<AgentEvent, { type: 'tool_result' }> =>
        event.type === 'tool_result' && event.name === 'web_search',
    );
    expect(search?.data?.results?.map(result => result.url)).toEqual([
      'https://example.com/a',
      'https://example.com/b',
    ]);

    const patch = events.find(
      (event): event is Extract<AgentEvent, { type: 'patch' }> => event.type === 'patch',
    );
    expect(patch?.patch.edits).toEqual([
      { path: 'paragraphs.1', before: 'Long version.', after: 'Tight version.' },
    ]);
  });

  it('reassembles an event split across chunk boundaries', async () => {
    const whole = frames(TOOL_LOOP);
    const chunks: string[] = [];
    for (let index = 0; index < whole.length; index += 7) chunks.push(whole.slice(index, index + 7));

    expect(await drain(streamOf(chunks))).toEqual(TOOL_LOOP);
  });

  it('reassembles a multibyte character split across chunks', async () => {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(frames([{ type: 'message', text: 'Performance — Recovery' }]));
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 30));
        controller.enqueue(bytes.slice(30));
        controller.close();
      },
    });

    const events = await drain(stream);
    expect(events).toEqual([{ type: 'message', text: 'Performance — Recovery' }]);
  });

  it('reads several events arriving in one chunk', async () => {
    const events = await drain(streamOf([frames(TOOL_LOOP.slice(0, 3)), frames(TOOL_LOOP.slice(3))]));
    expect(events).toHaveLength(TOOL_LOOP.length);
  });

  it('reads a final event that arrives without a trailing blank line', async () => {
    const events = await drain(
      streamOf([`data: ${JSON.stringify({ type: 'done', steps: 1, patches: 0 })}`]),
    );
    expect(events).toEqual([{ type: 'done', steps: 1, patches: 0 }]);
  });

  it('skips comments, blank frames, and unreadable payloads without stopping', async () => {
    const events = await drain(
      streamOf([
        ': keep-alive\n\n',
        '\n\n',
        'data: {"broken\n\n',
        'data: "just a string"\n\n',
        frames([{ type: 'message', text: 'Still here.' }]),
      ]),
    );
    expect(events).toEqual([{ type: 'message', text: 'Still here.' }]);
  });

  it('surfaces a server-side failure as an error event', async () => {
    const events = await drain(
      streamOf([frames([{ type: 'status', text: 'Thinking' }, { type: 'error', message: 'The free AI tier is rate limited.' }])]),
    );
    expect(events.at(-1)).toEqual({ type: 'error', message: 'The free AI tier is rate limited.' });
  });
});
