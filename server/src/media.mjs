import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.mjs';
import { HttpError } from './http.mjs';

/**
 * Content-Type is attacker-controlled, so the bytes are checked too. Only these
 * four image formats are accepted, and the stored name is generated here — a
 * client-supplied filename is never used for the path.
 */
function sniff(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (buffer.length >= 6 && buffer.subarray(0, 6).toString('latin1').match(/^GIF8[79]a$/)) {
    return 'image/gif';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function mediaRoot() {
  return path.join(config.siteRoot, 'media');
}

export async function storeImage({ documentKey, declaredType, buffer }) {
  if (buffer.length === 0) throw new HttpError(400, 'Empty upload');
  if (buffer.length > config.media.maxBytes) {
    throw new HttpError(413, 'Image is larger than the 10 MB limit');
  }

  const actualType = sniff(buffer);
  if (!actualType) throw new HttpError(415, 'Unsupported image format');

  const baseType = String(declaredType ?? '').split(';')[0].trim().toLowerCase();
  if (baseType && baseType !== actualType) {
    throw new HttpError(415, 'Image contents do not match the declared type');
  }

  const extension = config.media.allowedTypes.get(actualType);
  if (!extension) throw new HttpError(415, 'Unsupported image format');

  const directory = path.join(mediaRoot(), documentKey);
  await fs.mkdir(directory, { recursive: true });

  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${extension}`;
  await fs.writeFile(path.join(directory, name), buffer, { mode: 0o644 });

  return { url: `/media/${documentKey}/${name}`, contentType: actualType, bytes: buffer.length };
}
