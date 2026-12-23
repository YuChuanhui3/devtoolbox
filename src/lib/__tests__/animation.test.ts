import { expect, it } from 'vitest';
import { animated, composite, frames } from '../animation';

it.each([2, 3])('handles partial transparent patches with disposal %i', (disposalType) => {
  const red = [255, 0, 0, 255], blue = [0, 0, 255, 255], clear = [0, 0, 0, 0];
  const screen = new Uint8ClampedArray([...red, ...red, ...red, ...red]);
  const shown = composite(screen, 2, {
    dims: { left: 1, top: 0, width: 1, height: 2 },
    patch: new Uint8ClampedArray([...blue, ...clear]), disposalType,
  });
  expect(Array.from(shown)).toEqual([...red, ...blue, ...red, ...red]);
  expect(Array.from(screen)).toEqual(disposalType === 2 ? [...red, ...clear, ...red, ...clear] : [...red, ...red, ...red, ...red]);
});
it('preserves animation pixels, transparency, frame count and total timing', () => {
  const original = [
    { w: 2, h: 1, delay: 20, data: new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 0, 0]) },
    { w: 2, h: 1, delay: 70, data: new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 255, 255]) },
    { w: 2, h: 1, delay: 110, data: new Uint8ClampedArray([0, 255, 0, 255, 0, 255, 0, 255]) },
  ];
  const decoded = frames(new Uint8Array(animated(original)).buffer);
  expect(decoded).toHaveLength(original.length);
  expect(decoded.reduce((t, f) => t + f.delay, 0)).toBe(200);
  for (const [i, f] of decoded.entries()) {
    expect(f.delay).toBe(original[i].delay);
    for (let p = 0; p < f.data.length; p += 4) {
      expect(f.data[p + 3]).toBe(original[i].data[p + 3]);
      if (f.data[p + 3]) expect(f.data.slice(p, p + 3)).toEqual(original[i].data.slice(p, p + 3));
    }
  }
});
