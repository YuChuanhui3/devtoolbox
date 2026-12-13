import { parseGIF, decompressFrame, type ParsedFrame } from 'gifuct-js';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { surface, png } from './ico';
import { zipSync } from 'fflate';
export function composite(
  screen: Uint8ClampedArray,
  width: number,
  { dims, patch, disposalType }: Pick<ParsedFrame, 'dims' | 'patch' | 'disposalType'>,
  bg: number[] = [0, 0, 0, 0],
) {
  const before = disposalType === 3 ? screen.slice() : null;
  for (let y = 0; y < dims.height; y++)
    for (let x = 0; x < dims.width; x++) {
      const i = (y * dims.width + x) * 4;
      if (patch[i + 3]) screen.set(patch.subarray(i, i + 4), 4 * ((y + dims.top) * width + x + dims.left));
    }
  const frame = screen.slice();
  if (before) screen.set(before);
  if (disposalType === 2)
    for (let y = 0; y < dims.height; y++)
      for (let x = 0; x < dims.width; x++) screen.set(bg, 4 * ((y + dims.top) * width + x + dims.left));
  return frame;
}
export function frames(buffer: ArrayBuffer) {
  const gif = parseGIF(buffer),
    { width: w, height: h } = gif.lsd;
  const images = gif.frames.filter((f) => 'image' in f);
  if (!w || !h || !images.length || w * h * images.length > 32000000 || images.length > 1000)
    throw Error('GIF 超出限制 / GIF exceeds 32 MP or 1000 frames');
  const screen = new Uint8ClampedArray(w * h * 4);
  const bg = gif.gct?.[gif.lsd.backgroundColorIndex];
  if (bg && !images[0].gce?.extras.transparentColorGiven)
    for (let i = 0; i < screen.length; i += 4) screen.set([...bg, 255], i);
  return images.map((f) => {
    const d = f.image.descriptor;
    if (!d.width || !d.height || d.left + d.width > w || d.top + d.height > h) throw Error('GIF bounds');
    const patch = decompressFrame(f, gif.gct, true);
    return {
      data: composite(screen, w, patch, bg && patch.transparentIndex === undefined ? [...bg, 255] : undefined),
      delay: (f.gce?.delay ?? 10) * 10,
      w,
      h,
    };
  });
}
export function animated(items: ReturnType<typeof frames>, delays: number[] = []) {
  const encoder = GIFEncoder();
  items.forEach(({ data, delay, w, h }, i) => {
    const rgba = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    const palette = quantize(rgba, 255),
      index = applyPalette(rgba, palette),
      transparentIndex = palette.length;
    palette.push([0, 0, 0]);
    for (let j = 0; j < index.length; j++) if (data[4 * j + 3] < 128) index[j] = transparentIndex;
    encoder.writeFrame(index, w, h, {
      palette,
      delay: delays[i] ?? delay,
      transparent: true,
      transparentIndex,
      dispose: 2,
      repeat: 0,
    });
  });
  encoder.finish();
  return encoder.bytes();
}
export async function extract(file: File) {
  const zip: Record<string, Uint8Array> = {};
  for (const [i, f] of frames(await file.arrayBuffer()).entries()) {
    const ctx = surface(f.w, f.h);
    ctx.putImageData(new ImageData(f.data, f.w), 0, 0);
    zip[String(i + 1).padStart(4, '0') + '.png'] = await png(ctx.canvas);
  }
  return new Blob([new Uint8Array(zipSync(zip, { level: 0 }))], { type: 'application/zip' });
}
