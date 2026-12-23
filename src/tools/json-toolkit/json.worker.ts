import { toToolError } from '@/lib/errors';
import { executeJsonJob, type JsonJob } from './jobs';

self.onmessage = ({ data }: MessageEvent<JsonJob>) => {
  try {
    self.postMessage({ result: executeJsonJob(data) });
  } catch (error) {
    const { localized, hint, location } = toToolError(error);
    self.postMessage({ error: { localized, hint, location } });
  }
};
