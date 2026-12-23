export interface Raster { width: number; height: number; data: Uint8ClampedArray }
function validate({ width, height, data }: Raster) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1
    || width * height > 50_000_000 || data.length !== width * height * 4) throw Error('Invalid image dimensions');
}
/** Windows BITMAPINFOHEADER, uncompressed bottom-up 24-bit BGR with 4-byte row alignment. */
export function encodeBmp(image: Raster, background = '#ffffff') {
  validate(image);
  if (!/^#[\da-f]{6}$/i.test(background)) throw Error('Invalid background color');
  const { width, height, data } = image;
  const stride = Math.ceil(width * 3 / 4) * 4, size = 54 + stride * height;
  const bytes = new Uint8Array(size), view = new DataView(bytes.buffer);
  bytes.set([0x42, 0x4d]); view.setUint32(2, size, true); view.setUint32(10, 54, true);
  view.setUint32(14, 40, true); view.setInt32(18, width, true); view.setInt32(22, height, true);
  view.setUint16(26, 1, true); view.setUint16(28, 24, true); view.setUint32(34, stride * height, true);
  const bg = [1, 3, 5].map((i) => parseInt(background.slice(i, i + 2), 16));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const from = 4 * (y * width + x), to = 54 + (height - y - 1) * stride + x * 3, alpha = data[from + 3] / 255;
    for (let c = 0; c < 3; c++) bytes[to + c] = Math.round(data[from + 2 - c] * alpha + bg[2 - c] * (1 - alpha));
  }
  return bytes;
}
/** Baseline little-endian TIFF, one uncompressed RGBA strip, unassociated alpha. */
export function encodeTiff(image: Raster) {
  validate(image);
  const { width, height, data } = image;
  const count = 12, bitsOffset = 8 + 2 + count * 12 + 4, pixelsOffset = bitsOffset + 8;
  const bytes = new Uint8Array(pixelsOffset + data.length), view = new DataView(bytes.buffer);
  bytes.set([0x49, 0x49, 42, 0]); view.setUint32(4, 8, true); view.setUint16(8, count, true);
  const tags = [
    [256, 4, 1, width], [257, 4, 1, height], [258, 3, 4, bitsOffset],
    [259, 3, 1, 1], [262, 3, 1, 2], [273, 4, 1, pixelsOffset],
    [274, 3, 1, 1], [277, 3, 1, 4], [278, 4, 1, height],
    [279, 4, 1, data.length], [284, 3, 1, 1], [338, 3, 1, 2],
  ];
  tags.forEach(([tag, type, n, value], i) => {
    const at = 10 + i * 12;
    view.setUint16(at, tag, true); view.setUint16(at + 2, type, true); view.setUint32(at + 4, n, true);
    if (type === 3 && n === 1) view.setUint16(at + 8, value, true);
    else view.setUint32(at + 8, value, true);
  });
  for (let i = 0; i < 4; i++) view.setUint16(bitsOffset + i * 2, 8, true);
  bytes.set(data, pixelsOffset);
  return bytes;
}
