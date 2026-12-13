import { afterEach, expect, it, vi } from 'vitest';
import { detectFonts, isFontInstalled } from '../font-detect';
afterEach(() => {
  vi.restoreAllMocks();
});
it('handles disabled canvas', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  expect(detectFonts()).toEqual({});
  expect(isFontInstalled('SimSun')).toBe(false);
});
it('treats constant widths as inconclusive for fonts', () => {
  const ctx = { font: '', measureText: () => ({ width: 72 }) };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  expect(detectFonts().fonts).toBeUndefined();
  ctx.measureText = () => ({ width: ctx.font.includes('"SimSun"') ? 100 : 72 });
  expect(detectFonts().fonts).toEqual(['SimSun']);
});
