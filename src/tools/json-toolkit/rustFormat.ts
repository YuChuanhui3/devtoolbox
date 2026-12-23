import { format, init } from '@scalar/rust-fmt';
import url from '@scalar/rust-fmt/wasm?url';

async function loadRust() {
  const response = await fetch(url);
  if (!response.ok) throw new Error('rustfmt HTTP ' + response.status);
  const bytes = new Uint8Array(await response.arrayBuffer());
  // Vite and some CDNs serve .br with Content-Encoding, so fetch may already
  // have decoded it. Check the WebAssembly magic before requesting Brotli.
  const decoded = bytes[0] === 0 && bytes[1] === 97 && bytes[2] === 115 && bytes[3] === 109;
  const options = { bytes, encoding: decoded ? 'none' : 'brotli' };
  // TypeScript resolves the Node signature while Vite selects the browser entry.
  await (init as (config: typeof options) => Promise<void>)(options);
}

let ready: Promise<void> | undefined;
export async function formatRust(source: string) {
  ready ??= loadRust().catch(error => {
    ready = undefined;
    throw error;
  });
  await ready;
  return format(source);
}
