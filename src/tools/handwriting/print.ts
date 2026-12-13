// Replace Canvas's default 96 dpi metadata without rewriting compressed pixels.
export async function withPrintDensity(png: Blob, dpi: number) {
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([112, 72, 89, 115], 4); // pHYs
  view.setUint32(8, Math.round(dpi / 0.0254));
  view.setUint32(12, Math.round(dpi / 0.0254));
  chunk[16] = 1;
  let crc = -1;
  for (const byte of chunk.subarray(4, 17)) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  view.setUint32(17, ~crc);
  let offset = 33; // signature and IHDR
  while (offset + 12 <= png.size) {
    const header = new DataView(await png.slice(offset, offset + 8).arrayBuffer());
    const next = offset + 12 + header.getUint32(0);
    const kind = header.getUint32(4);
    if (kind === 0x70485973 || kind === 0x49444154) {
      return new Blob([png.slice(0, offset), chunk, png.slice(kind === 0x70485973 ? next : offset)], { type: 'image/png' });
    }
    offset = next;
  }
  throw Error('Invalid PNG');
}
