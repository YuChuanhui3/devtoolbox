import { formatJson, minifyJson, validateJson } from '@/lib/json';
import { compareJson, formatJsonDiff, type JsonDiffOptions } from '@/lib/jsonDiff';

export const LARGE_JSON = 64 * 1024;

export type JsonJob =
  | { kind: 'format'; input: string; indent: number; sortKeys: boolean }
  | { kind: 'validate'; input: string }
  | { kind: 'minify'; input: string }
  | { kind: 'diff'; left: string; right: string; options: JsonDiffOptions };

export function executeJsonJob(job: JsonJob) {
  if (job.kind === 'validate') return validateJson(job.input);
  if (job.kind === 'format') return formatJson(job.input, job.indent, job.sortKeys);
  if (job.kind === 'minify') return minifyJson(job.input);
  const analysis = compareJson(job.left, job.right, job.options);
  return { analysis, text: analysis.ok ? formatJsonDiff(analysis.root, analysis.stats) : '' };
}

// The editor only displays line and Unicode code point counts.
export function editorStats(text: string) {
  let lines = text ? 1 : 0;
  let chars = text.length;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 10 || (code === 13 && text.charCodeAt(i + 1) !== 10)) lines++;
    if (code >= 0xd800 && code <= 0xdbff) {
      const low = text.charCodeAt(i + 1);
      if (low >= 0xdc00 && low <= 0xdfff) chars--;
    }
  }
  return { lines, chars };
}
