import { useEffect, useMemo, useState } from 'react';
import { compareTextAligned, type DiffGranularity, type DiffUnit } from '@/lib/diff';
import { ToolError, toToolError } from '@/lib/errors';
import DiffWorker from './diff.worker?worker&inline';

type Outcome = {
  result?: ReturnType<typeof compareTextAligned>;
  error?: ToolError;
  units?: DiffUnit[];
};

export function useComparison(left: string, right: string, ignoreWhitespace: boolean, compareAsJson: boolean, granularity: DiffGranularity) {
  const job = useMemo(() => ({ left, right, ignoreWhitespace, compareAsJson, granularity }),
    [left, right, ignoreWhitespace, compareAsJson, granularity]);
  const background = useMemo(() => left.length + right.length >= 32768 ||
    (left + right).split(/\r\n?|\n/, 1001).length > 1000, [left, right]);
  const [finished, setFinished] = useState<Outcome & { job: typeof job }>();
  const immediate = useMemo<Outcome>(() => {
    if (background || (!job.left && !job.right)) return {};
    try {
      return { result: compareTextAligned(job.left, job.right, job) };
    } catch (cause) {
      return { error: toToolError(cause) };
    }
  }, [job, background]);

  useEffect(() => {
    if (!background) {
      setFinished(undefined);
      return;
    }
    let worker: Worker;
    try {
      worker = new DiffWorker();
    } catch (cause) {
      setFinished({ job, error: toToolError(cause) });
      return;
    }
    const timer = window.setTimeout(() => finish({ error: new ToolError({
      zh: '对比超过 15 秒，请分段对比。', en: 'Comparison exceeded 15 seconds. Try smaller sections.',
    }) }), 15000);
    function dispose() {
      clearTimeout(timer);
      worker.terminate();
    }
    function finish(outcome: Outcome) {
      dispose();
      setFinished({ job, ...outcome });
    }
    worker.onmessage = ({ data }) => finish(data.error
      ? { error: new ToolError(data.error) } : { result: data.result, units: data.units });
    worker.onerror = worker.onmessageerror = () => finish({ error: new ToolError({
      zh: '后台对比失败，请分段重试。', en: 'Background comparison failed. Try smaller sections.',
    }) });
    worker.postMessage(job);
    return dispose;
  }, [job, background]);

  const pending = background && finished?.job !== job;
  return { ...(background ? (pending ? {} : finished) : immediate), pending };
}
