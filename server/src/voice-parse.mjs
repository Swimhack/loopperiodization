const SECTION_HINTS = [
  { key: 'mission', words: ['mission', 'purpose'] },
  { key: 'services', words: ['service', 'services', 'coaching', 'massage', 'offer', 'cta'] },
  { key: 'schedule', words: ['schedule', 'hours', 'booking', 'book'] },
  { key: 'contact', words: ['contact', 'email', 'reach'] },
  { key: 'values', words: ['values', 'value'] },
  { key: 'about', words: ['about', 'heading', 'headline', 'home', 'story', 'who i am'] },
];

export function pickDocumentKey(text, fallback = 'about') {
  const hay = String(text || '').toLowerCase();
  for (const row of SECTION_HINTS) {
    if (row.words.some(word => hay.includes(word))) return row.key;
  }
  return fallback;
}

export function extractFinalTranscripts(body) {
  const msg = body?.message || body || {};
  const type = String(msg.type || body?.type || '');
  const out = [];

  if (type === 'status-update' || type === 'status-update-complete') {
    const status = String(msg.status || '');
    if (status === 'in-progress' || status === 'in_progress') {
      return { kind: 'live', callId: String(msg.call?.id || body?.call?.id || '') };
    }
    if (status === 'ended' || status === 'forwarding') {
      return { kind: 'ended', callId: String(msg.call?.id || body?.call?.id || '') };
    }
  }

  if (type === 'end-of-call-report') {
    const artifact = msg.artifact || {};
    const messages = Array.isArray(artifact.messages) ? artifact.messages : [];
    for (const turn of messages) {
      const role = String(turn.role || '');
      const text = String(turn.message || turn.content || '').trim();
      if (role === 'user' && text) out.push(text);
    }
    return { kind: 'ended', callId: String(msg.call?.id || ''), transcripts: out };
  }

  if (type === 'transcript') {
    const role = String(msg.role || '');
    const final = String(msg.transcriptType || msg.transcript_type || 'final') !== 'partial';
    const text = String(msg.transcript || msg.text || '').trim();
    if (final && role !== 'assistant' && text) out.push(text);
    return { kind: 'heard', callId: String(msg.call?.id || ''), transcripts: out };
  }

  if (type === 'conversation-update') {
    const messages = Array.isArray(msg.messages) ? msg.messages : [];
    for (const turn of messages) {
      const role = String(turn.role || '');
      const text = String(turn.message || turn.content || '').trim();
      if (role === 'user' && text) out.push(text);
    }
    return { kind: 'heard', callId: String(msg.call?.id || ''), transcripts: [...new Set(out)] };
  }

  return { kind: 'ignore', transcripts: [] };
}
