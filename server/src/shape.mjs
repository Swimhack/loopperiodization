/**
 * The model may rewrite text, and nothing else.
 *
 * Keys, types, nesting, and array lengths must survive untouched, so a response
 * cannot introduce fields the editor does not render, drop a section, or change
 * a string into an object. Rendering code downstream assumes the shape declared
 * in default-content.ts, and this is what keeps that assumption true.
 */
export function sameShape(original, candidate) {
  if (original === null || candidate === null) return original === candidate;

  const originalIsArray = Array.isArray(original);
  if (originalIsArray !== Array.isArray(candidate)) return false;

  if (originalIsArray) {
    if (original.length !== candidate.length) return false;
    return original.every((item, index) => sameShape(item, candidate[index]));
  }

  if (typeof original === 'object') {
    if (typeof candidate !== 'object') return false;
    const originalKeys = Object.keys(original).sort();
    const candidateKeys = Object.keys(candidate).sort();
    if (originalKeys.length !== candidateKeys.length) return false;
    if (originalKeys.some((key, index) => key !== candidateKeys[index])) return false;
    return originalKeys.every(key => sameShape(original[key], candidate[key]));
  }

  return typeof original === typeof candidate;
}
