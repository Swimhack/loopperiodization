import { loadVoiceActor } from '../src/voice.mjs';
import { readDraftDocument, saveDraft, publishDocument } from '../src/cms.mjs';

const heading = process.argv[2] || '';
if (!heading) {
  console.error('usage: restore-about-heading.mjs <heading>');
  process.exit(1);
}

const identity = await loadVoiceActor();
const current = await readDraftDocument(identity, 'about');
const next = { ...(current.draft_content || {}), heading };
await saveDraft(identity, 'about', next);
await publishDocument(identity, 'about', 'Restore after listen-line verify');
console.log('restored');
process.exit(0);
