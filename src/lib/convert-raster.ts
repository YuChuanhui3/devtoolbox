import { surface } from './ico';
import { encodeRaster, type RasterJob } from './raster-job';
import RasterWorker from './raster.worker?worker&inline';

interface Options {
  target: RasterJob['target'];
  quality: number;
  background: string;
  delays?: number[];
}

function readPixels(bitmap: ImageBitmap | HTMLImageElement) {
  const { width, height } = bitmap;
  const ctx = surface(width, height);
  try {
    ctx.drawImage(bitmap, 0, 0);
    return ctx.getImageData(0, 0, width, height);
  } finally {
    ctx.canvas.width = 0;
  }
}

async function encode(job: RasterJob, signal: AbortSignal) {
  signal.throwIfAborted();
  // The AVIF worker needs an external WASM URL. file:// uses the embedded codec.
  const WorkerClass = job.target === 'image/avif'
    ? import.meta.env.BASE_URL === './' ? null : (await import('./avif.worker?worker')).default
    : RasterWorker;
  signal.throwIfAborted();
  let worker: Worker | undefined;
  if (WorkerClass && typeof Worker !== 'undefined') {
    try {
      worker = new WorkerClass();
    } catch {
      // Browser policy may prohibit worker construction.
    }
  }
  if (!worker) {
    if (job.target !== 'image/avif') return new Uint8Array(encodeRaster(job));
    const { avif } = await import('./avif');
    signal.throwIfAborted();
    return avif(job.source, job.quality);
  }
  return runWorker(worker, job, signal);
}

export function runWorker(worker: Worker, job: RasterJob, signal: AbortSignal) {
  let abort: () => void;
  return new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
    abort = () => reject(signal.reason);
    signal.throwIfAborted();
    signal.addEventListener('abort', abort, { once: true });
    worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.bytes);
    worker.onerror = event => reject(new Error(event.message || 'Image worker failed'));
    worker.onmessageerror = () => reject(new Error('Invalid image worker response'));
    const buffer = job.source instanceof ArrayBuffer ? job.source : job.source.data.buffer;
    worker.postMessage(job, [buffer]);
  }).finally(() => {
    signal.removeEventListener('abort', abort);
    worker.terminate();
  });
}

export async function convertRaster(
  file: File, bitmap: ImageBitmap | HTMLImageElement, options: Options, signal: AbortSignal,
) {
  const { target, delays, background, quality } = options;
  const { width, height } = bitmap;
  let job: RasterJob;
  if (target === 'image/gif') {
    const gif = file.type === 'image/gif' || /\.gif$/i.test(file.name);
    job = { target, source: gif ? await file.arrayBuffer() : readPixels(bitmap), delays };
  } else {
    const source = readPixels(bitmap);
    job = target === 'image/avif' ? { target, source, quality } : { target, source, background };
  }
  const bytes = await encode(job, signal);
  return { width, height, mime: target, blob: new Blob([bytes], { type: target }) };
}
