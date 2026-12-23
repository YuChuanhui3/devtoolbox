import { inflateSync } from 'fflate';

// 85 printable ASCII characters; omit quotes, slashes and HTML delimiters.
export const dictionaryAlphabet = Array.from({ length: 94 }, (_, i) => String.fromCharCode(i + 33))
  .filter((c) => !'"\\<>&\'`/$'.includes(c)).join('');

export function unpackDictionary(encoded: string, length: number): unknown {
  const bytes = new Uint8Array(Math.ceil(encoded.length / 5) * 4);
  for (let i = 0, cursor = 0; i < encoded.length; i += 5) {
    let value = 0;
    for (let j = 0; j < 5; j++) value = value * 85 + dictionaryAlphabet.indexOf(encoded[i + j]);
    for (let j = 3; j >= 0; j--) bytes[cursor++] = Math.floor(value / 256 ** j) % 256;
  }
  return JSON.parse(new TextDecoder('utf-16le').decode(inflateSync(bytes.subarray(0, length))));
}
