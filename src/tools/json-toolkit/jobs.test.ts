import { describe, expect, it, vi } from 'vitest';
import { countTextStats } from '@/lib/text';
import { editorStats, LARGE_JSON } from './jobs';
import { runJob } from './runJob';

describe('JSON editor jobs', () => {
  it.each(['', '一\r\n二\r三\n😀', '\ud800a\udc00', 'abc\n'])('counts lines and code points for %j', text => {
    const { lines, chars } = countTextStats(text);
    expect(editorStats(text)).toEqual({ lines, chars });
  });

  it('preserves escaped input and sort options', async () => {
    const { signal } = new AbortController();
    const input = JSON.stringify('{"z":1,"a":2}');
    expect(await runJob({ kind: 'format', input, indent: 4, sortKeys: true }, signal))
      .toBe(JSON.stringify({ a: 2, z: 1 }, null, 4));
    expect(await runJob({ kind: 'minify', input }, signal)).toBe('{"z":1,"a":2}');
    expect((await runJob({ kind: 'validate', input: '{' }, signal)).valid).toBe(false);
  });

  it('keeps changes beyond the visible window in the copied report', async () => {
    const left = Array.from({ length: 300 }, (_, i) => i);
    const right = [...left];
    right[299] = 9876543;
    const result = await runJob({
      kind: 'diff', left: JSON.stringify(left), right: JSON.stringify(right), options: {},
    }, new AbortController().signal);
    expect(result.text).toContain('9876543');
  });

  it('falls back if workers are unavailable and rejects cancelled jobs', async () => {
    vi.stubGlobal('Worker', undefined);
    try {
      const controller = new AbortController();
      const job = { kind: 'minify' as const, input: ' '.repeat(LARGE_JSON) + '[ 1 ]' };
      expect(await runJob(job, controller.signal)).toBe('[1]');
      controller.abort();
      await expect(runJob(job, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
