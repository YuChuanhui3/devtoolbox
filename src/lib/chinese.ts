import { ConverterBuilder, CustomConverter } from 'opencc-js/core';
import * as preset from 'opencc-js/preset';
const build = ConverterBuilder(preset);
export type Region='tw'|'twp'|'hk'|'cn';
const cache = new Map<Region, (text: string) => string>();
export function convert(text: string, region: Region, dict = '') {
  if (!cache.has(region)) cache.set(region, build({ from: region === 'cn' ? 'tw' : 'cn', to: region }));
  const pairs: [string, string][] = [];
  for (const line of dict.split(/\r?\n/)) {
    const pos = line.indexOf('=');
    if (pos > 0 && line.slice(0, pos).trim())
      pairs.push([line.slice(0, pos).trim(), line.slice(pos + 1).trim()]);
  }
  return cache.get(region)!(pairs.length ? CustomConverter(pairs)(text) : text);
}
