import test from 'node:test';
import assert from 'node:assert/strict';
import { extractFinalTranscripts, pickDocumentKey } from '../src/voice-parse.mjs';

test('pickDocumentKey maps conversation words to a section', () => {
  assert.equal(pickDocumentKey('tell me about your mission'), 'mission');
  assert.equal(pickDocumentKey('what coaching services do you offer'), 'services');
  assert.equal(pickDocumentKey('just talking about training'), 'about');
});

test('extractFinalTranscripts ignores partials and assistant speech', () => {
  const heard = extractFinalTranscripts({
    message: { type: 'transcript', role: 'user', transcriptType: 'final', transcript: 'I need better recovery copy' },
  });
  assert.equal(heard.kind, 'heard');
  assert.deepEqual(heard.transcripts, ['I need better recovery copy']);

  const partial = extractFinalTranscripts({
    message: { type: 'transcript', role: 'user', transcriptType: 'partial', transcript: 'I need' },
  });
  assert.deepEqual(partial.transcripts, []);
});

test('extractFinalTranscripts marks the line live without needing a spoken command', () => {
  const live = extractFinalTranscripts({
    message: { type: 'status-update', status: 'in-progress', call: { id: 'call-1' } },
  });
  assert.equal(live.kind, 'live');
  assert.equal(live.callId, 'call-1');
});
