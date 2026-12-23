import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const html = readFileSync('dist/index.html', 'utf8');
const entries = new Set();
for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
  if (!/^<script\b|rel=["'](?:stylesheet|modulepreload)["']/i.test(tag)) continue;
  const file = tag.match(/(?:src|href)=["'](?:[^"']*\/)?(assets\/[^"']+\.(?:js|css))["']/)?.[1];
  if (file) entries.add(file);
}
if (![...entries].some(file => file.endsWith('.js'))) throw Error('未找到入口 JS');
let total = 0;
for (const file of entries) {
  const size = gzipSync(readFileSync(`dist/${file}`)).length;
  console.log(file, size, 'bytes gzip');
  total += size;
}
console.log('入口合计', (total / 1024).toFixed(1), 'KiB gzip');
if (total > 180 * 1024) throw Error('入口资源超过 180 KiB gzip');

const assets = readdirSync('dist/assets');
const wasm = assets.filter(file => /^avif_enc-.*\.wasm$/.test(file));
if (wasm.length !== 1) throw Error('在线版应包含一个独立 AVIF 编码器');
for (const file of assets.filter(file => /^avif-.*\.js$/.test(file))) {
  if (statSync(`dist/assets/${file}`).size > 128 * 1024) {
    throw Error(`${file} 超过 128 KiB，请检查 WASM 是否被重复内联`);
  }
}
