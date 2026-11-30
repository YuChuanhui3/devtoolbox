import { describe, expect, test } from 'vitest';
import { compareText, compareTextAligned, compareTextInline, isEmptyDiff, getDiffUnits, syncDiffUnit } from './diff';

describe('diff utilities', () => {
  test('detects added and removed lines', () => {
    const result = compareText('a\nb\n', 'a\nc\n', {
      ignoreWhitespace: false,
      compareAsJson: false,
    });
    expect(result.stats.added).toBe(1);
    expect(result.stats.removed).toBe(1);
    expect(result.stats.unchanged).toBe(1);
    expect(isEmptyDiff(result)).toBe(false);
  });

  test('ignores trailing whitespace differences when requested', () => {
    const result = compareText('a  \n', 'a\n', {
      ignoreWhitespace: true,
      compareAsJson: false,
    });
    expect(isEmptyDiff(result)).toBe(true);
  });

  test('compares formatted JSON values', () => {
    const result = compareText('{"b":2,"a":1}', '{\n  "b": 2,\n  "a": 1\n}', {
      ignoreWhitespace: false,
      compareAsJson: true,
    });
    expect(isEmptyDiff(result)).toBe(true);
  });

  test('rejects invalid JSON in JSON compare mode', () => {
    expect(() =>
      compareText('{', '{}', { ignoreWhitespace: false, compareAsJson: true }),
    ).toThrow(/JSON 对比失败/);
  });

  test('returns empty diff for identical input', () => {
    const result = compareText('same\n', 'same\n', {
      ignoreWhitespace: false,
      compareAsJson: false,
    });
    expect(isEmptyDiff(result)).toBe(true);
    expect(result.parts).toHaveLength(1);
  });
});

describe('compareTextInline', () => {
  test('word granularity marks changed words', () => {
    const result = compareTextInline('the quick fox', 'the slow fox', 'word');
    expect(result.stats.added).toBe(1);
    expect(result.stats.removed).toBe(1);
    expect(result.parts.map((p) => p.value).join('')).toBeTruthy();
    expect(result.parts.some((p) => p.added && p.value.includes('slow'))).toBe(true);
  });

  test('char granularity suits Chinese text', () => {
    const result = compareTextInline('今天天气很好', '今天天气不错', 'char');
    expect(result.stats.added).toBe(2);
    expect(result.stats.removed).toBe(2);
    expect(result.stats.unchanged).toBe(4);
  });

  test('identical input yields empty diff', () => {
    const result = compareTextInline('same text', 'same text', 'word');
    expect(result.stats.added).toBe(0);
    expect(result.stats.removed).toBe(0);
  });

  test('both empty returns no parts', () => {
    expect(compareTextInline('', '', 'char').parts).toHaveLength(0);
  });
});

describe('compareTextAligned', () => {
  const options = { ignoreWhitespace: false, compareAsJson: false };

  test('aligns matching lines across inserts and groups consecutive changes', () => {
    const result = compareTextAligned('header\nold\nanchor\ntail\n', 'header\nnew\nextra\nanchor\n', options);
    expect(result.rows.map((row) => [row.left?.number, row.right?.number, row.block])).toEqual([
      [1, 1, undefined],
      [2, 2, 0],
      [undefined, 3, 0],
      [3, 4, undefined],
      [4, undefined, 1],
    ]);
    expect(result.blocks.map(({ row }) => row)).toEqual([1, 4]);
    expect(result.stats).toEqual({ added: 2, removed: 2, unchanged: 2 });
    expect(result.exportText).toBe(' header\n-old\n+new\n+extra\n anchor\n-tail\n');
  });

  test('preserves both original values when ignoring trailing whitespace only', () => {
    const result = compareTextAligned('same  \n indented', 'same\nindented', { ...options, ignoreWhitespace: true });
    expect([result.rows[0].left?.text, result.rows[0].right?.text]).toEqual(['same  ', 'same']);
    expect(result.blocks.map(({ row }) => row)).toEqual([1]);
  });

  test('counts blank lines and distinguishes a missing final newline', () => {
    const result = compareTextAligned('line', 'line\r\n\n', options);
    expect(result.stats).toEqual({ added: 2, removed: 1, unchanged: 0 });
    expect(result.rows[0].left?.ending).toBe('');
    expect(result.rows[0].right?.ending).toBe('\r\n');
    expect(result.rows[1].right?.text).toBe('');
    expect(result.exportText).toContain('+line\r\n+\n');
    expect(result.exportText).toContain('No newline at end of file');
  });

  test('syncs a selected replacement in either direction and preserves other differences', () => {
    const left = 'left\r\nanchor  \r\nleft tail';
    const right = 'right\r\nanchor\r\nright tail';
    const units = getDiffUnits(compareTextAligned(left, right, { ...options, ignoreWhitespace: true }), 'line');
    expect(syncDiffUnit(left, right, units[0], 'right')).toBe('left\r\nanchor\r\nright tail');
    expect(syncDiffUnit(left, right, units[1], 'left')).toBe('left\r\nanchor  \r\nright tail');
  });

  test.each([
    ['start insertion', 'anchor', 'insert\nanchor'],
    ['middle insertion', 'first\nlast', 'first\ninsert\nlast'],
    ['empty destination', '', 'insert'],
    ['trailing newline', 'last', 'last\n'],
  ])('syncs a %s as insertion or deletion without corrupting adjacent lines', (_name, left, right) => {
    const units = getDiffUnits(compareTextAligned(left, right, options), 'line');
    expect(units).toHaveLength(1);
    expect(syncDiffUnit(left, right, units[0], 'left')).toBe(right);
    expect(syncDiffUnit(left, right, units[0], 'right')).toBe(left);
  });

  test('syncs only one line, word, or character according to the selected mode', () => {
    const left = 'red fox and cat\nLEFT';
    const right = 'blue fox and dog\nRIGHT';
    const comparison = compareTextAligned(left, right, options);
    const lines = getDiffUnits(comparison, 'line');
    const words = getDiffUnits(comparison, 'word');
    const chars = getDiffUnits(comparison, 'char');
    expect(syncDiffUnit(left, right, lines[0], 'right')).toBe('red fox and cat\nRIGHT');
    expect(syncDiffUnit(left, right, words[0], 'right')).toBe('red fox and dog\nRIGHT');
    expect(syncDiffUnit(left, right, words[1], 'left')).toBe('red fox and dog\nLEFT');
    expect(syncDiffUnit(left, right, chars[0], 'right')).toBe('rlue fox and dog\nRIGHT');
  });

  test('keeps a grapheme together and retains separators for word insertions', () => {
    const left = 'red 👩‍💻 fox';
    const right = 'red 👩‍🔬 fox';
    const chars = getDiffUnits(compareTextAligned(left, right, options), 'char');
    expect(chars).toHaveLength(1);
    expect(syncDiffUnit(left, right, chars[0], 'right')).toBe(left);
    const words = getDiffUnits(compareTextAligned('red fox', 'red quick fox', options), 'word');
    expect(words).toHaveLength(1);
    expect(syncDiffUnit('red fox', 'red quick fox', words[0], 'left')).toBe('red quick fox');
  });

  test('keeps extra lines separate when syncing against a final line without a newline', () => {
    const left = 'first';
    const right = 'first\r\nsecond';
    const lines = getDiffUnits(compareTextAligned(left, right, options), 'line');
    expect(syncDiffUnit(left, right, lines[1], 'left')).toBe(right);
    expect(syncDiffUnit(left, right, lines[0], 'right')).toBe(right);
  });

  test('preserves aligned diff behavior for JSON formatting and empty inputs', () => {
    expect(compareTextAligned('', 'added', options).rows[0].left).toBeUndefined();
    const json = compareTextAligned('{"a": 1}', '{\n"a": 1\n}', { ...options, compareAsJson: true });
    expect(json.blocks).toEqual([]);
    expect(json.stats.unchanged).toBe(3);
  });
});
