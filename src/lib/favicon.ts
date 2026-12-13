import { strToU8, zipSync } from 'fflate';
import { iconEntry, encodeIco } from './ico';
export function faviconFiles() {
  const icons = [192, 512].map((s) => ({
    src: 'android-chrome-' + s + 'x' + s + '.png',
    sizes: s + 'x' + s,
    type: 'image/png',
  }));
  return {
    'site.webmanifest': strToU8(JSON.stringify({ name: 'Site', icons }, null, 2)),
    'snippet.html': strToU8(`<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`),
  };
}
export async function faviconZip(canvas: HTMLCanvasElement) {
  const entries = await Promise.all([16, 32, 48, 180, 192, 512].map((n) => iconEntry(canvas, n)));
  const files: Record<string, Uint8Array> = {
    ...faviconFiles(),
    'favicon.ico': encodeIco(entries.slice(0, 3)),
  };
  for (const { size, png } of entries)
    if (size !== 48)
      files[
        size === 180
          ? 'apple-touch-icon.png'
          : (size < 180 ? 'favicon-' : 'android-chrome-') + size + 'x' + size + '.png'
      ] = png;
  return new Blob([new Uint8Array(zipSync(files))], { type: 'application/zip' });
}
