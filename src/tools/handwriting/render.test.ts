import { afterEach, expect, test, vi } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { readDocument } from './document';
import { defaultSettings, makeManuscript, sheetSize } from './render';

afterEach(() => { vi.restoreAllMocks(); });

test('imports only DOCX body runs, preserving tabs, breaks and paragraphs', () => {
  const file = zipSync({
    'word/document.xml': strToU8('<w:document xmlns:w="urn:word"><w:p><w:r><w:t>春</w:t><w:tab/><w:t>日</w:t><w:br/></w:r></w:p><w:p><w:t>Test</w:t></w:p></w:document>'),
    'word/header.xml': strToU8('ignore'),
  });
  expect(readDocument(file)).toBe('春\t日\n\nTest');
  expect(() => readDocument(zipSync({}))).toThrow();
});

test('custom dimensions preserve physical PDF size', () => {
  const size = sheetSize({ ...defaultSettings, customSize: true, widthMm: 254, heightMm: 127 });
  expect(size.points[0]).toBeCloseTo(720);
  expect(size.points[1]).toBeCloseTo(360);
});

test('reuses seeded positions across preview and print, without changing the source', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    measureText: (text: string) => ({ width: text.length * 24 }),
  } as unknown as CanvasRenderingContext2D);
  const layout = (seed: number, correction = 100) => makeManuscript('今天我在', {
    ...defaultSettings, seed, correction, columns: 2,
  }, 'serif', null, null, null)!.sheets[0].runs;
  const runs = layout(10);
  expect(runs).toEqual(layout(10));
  expect(runs).not.toEqual(layout(11));
  expect(runs.filter(run => run.strike)).toHaveLength(4);
  expect(runs.filter(run => !run.strike).map(run => run.text).join('')).toBe('今天我在');
  expect(layout(10, 0)).toHaveLength(4);
  expect(runs[4].y).toBeGreaterThan(runs[0].y + 30);
});

test('blue ink photo preset keeps the reference frame and line pitch', async () => {
  const { blueInkPreset } = await import('./render');
  expect(sheetSize(blueInkPreset)).toMatchObject({ width: 840, height: 1188 });
  expect(blueInkPreset.fontSize + blueInkPreset.lineSpacing).toBe(36);
});

test('grid counts graphemes, short spaces and explicit blank lines', async () => {
  const { gridLines } = await import('./grid');
  expect([...gridLines('甲乙👨‍👩‍👦丙\n\nA    B', 3)]).toEqual(['甲乙👨‍👩‍👦', '丙', '', 'A    B']);
});

test('hidden rules retain cell coordinates and vertical gaps change only the row pitch', async () => {
  const { blueInkPreset } = await import('./render');
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    measureText: (text: string) => ({ width: text.length * 24 }),
  } as unknown as CanvasRenderingContext2D);
  const layout = (ruleGap: number, hideRules = false) => makeManuscript('甲乙\n丙', {
    ...blueInkPreset, lines: 'grid', ruleGap, hideRules,
  }, 'serif', null, null, null)!.sheets[0].runs;
  const plain = layout(0);
  expect(plain[1].x - plain[0].x).toBeCloseTo(34.7375);
  expect(layout(3)).toEqual(layout(3, true));
  expect(layout(3)[2].y - plain[2].y).toBeCloseTo(12);
});

test('turning on stroke distortion leaves glyph origins unchanged', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    measureText: (text: string) => ({ width: text.length * 24 }),
  } as unknown as CanvasRenderingContext2D);
  const layout = (stroke: number) => makeManuscript('今天天气好', {
    ...defaultSettings, stroke, jitter: 23, correction: 45,
  }, 'serif', null, null, null)!.sheets[0].runs;
  expect(layout(80)).toEqual(layout(0));
});
