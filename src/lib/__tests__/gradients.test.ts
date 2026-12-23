import { expect, it } from 'vitest';
import presets from '@/data/gradients.json';
import colors from '@/data/chinese-colors.json';
import { gradientCss, normalizeAngle, normalizeStops } from '../gradients';
it('normalizes angles and redundant end stops without losing solid presets', () => {
  expect(normalizeAngle(-225)).toBe(135);
  expect(normalizeStops([{ color: '#fff', pos: 0 }, { color: '#000', pos: 99 }, { color: '#000', pos: 100 }])).toHaveLength(2);
  for (const p of presets) {
    expect(normalizeStops(p.gradient).length).toBeGreaterThanOrEqual(2);
    expect(gradientCss(p.deg, p.gradient)).toMatch(/^linear-gradient\([\d.]+deg,/);
  }
});
it('retains the complete flattened upstream color set without image URLs', () => {
  expect(colors).toHaveLength(161);
  expect(new Set(colors.map((c) => c.id)).size).toBe(161);
  expect(colors.every((c) => c.nameEn && /^#[\da-f]{6}$/i.test(c.hex))).toBe(true);
  expect(JSON.stringify(colors)).not.toMatch(/https?:|figure/);
});
