// @vitest-environment node
import { expect, it } from 'vitest';
import { packDictionary, compactDictionary } from '../../../scripts/compact-dictionaries';
import { dictionaryAlphabet, unpackDictionary } from '../packed-dictionary';

it('round trips Unicode, supplementary characters, quotes and empty dictionaries', () => {
  expect(new Set(dictionaryAlphabet).size).toBe(85);
  for (const value of ['', {}, ['重庆', '𠮷😀', 'line\n"\\'], { 台: '臺', polyphonic: ['dān', 'shàn'] }]) {
    const packed = packDictionary(value);
    expect(unpackDictionary(packed.encoded, packed.length)).toEqual(value);
  }
});
it('only rewrites known static dictionary modules, never executable code', () => {
  expect(compactDictionary('export default "中文";', '/other/file.js')).toBeUndefined();
  expect(compactDictionary('export default "中文";', '/opencc-js/dist/esm-lib/dict/test.js')).toContain('__unpack(');
});
