import crypto from 'node:crypto';
import { config } from './config.mjs';
import { pool } from './db.mjs';
import { listDocuments, readDraftDocument, saveDraft, publishDocument } from './cms.mjs';
import { runEditorAgent } from './agent.mjs';
import { HttpError } from './http.mjs';
import { extractFinalTranscripts, pickDocumentKey } from './voice-parse.mjs';

export { extractFinalTranscripts, pickDocumentKey };

/**
 * Silent listen line → editor agent.
 *
 * The Vapi assistant answers mute and never speaks. This module takes final
 * transcripts, waits a short beat so a sentence can finish, then asks the
 * existing CMS editor to infer copy changes from the conversation. James does
 * not have to issue a verbal command. Nothing here is SMS.
 */

const MAX_EVENTS = 80;
const events = [];
let lastUpdated = new Date().toISOString();
let live = false;
let callId = '';
let utterances = [];
const heardOnce = new Set();
let flushTimer = null;
let flushing = false;
let actor = null;

function timingSafeEqual(a, b) {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  if (!left.length || left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

export function voiceAuthorized(req) {
  const expected = config.voice.secret;
  if (!expected) return false;
  const got =
    req.headers['x-vapi-secret'] ||
    req.headers['x-lp-voice-secret'] ||
    '';
  return timingSafeEqual(got, expected);
}

function pushEvent(event) {
  events.push({ ...event, at: new Date().toISOString() });
  while (events.length > MAX_EVENTS) events.shift();
  lastUpdated = events[events.length - 1].at;
}

export function publicVoiceView() {
  return {
    ok: true,
    phone: config.voice.phoneDisplay,
    live,
    call_id: callId || null,
    updated_at: lastUpdated,
    last_heard: [...events].reverse().find(row => row.type === 'heard')?.text || '',
    last_publish: [...events].reverse().find(row => row.type === 'published') || null,
    events: events.slice(-40),
  };
}

export async function loadVoiceActor() {
  if (config.voice.actorUserId && config.voice.actorEmail) {
    actor = { userId: config.voice.actorUserId, email: config.voice.actorEmail };
    return actor;
  }
  if (!config.voice.actorEmail) {
    throw new Error('No CMS administrator is configured for the listen line');
  }
  // login_start is SECURITY DEFINER and read-only: it returns the user id
  // for an email. lp_app cannot select app.users directly.
  const { rows } = await pool.query('select user_id from app.login_start($1)', [
    config.voice.actorEmail,
  ]);
  if (!rows[0]?.user_id) throw new Error('No CMS administrator is available for the listen line');
  actor = { userId: rows[0].user_id, email: config.voice.actorEmail };
  return actor;
}

function scheduleFlush(immediate = false) {
  if (flushTimer) clearTimeout(flushTimer);
  if (immediate) {
    flushTimer = null;
    void flushConversation();
    return;
  }
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushConversation();
  }, config.voice.debounceMs);
}

async function flushConversation() {
  if (flushing) return;
  const blob = utterances.join(' ').replace(/\s+/g, ' ').trim();
  if (blob.length < 24) return;
  flushing = true;
  const documentKey = pickDocumentKey(blob, 'about');
  const workingUtterances = utterances.slice();
  utterances = [];

  try {
    const identity = actor || (await loadVoiceActor());
    const documents = await listDocuments(identity);
    const document = documents.find(row => row.key === documentKey) || documents.find(row => row.key === 'about');
    if (!document) throw new HttpError(404, 'No CMS document for the listen line');

    const current = await readDraftDocument(identity, document.key);
    const collected = [];
    const emit = event => {
      if (event.type === 'patch') collected.push(event);
      if (event.type === 'error') pushEvent({ type: 'error', text: event.message, document: document.key });
    };

    const result = await runEditorAgent({
      identity,
      documentKey: document.key,
      documentTitle: document.title,
      documentDescription: document.description,
      otherKeys: documents.map(row => row.key).filter(key => key !== document.key),
      content: current.draft_content,
      selectedFields: [],
      history: [],
      prompt: workingUtterances.join('\n'),
      mode: 'listen',
      emit,
    });

    const applied = result.applied || [];
    if (!applied.length) {
      pushEvent({
        type: 'idle',
        text: 'Heard the conversation. Nothing on the site needed a change yet.',
        document: document.key,
      });
      return;
    }

    await saveDraft(identity, document.key, result.content);
    await publishDocument(identity, document.key, 'Published from the silent listen line');
    pushEvent({
      type: 'published',
      document: document.key,
      title: document.title,
      note: result.note || '',
      applied,
      text: result.note || `Updated ${document.title} from the call.`,
    });
  } catch (error) {
    console.error('[voice] flush failed', error?.message || error);
    pushEvent({ type: 'error', text: error instanceof HttpError ? error.message : 'Listen line could not apply that turn' });
    utterances = workingUtterances.concat(utterances);
  } finally {
    flushing = false;
  }
}

export async function ingestVoicePayload(body) {
  const parsed = extractFinalTranscripts(body);
  const incoming = parsed.callId || '';
  if (incoming && incoming !== callId) {
    callId = incoming;
    utterances = [];
    heardOnce.clear();
  } else if (incoming) {
    callId = incoming;
  }

  if (parsed.kind === 'live') {
    const already = live;
    live = true;
    if (!already) {
      pushEvent({ type: 'live', text: 'Line is listening. No speech from this side.' });
    }
    return publicVoiceView();
  }

  if (parsed.kind === 'ended') {
    live = false;
    for (const text of parsed.transcripts || []) {
      if (!utterances.includes(text)) utterances.push(text);
    }
    pushEvent({ type: 'ended', text: 'Call ended. Applying what was said.' });
    scheduleFlush(true);
    return publicVoiceView();
  }

  if (parsed.kind === 'heard') {
    live = true;
    for (const text of parsed.transcripts || []) {
      const clean = text.replace(/\s+/g, ' ').trim();
      if (clean.length < 2) continue;
      const key = clean.toLowerCase();
      if (heardOnce.has(key)) continue;
      heardOnce.add(key);
      utterances.push(clean);
      pushEvent({ type: 'heard', text: clean });
    }
    if (utterances.length) scheduleFlush(false);
  }

  return publicVoiceView();
}
