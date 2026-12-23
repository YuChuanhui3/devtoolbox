import type { JsonValidation } from '@/lib/json';
import { ToolError } from '@/lib/errors';
import { executeJsonJob, LARGE_JSON, type JsonJob } from './jobs';
import JsonWorker from './json.worker?worker&inline';

type Result = ReturnType<typeof executeJsonJob>;
export type Comparison = Extract<Result, { analysis: unknown }>;

export function runJob(job: Extract<JsonJob, { kind: 'diff' }>, signal: AbortSignal): Promise<Comparison>;
export function runJob(job: Extract<JsonJob, { kind: 'validate' }>, signal: AbortSignal): Promise<JsonValidation>;
export function runJob(job: Extract<JsonJob, { kind: 'format' | 'minify' }>, signal: AbortSignal): Promise<string>;
export async function runJob(job: JsonJob, signal: AbortSignal): Promise<Result> {
  signal.throwIfAborted();
  const size = job.kind === 'diff' ? job.left.length + job.right.length : job.input.length;
  if (size < LARGE_JSON || typeof Worker === 'undefined') return executeJsonJob(job);
  let worker: Worker;
  try {
    worker = new JsonWorker();
  } catch {
    return executeJsonJob(job);
  }
  let abort: () => void;
  return new Promise<Result>((resolve, reject) => {
    abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    worker.onmessage = ({ data: { result, error } }) => {
      if (error) reject(new ToolError(error.localized, error.hint, error.location));
      else resolve(result);
    };
    worker.onerror = event => reject(new Error(event.message || 'JSON worker failed'));
    worker.onmessageerror = () => reject(new Error('Invalid JSON worker response'));
    worker.postMessage(job);
  }).finally(() => {
    signal.removeEventListener('abort', abort);
    worker.terminate();
  });
}
