import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runAgent } from '../src/agent.mjs';
import { createGroqClient } from '../src/groq.mjs';
import { createToolkit, fetchUrlAsText, htmlToText } from '../src/tools.mjs';
import { sameShape } from '../src/shape.mjs';

const ABOUT = Object.freeze({
  eyebrow: 'About',
  heading: 'Performance & Recovery',
  imageUrl: '/lovable-uploads/coach-taylor.jpg',
  paragraphs: [
    'I believe performance is for everyone.',
    'As a performance specialist and licensed massage therapist, I work across the full picture.',
  ],
});

const DOCUMENTS = [
  { key: 'about', title: 'About', description: 'Homepage introduction and coach biography.' },
  { key: 'services', title: 'Services', description: 'Homepage service cards.' },
];

const SEARCH_RESPONSE = {
  choices: [
    {
      message: {
        role: 'assistant',
        content: 'Taylor Gohn is a strength coach and licensed massage therapist.',
        executed_tools: [
          {
            type: 'search',
            search_results: [
              {
                title: 'Taylor Gohn — coach profile',
                url: 'https://example.com/taylor-gohn',
                content: 'Competed internationally in wrestling, strongman, and stone lifting.',
                score: 0.91,
              },
              {
                title: 'Interview',
                url: 'https://example.com/interview',
                content: 'Works with athletes across ten sports.',
                score: 0.72,
              },
            ],
          },
        ],
      },
    },
  ],
  usage: { total_tokens: 900 },
};

function assistant(content, toolCalls) {
  return {
    choices: [
      {
        message: {
          role: 'assistant',
          content,
          ...(toolCalls ? { tool_calls: toolCalls } : {}),
        },
      },
    ],
    usage: { total_tokens: 1200 },
  };
}

function toolCall(id, name, args) {
  return { id, type: 'function', function: { name, arguments: JSON.stringify(args) } };
}

function jsonResponse(payload, { status = 200, headers = {} } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: name => headers[name.toLowerCase()] ?? null },
    json: async () => payload,
  };
}

/**
 * Stands in for Groq. Search calls are answered from a fixed payload; tool-loop
 * calls are answered from a script, one per turn, so a test states the model's
 * behaviour as a list rather than as a mock framework.
 */
function stubGroq(script) {
  const calls = [];
  const remaining = [...script];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, body });
    if (body.model === 'groq/compound-mini') return jsonResponse(SEARCH_RESPONSE);
    const next = remaining.shift();
    if (!next) throw new Error('The model was called more times than the script allows');
    return typeof next === 'function' ? next(body) : jsonResponse(next);
  };
  return { calls, fetchImpl, remaining };
}

function harness(script, { documents = DOCUMENTS, drafts, pageText = 'Page text about coaching.' } = {}) {
  const stub = stubGroq(script);
  const store = drafts ?? new Map([['about', structuredClone(ABOUT)], ['services', { heading: 'Services' }]]);
  const writes = [];

  const groq = createGroqClient({
    apiKey: 'test-key-not-a-real-credential',
    baseUrl: 'https://api.groq.test/openai/v1',
    timeoutMs: 5_000,
    fetchImpl: stub.fetchImpl,
  });

  const toolkit = createToolkit({
    documents,
    readDocument: async key => store.get(key),
    search: query => groq.search({ model: 'groq/compound-mini', query, maxTokens: 1000 }),
    fetchUrl: async url => ({ url, title: 'Fetched', text: pageText, truncated: false }),
  });

  async function collect(options = {}) {
    const events = [];
    for await (const event of runAgent({
      groq,
      toolkit,
      model: 'openai/gpt-oss-120b',
      maxTokens: 1000,
      maxSteps: 6,
      documentKey: 'about',
      documentTitle: 'About',
      selectedField: 'paragraphs.1',
      documents,
      prompt: 'tighten the coaching bio using what is public about Taylor Gohn',
      ...options,
    })) {
      events.push(event);
    }
    return events;
  }

  return { collect, calls: stub.calls, store, writes, groq, toolkit };
}

describe('agent tool loop', () => {
  let events;
  let calls;
  let store;

  beforeEach(async () => {
    const run = harness([
      assistant('', [toolCall('c1', 'web_search', { query: 'Taylor Gohn strength coach public record' })]),
      assistant('', [toolCall('c2', 'read_cms_document', { key: 'about' })]),
      assistant('', [
        toolCall('c3', 'propose_cms_patch', {
          document: 'about',
          summary: 'Tightened the biography.',
          edits: [{ path: 'paragraphs.1', value: 'I coach, fuel, and treat athletes as one system.' }],
        }),
      ]),
      assistant('I tightened the second paragraph and left every claim that the web could not confirm.'),
    ]);
    events = await run.collect();
    calls = run.calls;
    store = run.store;
  });

  it('searches, reads the document, proposes a patch, then explains itself', () => {
    assert.deepEqual(
      events.filter(event => event.type === 'tool_call').map(event => event.name),
      ['web_search', 'read_cms_document', 'propose_cms_patch'],
    );
    assert.deepEqual(
      events.map(event => event.type),
      [
        'status',
        'tool_call',
        'tool_result',
        'status',
        'tool_call',
        'tool_result',
        'status',
        'tool_call',
        'tool_result',
        'patch',
        'status',
        'message',
        'done',
      ],
    );
    assert.match(events.at(-2).text, /tightened/i);
    assert.equal(events.at(-1).patches, 1);
  });

  it('reports every tool call as successful with a summary the chat can render', () => {
    const results = events.filter(event => event.type === 'tool_result');
    assert.ok(results.every(result => result.ok === true), 'a tool call failed');
    assert.deepEqual(
      results.map(result => result.summary),
      ['2 sources', 'About', '1 field'],
    );
  });

  it('passes web sources through for citation', () => {
    const search = events.find(event => event.type === 'tool_result' && event.name === 'web_search');
    assert.deepEqual(
      search.data.results.map(result => result.url),
      ['https://example.com/taylor-gohn', 'https://example.com/interview'],
    );
    assert.equal(search.data.results[0].score, 0.91);
    assert.match(search.data.answer, /Taylor Gohn/);
  });

  it('emits a patch as a reviewable diff, not as saved content', () => {
    const { patch } = events.find(event => event.type === 'patch');
    assert.equal(patch.documentKey, 'about');
    assert.equal(patch.documentTitle, 'About');
    assert.equal(patch.summary, 'Tightened the biography.');
    assert.deepEqual(patch.edits, [
      {
        path: 'paragraphs.1',
        before: ABOUT.paragraphs[1],
        after: 'I coach, fuel, and treat athletes as one system.',
      },
    ]);
    assert.equal(patch.content, undefined, 'a patch must not carry a whole document');
  });

  it('leaves the stored draft untouched', () => {
    assert.deepEqual(store.get('about'), ABOUT);
  });

  it('keeps the patched result the same shape as the draft', () => {
    const { patch } = events.find(event => event.type === 'patch');
    const patched = structuredClone(ABOUT);
    patched.paragraphs[1] = patch.edits[0].after;
    assert.equal(sameShape(ABOUT, patched), true);
  });

  it('sends the voice lock and the tool schemas to the model', () => {
    const first = calls.find(call => call.body.model === 'openai/gpt-oss-120b').body;
    const system = first.messages.filter(message => message.role === 'system').map(m => m.content).join('\n');
    assert.match(system, /Taylor Gohn/);
    assert.match(system, /Never write a street address, phone number/);
    assert.match(system, /Strickland Technology/);
    assert.match(system, /paragraphs\.1/, 'the selected field is not in context');
    assert.deepEqual(
      first.tools.map(tool => tool.function.name),
      ['web_search', 'fetch_url', 'read_cms_document', 'propose_cms_patch'],
    );
    assert.equal(first.tool_choice, 'auto');
  });

  it('replays tool results back to the model under their call ids', () => {
    const last = calls.filter(call => call.body.model === 'openai/gpt-oss-120b').at(-1).body;
    const toolMessages = last.messages.filter(message => message.role === 'tool');
    assert.deepEqual(
      toolMessages.map(message => message.tool_call_id),
      ['c1', 'c2', 'c3'],
    );
    assert.ok(
      last.messages.some(message => message.role === 'assistant' && Array.isArray(message.tool_calls)),
      'the assistant turn that requested the tools was not replayed',
    );
  });

  it('never sends the model anything but the documented message fields', () => {
    for (const call of calls) {
      for (const message of call.body.messages) {
        assert.deepEqual(
          Object.keys(message).filter(key => !['role', 'content', 'tool_calls', 'tool_call_id'].includes(key)),
          [],
        );
      }
    }
  });
});

describe('agent token thrift', () => {
  it('trims tool output the model has already acted on and keeps the newest whole', async () => {
    const { collect, calls } = harness(
      [
        assistant('', [toolCall('p1', 'fetch_url', { url: 'https://example.com/one' })]),
        assistant('', [toolCall('p2', 'fetch_url', { url: 'https://example.com/two' })]),
        assistant('Both pages say the same thing.'),
      ],
      { pageText: 'coaching '.repeat(400) },
    );

    await collect();
    const last = calls.filter(call => call.body.model === 'openai/gpt-oss-120b').at(-1).body;
    const toolMessages = last.messages.filter(message => message.role === 'tool');

    assert.equal(toolMessages.length, 2);
    assert.match(toolMessages[0].content, /earlier output trimmed/);
    assert.ok(toolMessages[0].content.length < 800, 'the older tool output was not trimmed');
    assert.doesNotMatch(toolMessages[1].content, /earlier output trimmed/);
    assert.ok(toolMessages[1].content.length > 1000, 'the newest tool output must stay whole');
  });
});

describe('agent recovery', () => {
  it('feeds a rejected patch back to the model and accepts its correction', async () => {
    const { collect } = harness([
      assistant('', [
        toolCall('bad', 'propose_cms_patch', {
          document: 'about',
          summary: 'Add a tagline.',
          edits: [{ path: 'tagline', value: 'Invented field' }],
        }),
      ]),
      assistant('', [
        toolCall('good', 'propose_cms_patch', {
          document: 'about',
          summary: 'Sharpened the heading.',
          edits: [{ path: 'heading', value: 'Performance and Recovery' }],
        }),
      ]),
      assistant('I could not add a new field, so I sharpened the heading instead.'),
    ]);

    const events = await collect();
    const results = events.filter(event => event.type === 'tool_result');
    assert.equal(results[0].ok, false);
    assert.match(results[0].error, /No field exists at "tagline"/);
    assert.equal(results[1].ok, true);

    const patches = events.filter(event => event.type === 'patch');
    assert.equal(patches.length, 1, 'the rejected patch must not reach the editor');
    assert.equal(patches[0].patch.edits[0].path, 'heading');
  });

  it('rejects a patch that would resize an array', async () => {
    const { collect } = harness([
      assistant('', [
        toolCall('bad', 'propose_cms_patch', {
          document: 'about',
          summary: 'Add a paragraph.',
          edits: [{ path: 'paragraphs.2', value: 'A third paragraph.' }],
        }),
      ]),
      assistant('I cannot add a paragraph, only rewrite the two that exist.'),
    ]);

    const events = await collect();
    assert.equal(events.filter(event => event.type === 'patch').length, 0);
    assert.match(events.find(event => event.type === 'tool_result').error, /No field exists/);
  });

  it('rejects a patch aimed at a document that does not exist', async () => {
    const { collect } = harness([
      assistant('', [
        toolCall('bad', 'propose_cms_patch', {
          document: 'pricing',
          summary: 'Set prices.',
          edits: [{ path: 'heading', value: '$100' }],
        }),
      ]),
      assistant('There is no pricing document.'),
    ]);

    const events = await collect();
    assert.match(events.find(event => event.type === 'tool_result').error, /No document called "pricing"/);
  });

  it('asks for the arguments again when they are not valid JSON', async () => {
    const { collect } = harness([
      assistant('', [{ id: 'x', type: 'function', function: { name: 'web_search', arguments: '{query:' } }]),
      assistant('I could not run that search.'),
    ]);

    const events = await collect();
    const result = events.find(event => event.type === 'tool_result');
    assert.equal(result.ok, false);
    assert.equal(result.summary, 'unreadable arguments');
    assert.equal(events.some(event => event.type === 'tool_call'), false);
  });

  it('stops at the step limit rather than looping forever', async () => {
    const script = Array.from({ length: 6 }, (_, index) =>
      assistant('', [toolCall(`c${index}`, 'web_search', { query: `attempt ${index}` })]),
    );
    const { collect } = harness(script);

    const events = await collect();
    const done = events.at(-1);
    assert.equal(done.type, 'done');
    assert.equal(done.truncated, true);
    assert.equal(done.steps, 6);
    assert.match(events.at(-2).text, /step limit/);
  });

  it('surfaces a free-tier rate limit as a retryable message', async () => {
    const { collect } = harness([
      () => jsonResponse({ error: { message: 'rate limit reached' } }, { status: 429, headers: { 'retry-after': '90' } }),
    ]);

    await assert.rejects(collect(), { status: 429, message: /rate limited.*90s/i });
  });

  it('reports a bad server credential as configuration, never as a key prompt', async () => {
    const { collect } = harness([
      () => jsonResponse({ error: { message: 'Invalid API Key' } }, { status: 401 }),
    ]);

    await assert.rejects(collect(), { status: 503, message: /GROQ_API_KEY/ });
  });
});

describe('fetch_url safety', () => {
  const lookupImpl = async host => {
    const table = {
      'example.com': [{ address: '93.184.216.34' }],
      'internal.example': [{ address: '10.0.0.5' }],
      'meta.example': [{ address: '169.254.169.254' }],
      'six.example': [{ address: 'fd00::1' }],
      'mapped.example': [{ address: '::ffff:127.0.0.1' }],
    };
    if (!table[host]) throw new Error('ENOTFOUND');
    return table[host];
  };

  const page = (body, contentType = 'text/html; charset=utf-8', status = 200) => ({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: name => ({ 'content-type': contentType }[name.toLowerCase()] ?? null) },
    arrayBuffer: async () => new TextEncoder().encode(body).buffer,
  });

  it('reads a public page as text', async () => {
    const result = await fetchUrlAsText('https://example.com/about', {
      lookupImpl,
      fetchImpl: async () => page('<html><head><title>Coach</title></head><body><p>Hello</p><script>bad()</script></body></html>'),
    });
    assert.equal(result.title, 'Coach');
    assert.match(result.text, /Hello/);
    assert.doesNotMatch(result.text, /bad\(\)/);
  });

  it('refuses private, loopback, link-local, and mapped addresses', async () => {
    const fetchImpl = async () => {
      throw new Error('the guard should have stopped this request');
    };
    for (const host of ['internal.example', 'meta.example', 'six.example', 'mapped.example']) {
      await assert.rejects(fetchUrlAsText(`https://${host}/`, { lookupImpl, fetchImpl }), {
        status: 403,
      });
    }
  });

  it('refuses non-http schemes, credentials, and unresolvable hosts', async () => {
    const fetchImpl = async () => page('nope');
    await assert.rejects(fetchUrlAsText('file:///etc/passwd', { lookupImpl, fetchImpl }), { status: 400 });
    await assert.rejects(fetchUrlAsText('https://user:pass@example.com/', { lookupImpl, fetchImpl }), {
      status: 400,
    });
    await assert.rejects(fetchUrlAsText('https://nowhere.example/', { lookupImpl, fetchImpl }), { status: 400 });
    await assert.rejects(fetchUrlAsText('not a url', { lookupImpl, fetchImpl }), { status: 400 });
  });

  it('re-checks the destination of a redirect', async () => {
    let hop = 0;
    const fetchImpl = async () => {
      hop += 1;
      if (hop === 1) {
        return {
          ok: false,
          status: 302,
          headers: { get: name => (name.toLowerCase() === 'location' ? 'https://internal.example/' : null) },
        };
      }
      throw new Error('the guard should have stopped the second hop');
    };
    await assert.rejects(fetchUrlAsText('https://example.com/go', { lookupImpl, fetchImpl }), { status: 403 });
  });

  it('refuses a body that is not text', async () => {
    await assert.rejects(
      fetchUrlAsText('https://example.com/logo.png', {
        lookupImpl,
        fetchImpl: async () => page('binary', 'image/png'),
      }),
      { status: 415 },
    );
  });

  it('truncates a body past the byte ceiling', async () => {
    const result = await fetchUrlAsText('https://example.com/long', {
      lookupImpl,
      maxBytes: 64,
      fetchImpl: async () => page('<p>'.concat('word '.repeat(200), '</p>'), 'text/html'),
    });
    assert.equal(result.truncated, true);
    assert.ok(result.text.length <= 64);
  });
});

describe('htmlToText', () => {
  it('drops markup and scripts, keeps block structure, and decodes entities', () => {
    const text = htmlToText(
      '<style>p{}</style><h1>Coach &amp; Therapist</h1><p>First</p><p>Second&nbsp;line</p><!-- note -->',
    );
    assert.equal(text, 'Coach & Therapist\nFirst\nSecond line');
  });
});
