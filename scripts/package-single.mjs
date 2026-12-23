import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { unzipSync, zipSync } from 'fflate';

const name = 'DevToolbox.html';
const target = 'DevToolbox-offline.zip';
const html = readFileSync(`dist-single/${name}`);
// Match the codec itself so other embedded WASM modules do not affect this check.
const codec = createRequire(import.meta.url).resolve('@jsquash/avif/codec/enc/avif_enc.wasm');
const marker = readFileSync(codec).subarray(0, 192).toString('base64');
const first = html.indexOf(marker);
if (first < 0 || html.indexOf(marker, first + marker.length) !== -1) {
  throw new Error('离线 HTML 必须且只能内联一份 AVIF 编码器');
}
const archive = zipSync({ [name]: html }, { level: 9 });
const extracted = unzipSync(archive);
if (Object.keys(extracted).length !== 1 || !html.equals(extracted[name])) {
  throw new Error('离线 ZIP 与构建产物不一致');
}
writeFileSync(`${target}.tmp`, archive);
renameSync(`${target}.tmp`, target);
console.log(`${target} · ${(archive.length / 1024 ** 2).toFixed(2)} MiB`);
console.log('SHA-256', createHash('sha256').update(archive).digest('hex'));
