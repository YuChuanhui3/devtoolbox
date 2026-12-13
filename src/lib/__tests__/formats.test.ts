import { it, expect } from 'vitest';
import { encodeIco, decodeIco } from '../ico';
import { animated, frames, composite } from '../animation';
it('packs PNG entries with 256 sentinel', () => {
  const entries = [16, 256].map((size) => ({ size, png: new Uint8Array([137, 80, 78, 71]) }));
  const bytes = encodeIco(entries);
  expect(bytes.slice(22, 24)).toEqual(new Uint8Array(2));
  expect(decodeIco(bytes)).toEqual(entries);
  expect(() => encodeIco([{ ...entries[0], size: 257 }])).toThrow();
});
it.each([2, 3])('disposes patch %i', (disposalType) => {
  const a = new Uint8ClampedArray([1, 2, 3, 255]);
  expect(
    composite(a, 1, {
      dims: { width: 1, height: 1, left: 0, top: 0 },
      patch: new Uint8ClampedArray([9, 0, 0, 255]),
      disposalType,
    })[0],
  ).toBe(9);
  expect(a[0]).toBe(disposalType === 2 ? 0 : 1);
});
it('round trips GIF delays including zero', () => {
  const ds = [0, 20, 70];
  expect(
    frames(
      animated(ds.map((delay) => ({ w: 1, h: 1, delay, data: new Uint8ClampedArray([255, 0, 0, 255]) })))
        .buffer,
    ).map((f) => f.delay),
  ).toEqual(ds);
});
