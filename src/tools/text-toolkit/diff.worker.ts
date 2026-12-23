import { compareTextAligned, getDiffUnits, type DiffGranularity, type DiffOptions } from '@/lib/diff';
import { toToolError } from '@/lib/errors';

self.onmessage = ({ data }: MessageEvent<DiffOptions & { granularity: DiffGranularity; left: string; right: string }>) => {
  try {
    const result = compareTextAligned(data.left, data.right, data);
    self.postMessage({ result, units: getDiffUnits(result, data.granularity, data.ignoreWhitespace) });
  } catch (cause) {
    self.postMessage({ error: toToolError(cause).localized });
  }
};
