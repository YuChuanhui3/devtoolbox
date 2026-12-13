import factory from '@jsquash/avif/codec/enc/avif_enc.js';
import { defaultOptions } from '@jsquash/avif/meta.js';
import binary from '@jsquash/avif/codec/enc/avif_enc.wasm?url&inline';
const init = () => factory({ wasmBinary: Uint8Array.from(atob(binary.split(',')[1]), (c) => c.charCodeAt(0)) });
let ready: ReturnType<typeof init> | undefined;
export async function avif(image: ImageData, quality: number) {
  ready ??= init();
  const bytes = (await ready).encode(image.data, image.width, image.height, { ...defaultOptions, quality });
  if (!bytes) throw Error('AVIF');
  return new Uint8Array(bytes);
}
