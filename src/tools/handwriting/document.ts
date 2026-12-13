import { strFromU8, unzipSync } from 'fflate';

// Only expand the main story, ignoring media, macros and external relationships.
export function readDocument(bytes: Uint8Array) {
  const limit = 5 * 1024 ** 2;
  const path = 'word/document.xml';
  const files = unzipSync(bytes, { filter: entry => entry.name === path && entry.originalSize <= limit && entry.originalSize > 0 });
  const data = files[path];
  if (!data || data.length > limit) throw Error('Missing or oversized document');
  const xml = strFromU8(data);
  if (/<!DOCTYPE/i.test(xml)) throw Error('Invalid document');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw Error('Invalid XML');
  return Array.from(doc.getElementsByTagNameNS('*', 'p'), p =>
    Array.from(p.getElementsByTagNameNS('*', '*'), el => {
      switch (el.localName) {
        case 't': return el.textContent;
        case 'br': case 'cr': return '\n';
        case 'tab': return '\t';
        default: return '';
      }
    }).join('')
  ).join('\n');
}
