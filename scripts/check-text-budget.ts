import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { compactDictionary } from './compact-dictionaries';

// A self-contained B4 bundle: includes the dictionary decoder rather than assuming
// the existing app already paid for it. No gzip or ZIP size is used for this limit.
const result = await build({
  stdin: { contents: 'export * from "./src/lib/chinese"; export * from "./src/lib/pinyin";', resolveDir: process.cwd() },
  bundle: true, minify: true, charset: 'utf8', format: 'esm', write: false,
  plugins: [{
    name: 'compact-local-dictionaries',
    setup(builder) {
      builder.onLoad({ filter: /\/(opencc-js|pinyin-pro)\// }, async ({ path }) => {
        const code = await readFile(path, 'utf8');
        const packed = compactDictionary(code, path);
        return packed ? { contents: packed, loader: 'js' } : undefined;
      });
    },
  }],
});
const bytes = result.outputFiles[0].contents.byteLength;
// Reserve 20 KB for the two panels and Chinese test-data integration.
const uiPaths = ["src/tools/text-toolkit/ChinesePanel.tsx", "src/tools/identity-toolkit/ChinaPanel.tsx", "src/lib/china-test.ts"];
const uiSourceBytes = (await Promise.all(uiPaths.map((p) => readFile(p)))).reduce((n, b) => n + b.length, 0);
assert.ok(uiSourceBytes < 15000, "Update UI allowance after substantial panel changes");
const total = bytes + 20_000;
console.log(`B4: ${bytes} bytes of bundled libraries + 20000 bytes UI allowance = ${total} / 800000 bytes`);
if (total >= 800_000) throw Error('B4 exceeds the 800 KB uncompressed budget');

// Verify the production representation, not just the source dictionaries used by Vitest.
const packed = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
const golden = JSON.parse(await readFile('src/lib/__tests__/fixtures/opencc-golden.json', 'utf8'));
for (const row of golden) for (const region of ['tw', 'twp', 'hk']) {
  assert.equal(packed.convert(row.input, region), row[region]);
}
assert.equal(packed.convert('軟體與頭髮', 'cn'), '软体与头发');
assert.deepEqual(packed.readings('重庆重量银行行走').map((r: {value: string}) => packed.plain(r.value)), 'chong qing zhong liang yin hang xing zou'.split(' '));
assert.equal(packed.readings('单', true)[0].value, 'shàn');
console.log('Packed dictionaries: 72 upstream golden cases and pinyin checks passed.');
