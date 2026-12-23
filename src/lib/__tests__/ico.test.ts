import { expect, it } from 'vitest';
import { encodeIco, decodeIco } from '../ico';
it('rejects a truncated directory and non-PNG entries', () => {
  for (const bytes of [new Uint8Array(), new Uint8Array(5), new Uint8Array([0, 0, 1, 0, 1, 0])]) {
    expect(() => decodeIco(bytes)).toThrow();
  }
  const bytes = encodeIco([{ size: 32, png: new Uint8Array([66, 77]) }]);
  expect(() => decodeIco(bytes)).toThrow(/PNG/);
});
it('uses independently readable offsets and a zero sentinel at 256px', () => {
  const entries = [16, 32, 48, 64, 128, 256].map((size) => ({ size, png: new Uint8Array([137, 80, 78, 71, size % 256]) }));
  const bytes = encodeIco(entries), view = new DataView(bytes.buffer);
  expect(view.getUint16(4, true)).toBe(6);
  let end = 102;
  for (const [i, entry] of entries.entries()) {
    const p = 6 + 16 * i;
    expect(view.getUint8(p)).toBe(entry.size % 256);
    expect(view.getUint8(p + 1)).toBe(entry.size % 256);
    expect(view.getUint32(p + 12, true)).toBe(end);
    end += view.getUint32(p + 8, true);
  }
  expect(end).toBe(bytes.length);
});
