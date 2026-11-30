import { diffArrays, diffChars, diffLines, diffWordsWithSpace } from 'diff';
import { ToolError, toToolError } from './errors';
import { parseJson } from './json';

export interface DiffPart {
  value: string;
  added: boolean;
  removed: boolean;
  lines: string[];
}

export interface DiffResult {
  parts: DiffPart[];
  stats: {
    added: number;
    removed: number;
    unchanged: number;
  };
}

export interface DiffOptions {
  ignoreWhitespace: boolean;
  compareAsJson: boolean;
}

function countPartLines(value: string): number {
  if (!value) return 0;
  const normalized = value.endsWith('\n') ? value.slice(0, -1) : value;
  if (!normalized) return 0;
  return normalized.split('\n').length;
}

function prepareTextPair(left: string, right: string, compareAsJson: boolean): [string, string] {
  if (!compareAsJson) return [left, right];
  try {
    return [JSON.stringify(parseJson(left), null, 2), JSON.stringify(parseJson(right), null, 2)];
  } catch (error) {
    const inner = toToolError(error);
    throw new ToolError(
      {
        zh: 'JSON 对比失败：两侧内容都必须是合法 JSON',
        en: 'JSON comparison failed: both sides must be valid JSON',
      },
      inner.hint ?? inner.localized,
      inner.location,
    );
  }
}

export function compareText(left: string, right: string, options: DiffOptions): DiffResult {
  const [first, second] = prepareTextPair(left, right, options.compareAsJson);
  const changes = diffLines(first, second, {
    ignoreWhitespace: options.ignoreWhitespace,
    newlineIsToken: false,
  });

  const stats = { added: 0, removed: 0, unchanged: 0 };
  const parts: DiffPart[] = changes
    .map((change) => {
      const added = change.added === true;
      const removed = change.removed === true;
      const lines = countPartLines(change.value);
      if (added) stats.added += lines;
      else if (removed) stats.removed += lines;
      else stats.unchanged += lines;

      return {
        value: change.value,
        added,
        removed,
        lines: change.value.split('\n').slice(0, change.value.endsWith('\n') ? -1 : undefined),
      };
    })
    .filter((part) => part.lines.length > 0);

  return { parts, stats };
}

export function isEmptyDiff(result: DiffResult): boolean {
  return result.stats.added === 0 && result.stats.removed === 0;
}

export type InlineGranularity = 'word' | 'char';

export interface InlineDiffPart {
  value: string;
  added: boolean;
  removed: boolean;
}

export interface InlineDiffResult {
  parts: InlineDiffPart[];
  stats: { added: number; removed: number; unchanged: number };
}

/** 词 / 字符粒度对比，返回可直接内联渲染的片段序列。 */
export function compareTextInline(
  left: string,
  right: string,
  granularity: InlineGranularity,
): InlineDiffResult {
  if (!left && !right) {
    return { parts: [], stats: { added: 0, removed: 0, unchanged: 0 } };
  }
  const changes =
    granularity === 'word' ? diffWordsWithSpace(left, right) : diffChars(left, right);

  const stats = { added: 0, removed: 0, unchanged: 0 };
  const parts: InlineDiffPart[] = changes.map((change) => {
    const added = change.added === true;
    const removed = change.removed === true;
    const tokens = granularity === 'char' ? change.value.length : change.value.split(/\s+/).filter(Boolean).length;
    if (added) stats.added += tokens;
    else if (removed) stats.removed += tokens;
    else stats.unchanged += tokens;
    return { value: change.value, added, removed };
  });

  return { parts, stats };
}

export interface DiffLine {
  number: number;
  offset: number;
  text: string;
  ending: '' | '\n' | '\r\n';
}

export interface AlignedDiffRow {
  left?: DiffLine;
  right?: DiffLine;
  block?: number;
}

export type DiffSide = 'left' | 'right';

interface AlignedDiffBlock {
  row: number;
  leftEnd: number;
  rightEnd: number;
}

type TextRange = [start: number, end: number];

interface AlignedDiffResult {
  rows: AlignedDiffRow[];
  blocks: AlignedDiffBlock[];
  stats: DiffResult['stats'];
  exportText: string;
}

function splitDiffLines(text: string): DiffLine[] {
  const lines = text.split('\n');
  if (lines.at(-1) === '') lines.pop();
  let offset = 0;
  const endsWithNewline = text.endsWith('\n');
  return lines.map((value, index) => {
    const hasNewline = index < lines.length - 1 || endsWithNewline;
    const ending = !hasNewline ? '' : value.endsWith('\r') ? '\r\n' : '\n';
    const line = { number: index + 1, offset, text: ending === '\r\n' ? value.slice(0, -1) : value, ending } satisfies DiffLine;
    offset += value.length + Number(hasNewline);
    return line;
  });
}

export function compareTextAligned(left: string, right: string, options: DiffOptions): AlignedDiffResult {
  const [first, second] = prepareTextPair(left, right, options.compareAsJson);
  const before = splitDiffLines(first);
  const after = splitDiffLines(second);
  const normalize = (line: DiffLine) => options.ignoreWhitespace ? line.text.trimEnd() : line.text;
  // Align by content but retain the source text and line numbers on each side.
  const changes = diffArrays(before, after, {
    comparator: (a, b) => a.ending === b.ending && normalize(a) === normalize(b),
  });

  const rows: AlignedDiffRow[] = [];
  const blocks: AlignedDiffBlock[] = [];
  const exportLines: string[] = [];
  const stats = { added: 0, removed: 0, unchanged: 0 };
  let leftOffset = 0;
  let rightOffset = 0;
  let removed: DiffLine[] = [];
  let added: DiffLine[] = [];

  const writeLines = (prefix: string, lines: DiffLine[]) => {
    for (const line of lines) {
      exportLines.push(prefix + line.text + (line.ending || '\n'));
      if (prefix !== ' ' && !line.ending) exportLines.push('\\ No newline at end of file\n');
    }
  };

  const flushBlock = () => {
    const count = Math.max(removed.length, added.length);
    if (!count) return;
    const block = blocks.length;
    blocks.push({
      row: rows.length,
      leftEnd: before[leftOffset]?.offset ?? first.length,
      rightEnd: after[rightOffset]?.offset ?? second.length,
    });
    for (let index = 0; index < count; index++) {
      rows.push({ left: removed[index], right: added[index], block });
    }
    writeLines('-', removed);
    writeLines('+', added);
    stats.removed += removed.length;
    stats.added += added.length;
    removed = [];
    added = [];
  };

  for (const change of changes) {
    const count = change.value.length;
    if (change.removed) {
      removed = before.slice(leftOffset, leftOffset + count);
      leftOffset += count;
    } else if (change.added) {
      added = after.slice(rightOffset, rightOffset + count);
      rightOffset += count;
    } else {
      flushBlock();
      for (let index = 0; index < count; index++) {
        rows.push({ left: before[leftOffset + index], right: after[rightOffset + index] });
      }
      writeLines(' ', before.slice(leftOffset, leftOffset + count));
      leftOffset += count;
      rightOffset += count;
      stats.unchanged += count;
    }
  }
  flushBlock();

  return { rows, blocks, stats, exportText: exportLines.join('') };
}

export type DiffGranularity = 'line' | InlineGranularity;

export interface DiffUnit {
  row: number;
  left: TextRange;
  right: TextRange;
  kind: DiffGranularity | 'ending';
}

function tokenizeInline(text: string, granularity: InlineGranularity): string[] {
  const segmenter = granularity === 'word' ? wordSegmenter : characterSegmenter;
  if (segmenter) return Array.from(segmenter.segment(text), ({ segment }) => segment);
  return granularity === 'char' ? Array.from(text) : text.match(/\s+|[\p{L}\p{N}\p{M}_]+|[^\s]/gu) ?? [];
}

const wordSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'word' })
  : undefined;
const characterSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : undefined;

function includeWordSeparators(tokens: string[]): string[] {
  const words: string[] = [];
  let leading = '';
  for (const token of tokens) {
    if (/^\s+$/.test(token)) {
      if (words.length) words[words.length - 1] += token;
      else leading += token;
    } else {
      words.push(leading + token);
      leading = '';
    }
  }
  if (leading) words.push(leading);
  return words;
}

function inlineUnits(
  row: number, left: DiffLine, right: DiffLine, granularity: InlineGranularity, ignoreWhitespace: boolean,
): DiffUnit[] {
  const leftText = ignoreWhitespace ? left.text.trimEnd() : left.text;
  const rightText = ignoreWhitespace ? right.text.trimEnd() : right.text;
  const changes = diffArrays(tokenizeInline(leftText, granularity), tokenizeInline(rightText, granularity));
  const units: DiffUnit[] = [];
  let leftOffset = left.offset;
  let rightOffset = right.offset;
  let removed: string[] = [];
  let added: string[] = [];

  function flush() {
    const before = granularity === 'word' ? includeWordSeparators(removed) : removed;
    const after = granularity === 'word' ? includeWordSeparators(added) : added;
    for (let index = 0; index < Math.max(before.length, after.length); index++) {
      const leftEnd = leftOffset + (before[index]?.length ?? 0);
      const rightEnd = rightOffset + (after[index]?.length ?? 0);
      units.push({ row, kind: granularity, left: [leftOffset, leftEnd], right: [rightOffset, rightEnd] });
      leftOffset = leftEnd;
      rightOffset = rightEnd;
    }
    removed = [];
    added = [];
  }

  for (const change of changes) {
    if (change.removed) removed = change.value;
    else if (change.added) added = change.value;
    else {
      flush();
      const length = change.value.join('').length;
      leftOffset += length;
      rightOffset += length;
    }
  }
  flush();
  if (left.ending !== right.ending) {
    const leftEnd = left.offset + left.text.length;
    const rightEnd = right.offset + right.text.length;
    units.push({
      row,
      kind: 'ending',
      left: [leftEnd, leftEnd + left.ending.length],
      right: [rightEnd, rightEnd + right.ending.length],
    });
  }
  return units;
}

function lineRange(line: DiffLine | undefined, insertionOffset: number): TextRange {
  if (!line) return [insertionOffset, insertionOffset];
  return [line.offset, line.offset + line.text.length + line.ending.length];
}

export function getDiffUnits(result: AlignedDiffResult, granularity: DiffGranularity, ignoreWhitespace = false): DiffUnit[] {
  return result.rows.flatMap(({ left, right, block }, row): DiffUnit[] => {
    if (block === undefined) return [];
    if (granularity !== 'line' && left && right) return inlineUnits(row, left, right, granularity, ignoreWhitespace);

    // An unmatched row includes its line break so inserts cannot join adjacent lines.
    const bounds = result.blocks[block];
    return [{ row, kind: 'line', left: lineRange(left, bounds.leftEnd), right: lineRange(right, bounds.rightEnd) }];
  });
}

export function syncDiffUnit(left: string, right: string, unit: DiffUnit, target: DiffSide): string {
  const [start, end] = unit[target];
  const source = target === 'left' ? right : left;
  const destination = target === 'left' ? left : right;
  const [sourceStart, sourceEnd] = unit[target === 'left' ? 'right' : 'left'];
  let replacement = source.slice(sourceStart, sourceEnd);

  if (unit.kind === 'ending' && !replacement && end < destination.length) {
    return destination;
  }
  if (unit.kind === 'line' && replacement) {
    if (start === end && start > 0 && destination[start - 1] !== '\n') {
      replacement = (source.slice(Math.max(0, sourceStart - 2), sourceStart).endsWith('\r\n') ? '\r\n' : '\n') + replacement;
    }
    if (end < destination.length && !replacement.endsWith('\n')) {
      replacement += destination.slice(Math.max(start, end - 2), end).endsWith('\r\n') ? '\r\n' : '\n';
    }
  }
  return destination.slice(0, start) + replacement + destination.slice(end);
}
