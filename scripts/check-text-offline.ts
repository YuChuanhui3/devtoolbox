import { statSync } from 'node:fs';
const current = statSync('dist-single/DevToolbox.html').size;
const baseline = statSync('dist-single-baseline/DevToolbox.html').size;
const delta = current - baseline;
console.log(`B4 offline HTML delta: ${current} - ${baseline} = ${delta} bytes (limit 800000)`);
if (delta <= 0 || delta >= 800_000) throw Error('B4 offline HTML growth exceeds its budget, or baseline measurement is invalid');
