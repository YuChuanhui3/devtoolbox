import { animated, frames } from './animation';
import { encodeBmp, encodeTiff } from './raster-formats';

export type RasterJob =
  | { target: 'image/gif'; source: ArrayBuffer | ImageData; delays?: number[] }
  | { target: 'image/bmp' | 'image/tiff'; source: ImageData; background: string }
  | { target: 'image/avif'; source: ImageData; quality: number };

export function encodeRaster(job: Exclude<RasterJob, { target: 'image/avif' }>) {
  if (job.target === 'image/bmp') return encodeBmp(job.source, job.background);
  if (job.target === 'image/tiff') return encodeTiff(job.source);
  const { source } = job;
  const items = source instanceof ArrayBuffer
    ? frames(source)
    : [{ data: source.data, w: source.width, h: source.height, delay: 100 }];
  return animated(items, job.target === 'image/gif' ? job.delays : undefined);
}

export function sendResult(bytes: Uint8Array) {
  self.postMessage({ bytes }, { transfer: [bytes.buffer] });
}
