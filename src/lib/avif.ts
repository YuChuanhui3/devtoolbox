import factory from '@jsquash/avif/codec/enc/avif_enc.js';
import { defaultOptions } from '@jsquash/avif/meta.js';

async function init() {
  // Vite rewrites the codec's own new URL() for both production builds.
  // Only the dev server prebundles dependencies away from their WASM files.
  if (import.meta.env.DEV) {
    const { default: url } = await import('@jsquash/avif/codec/enc/avif_enc.wasm?url');
    return factory({ locateFile: () => url });
  }
  return factory({});
}

let ready: ReturnType<typeof init> | undefined;
export async function avif(image: ImageData, quality: number) {
  ready ??= init().catch((error) => {
    ready = undefined;
    throw error;
  });
  const bytes = (await ready).encode(image.data, image.width, image.height, { ...defaultOptions, quality });
  if (!bytes) throw Error('AVIF');
  return new Uint8Array(bytes);
}
