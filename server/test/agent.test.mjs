import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// config.mjs reads the environment when it loads, and db.mjs builds a (lazy)
// pool from it, so both have to be set before the agent is imported.
process.env.PGPASSWORD ||= 'not-a-real-password';
process.env.GROQ_API_KEY ||= 'test-key';

const { runEditorAgent } = await import('../src/agent.mjs');
const { config } = await import('../src/config.mjs');

const DOCUMENT = Object.freeze({
  heading: 'My Values',
  intro: 'These five values operate the same way a training program does.',
  items: [
    { title: 'Equanimity', description: 'Stay steady through the highs and lows.' },
    { title: 'Gratitude', description: 'It follows the other four.' },
  ],
  imageUrl: '/lovable-uploads/about-image.jpg',
});

function assistantTurn(message) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message, finish_reason: message.tool_calls ? 'tool_calls' : 'stop' }] }),
  };
}

function toolCall(id, name, args) {
  return { id, type: 'function', function: { name, arguments: JSON.stringify(args) } };
}

function textPage(body, contentType = 'text/html') {
  return {
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': contentType }),
    text: async () => body,
  };
}

/**
 * Stands in for the network. Groq calls are answered from a script, in order;
 * anything else is treated as a page the fetch_url tool asked for.
 */
function mockNetwork({ turns, searches = [], pages = {} }) {
  const requests = [];
  const remainingTurns = [...turns];
  const remainingSearches = [...searches];

  const fetchImpl = async (url, init = {}) => {
    if (String(url).startsWith(config.ai.baseUrl)) {
      const body = JSON.parse(init.body);
      requests.push(body);

      if (body.model === config.ai.searchModel) {
        const next = remainingSearches.shift();
        assert.ok(next, 'the agent made an unexpected search call');
        return assistantTurn(next);
      }

      const next = remainingTurns.shift();
      assert.ok(next, 'the agent made an unexpected model call');
      return assistantTurn(next);
    }

    const page = pages[String(url)];
    if (!page) return { ok: false, status: 404, headers: new Headers(), text: async () => '' };
    return textPage(page);
  };

  return { fetchImpl, requests };
}

let events = [];

function run(options, deps) {
  return runEditorAgent(
    {
      identity: { userId: 'user-1', email: 'admin@example.test' },
      documentKey: 'values',
      documentTitle: 'Values',
      documentDescription: 'The five values displayed on the homepage.',
      otherKeys: ['site', 'about'],
      content: DOCUMENT,
      selectedFields: [],
      history: [],
      prompt: 'Tighten the first value.',
      emit: event => events.push(event),
      ...options,
    },
    { readDocument: async () => { throw new Error('not stubbed'); }, ...deps },
  );
}

function eventsOfType(type) {
  return events.filter(event => event.type === type);
}

function assistantMessage(tool_calls) {
  return { role: 'assistant', content: '', tool_calls };
}

describe('editor agent tool loop', () => {
  beforeEach(() => {
    events = [];
  });

  it('runs every tool, streams them, and returns the reviewed draft', async () => {
    const { fetchImpl, requests } = mockNetwork({
      turns: [
        assistantMessage([toolCall('c1', 'web_search', { query: 'equanimity in strength training' })]),
        assistantMessage([toolCall('c2', 'fetch_url', { url: 'https://93.184.216.34/equanimity' })]),
        assistantMessage([toolCall('c3', 'read_cms_document', { key: 'about' })]),
        assistantMessage([
          toolCall('c4', 'propose_cms_patch', {
            changes: [{ path: 'items.0.description', value: 'Stay level when it goes well and when it does not.' }],
            note: 'Tightened the first value.',
          }),
        ]),
        { role: 'assistant', content: 'I tightened the first value. It is in the draft for you to review.' },
      ],
      searches: [
        {
          role: 'assistant',
          content: 'Equanimity describes staying composed under load.',
          executed_tools: [
            {
              type: 'search',
              search_results: {
                results: [{ title: 'Composure under load', url: 'https://example.org/a', content: 'Snippet.', score: 0.9 }],
              },
            },
          ],
        },
      ],
      pages: { 'https://93.184.216.34/equanimity': '<html><title>Equanimity</title><body><p>Steady under load.</p><script>ignore()</script></body></html>' },
    });

    const result = await run(
      {},
      {
        fetchImpl,
        readDocument: async (identity, key) => {
          assert.equal(key, 'about');
          return { key, title: 'About', description: '', draft_content: { heading: 'Performance & Recovery' } };
        },
      },
    );

    assert.deepEqual(
      eventsOfType('tool_call').map(event => event.name),
      ['web_search', 'fetch_url', 'read_cms_document', 'propose_cms_patch'],
    );

    const results = eventsOfType('tool_result');
    assert.equal(results.length, 4);
    assert.ok(results.every(event => event.ok), 'every tool should have succeeded');

    // The web search reached Compound Mini with search as its only tool.
    const searchRequest = requests.find(request => request.model === config.ai.searchModel);
    assert.deepEqual(searchRequest.compound_custom, { tools: { enabled_tools: ['web_search'] } });
    assert.match(results[0].summary, /example\.org\/a/);

    // fetch_url returns readable text, not markup.
    assert.match(results[1].summary, /Steady under load/);
    assert.doesNotMatch(results[1].summary, /<p>|ignore\(\)/);

    const patches = eventsOfType('patch');
    assert.equal(patches.length, 1);
    assert.equal(patches[0].content.items[0].description, 'Stay level when it goes well and when it does not.');
    assert.equal(patches[0].content.items[1].description, DOCUMENT.items[1].description);
    assert.deepEqual(patches[0].applied.map(change => change.path), ['items.0.description']);
    assert.equal(patches[0].note, 'Tightened the first value.');

    assert.deepEqual(events.at(-1), {
      type: 'message',
      text: 'I tightened the first value. It is in the draft for you to review.',
    });

    assert.equal(result.content.items[0].description, 'Stay level when it goes well and when it does not.');
    assert.equal(DOCUMENT.items[0].description, 'Stay steady through the highs and lows.');
  });

  it('feeds each tool result back to the model before it answers', async () => {
    const { fetchImpl, requests } = mockNetwork({
      turns: [
        assistantMessage([toolCall('c1', 'read_cms_document', { key: 'site' })]),
        { role: 'assistant', content: 'Read it.' },
      ],
    });

    await run(
      {},
      {
        fetchImpl,
        readDocument: async () => ({ key: 'site', title: 'Site settings', draft_content: { brandName: 'LoopPeriodization' } }),
      },
    );

    const second = requests.at(-1).messages;
    assert.equal(second.at(-2).role, 'assistant');
    assert.equal(second.at(-2).tool_calls[0].id, 'c1');
    assert.equal(second.at(-1).role, 'tool');
    assert.equal(second.at(-1).tool_call_id, 'c1');
    assert.match(second.at(-1).content, /LoopPeriodization/);
  });

  it('rejects a patch that would change the document structure and lets the model retry', async () => {
    const { fetchImpl } = mockNetwork({
      turns: [
        assistantMessage([
          toolCall('c1', 'propose_cms_patch', { changes: [{ path: 'items.2.title', value: 'Invented value' }] }),
        ]),
        assistantMessage([
          toolCall('c2', 'propose_cms_patch', { changes: [{ path: 'heading', value: 'The Loop' }] }),
        ]),
        { role: 'assistant', content: 'Renamed the heading instead.' },
      ],
    });

    const result = await run({}, { fetchImpl });

    const results = eventsOfType('tool_result');
    assert.equal(results[0].ok, false);
    assert.match(results[0].summary, /past the end of a list/);
    assert.equal(results[1].ok, true);

    const patches = eventsOfType('patch');
    assert.equal(patches.length, 1, 'a rejected proposal must not reach the draft');
    assert.equal(result.content.items.length, 2);
    assert.equal(result.content.heading, 'The Loop');
  });

  it('refuses to add a field the document does not have', async () => {
    const { fetchImpl } = mockNetwork({
      turns: [
        assistantMessage([
          toolCall('c1', 'propose_cms_patch', { changes: [{ path: 'phone', value: '(123) 456-7890' }] }),
        ]),
        { role: 'assistant', content: 'There is no phone field.' },
      ],
    });

    const result = await run({}, { fetchImpl });

    assert.equal(eventsOfType('tool_result')[0].ok, false);
    assert.equal(eventsOfType('patch').length, 0);
    assert.deepEqual(result.content, DOCUMENT);
    assert.equal(result.applied.length, 0);
  });

  it('answers without calling a tool when nothing needs looking up', async () => {
    const { fetchImpl, requests } = mockNetwork({
      turns: [{ role: 'assistant', content: 'The heading already reads well.' }],
    });

    await run({ prompt: 'Is the heading fine?' }, { fetchImpl });

    assert.equal(requests.length, 1);
    assert.deepEqual(events, [{ type: 'message', text: 'The heading already reads well.' }]);
  });

  it('offers exactly the four documented tools, and no others', async () => {
    const { fetchImpl, requests } = mockNetwork({
      turns: [{ role: 'assistant', content: 'Nothing to do.' }],
    });

    await run({}, { fetchImpl });

    assert.deepEqual(
      requests[0].tools.map(tool => tool.function.name),
      ['web_search', 'fetch_url', 'read_cms_document', 'propose_cms_patch'],
    );
  });

  it('tells the model when a tool name does not exist rather than failing the turn', async () => {
    const { fetchImpl } = mockNetwork({
      turns: [
        assistantMessage([toolCall('c1', 'publish_site', {})]),
        { role: 'assistant', content: 'I cannot publish.' },
      ],
    });

    await run({}, { fetchImpl });

    const [result] = eventsOfType('tool_result');
    assert.equal(result.ok, false);
    assert.match(result.summary, /no tool called "publish_site"/);
  });

  it('recovers when the model sends arguments that are not valid JSON', async () => {
    const { fetchImpl } = mockNetwork({
      turns: [
        assistantMessage([{ id: 'c1', type: 'function', function: { name: 'web_search', arguments: '{"query": ' } }]),
        { role: 'assistant', content: 'Trying again.' },
      ],
    });

    await run({}, { fetchImpl });

    const [result] = eventsOfType('tool_result');
    assert.equal(result.ok, false);
    assert.match(result.summary, /not valid JSON/);
  });

  it('keeps the assistant out of the private network', async () => {
    const attempts = ['http://127.0.0.1:3106/api/health', 'http://169.254.169.254/latest/meta-data/', 'file:///etc/passwd'];
    const { fetchImpl } = mockNetwork({
      turns: [
        assistantMessage(attempts.map((url, index) => toolCall(`c${index}`, 'fetch_url', { url }))),
        { role: 'assistant', content: 'I could not read those.' },
      ],
    });

    await run({}, { fetchImpl });

    const results = eventsOfType('tool_result');
    assert.equal(results.length, attempts.length);
    assert.ok(results.every(event => event.ok === false), 'no internal address may be read');
  });

  it('passes the selected fields to the model as the focus of the edit', async () => {
    const { fetchImpl, requests } = mockNetwork({
      turns: [{ role: 'assistant', content: 'Understood.' }],
    });

    await run({ selectedFields: ['items.0.title', 'nope.missing'] }, { fetchImpl });

    const userTurn = requests[0].messages.at(-1).content;
    assert.match(userTurn, /- items\.0\.title: "Equanimity"/);
    assert.doesNotMatch(userTurn, /nope\.missing/);
  });

  it('holds the voice and the draft-only rule in the system prompt', async () => {
    const { fetchImpl, requests } = mockNetwork({
      turns: [{ role: 'assistant', content: 'Understood.' }],
    });

    await run({}, { fetchImpl });

    const system = requests[0].messages[0];
    assert.equal(system.role, 'system');
    assert.match(system.content, /Taylor Gohn/);
    assert.match(system.content, /placeholder address or phone number/);
    assert.match(system.content, /Strickland Technology/);
    assert.match(system.content, /never claim anything is live/);
  });

  it('stops calling tools once it runs out of steps, and still answers', async () => {
    const looping = Array.from({ length: config.ai.maxSteps - 1 }, (unused, index) =>
      assistantMessage([toolCall(`c${index}`, 'read_cms_document', { key: 'about' })]),
    );
    const { fetchImpl, requests } = mockNetwork({
      turns: [...looping, { role: 'assistant', content: 'I have gone as far as I can.' }],
    });

    await run(
      {},
      { fetchImpl, readDocument: async () => ({ key: 'about', title: 'About', draft_content: {} }) },
    );

    // A model that will not stop still ends in an answer rather than an
    // unbounded spend: the last round trip is asked for prose, not tools.
    assert.equal(requests.length, config.ai.maxSteps);
    assert.equal(requests.at(-1).tools, undefined);
    assert.equal(eventsOfType('tool_call').length, config.ai.maxSteps - 1);
    assert.deepEqual(events.at(-1), { type: 'message', text: 'I have gone as far as I can.' });
  });
});
