export interface IcoEntry {
  size: number;
  png: Uint8Array;
}
export function encodeIco(entries: IcoEntry[]) {
  if (!entries.length || entries.length > 65535) throw RangeError('ICO count');
  let cursor = 6 + 16 * entries.length;
  const bytes = new Uint8Array(cursor + entries.reduce((s, e) => s + e.png.length, 0)),
    v = new DataView(bytes.buffer);
  v.setUint16(2, 1, true);
  v.setUint16(4, entries.length, true);
  entries.forEach(({ size, png }, i) => {
    if (!Number.isInteger(size) || size < 1 || size > 256) throw RangeError('ICO size');
    const o = 6 + i * 16;
    bytes[o] = bytes[o + 1] = size % 256;
    v.setUint16(o + 4, 1, true);
    v.setUint16(o + 6, 32, true);
    v.setUint32(o + 8, png.length, true);
    v.setUint32(o + 12, cursor, true);
    bytes.set(png, cursor);
    cursor += png.length;
  });
  return bytes;
}
export function decodeIco(bytes: Uint8Array): IcoEntry[] {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length),
    n = v.getUint16(4, true);
  if (v.getUint32(0, true) !== 65536 || !n || 6 + n * 16 > bytes.length) throw Error('Invalid ICO');
  return Array.from({ length: n }, (_, i) => {
    const o = 6 + 16 * i,
      start = v.getUint32(o + 12, true),
      len = v.getUint32(o + 8, true);
    if (
      start < 6 + n * 16 ||
      start + len > bytes.length ||
      bytes[o] !== bytes[o + 1] ||
      len < 2 ||
      bytes[start] !== 137 ||
      bytes[start + 1] !== 80
    )
      throw Error('ICO: 仅支持正方形 PNG / square PNG entries only');
    return { size: bytes[o] || 256, png: bytes.subarray(start, start + len) };
  });
}
export function surface(w: number, h = w) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}
export async function png(canvas: HTMLCanvasElement) {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error('PNG')))),
  );
  return new Uint8Array(await blob.arrayBuffer());
}
export async function iconEntry(
  source: HTMLCanvasElement | HTMLImageElement | ImageBitmap,
  size: number,
  padding = 0,
) {
  const ctx = surface(size),
    s = (size * (1 - 2 * padding)) / Math.max(source.width, source.height),
    w = source.width * s,
    h = source.height * s;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, (size - w) / 2, (size - h) / 2, w, h);
  return { size, png: await png(ctx.canvas) };
}
