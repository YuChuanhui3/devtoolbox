import { deflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { parseAst } from 'rollup/parseAst';
import type { Plugin } from 'vite';
import { dictionaryAlphabet } from '../src/lib/packed-dictionary';

type Node = { type: string; start: number; end: number; [key: string]: unknown };
function valueOf(node: Node): unknown {
  if (node.type === 'Literal') return node.value;
  if (node.type === 'ArrayExpression') return (node.elements as Node[]).map(valueOf);
  if (node.type === 'ObjectExpression') return Object.fromEntries((node.properties as Node[]).map((p) => {
    if (p.type !== 'Property' || p.computed) throw Error('Unsupported dictionary property');
    const key = p.key as Node;
    return [key.type === 'Identifier' ? key.name : key.value, valueOf(p.value as Node)];
  }));
  throw Error('Unsupported dictionary value: ' + node.type);
}

export function packDictionary(value: unknown) {
  const bytes = deflateRawSync(Buffer.from(JSON.stringify(value), 'utf16le'), { level: 9 });
  let encoded = '';
  for (let i = 0; i < bytes.length; i += 4) {
    let n = 0;
    for (let j = 0; j < 4; j++) n = n * 256 + (bytes[i + j] ?? 0);
    let part = '';
    for (let j = 0; j < 5; j++) {
      part = dictionaryAlphabet[n % 85] + part;
      n = Math.floor(n / 85);
    }
    encoded += part;
  }
  return { encoded, length: bytes.length };
}

export function compactDictionary(code: string, id: string) {
  // Presets otherwise retain every locale because ConverterBuilder indexes them
  // dynamically. Preserve the official configuration chains for our four modes.
  if (id.endsWith('/opencc-js/dist/esm-lib/preset/full.js')) {
    const keep: Record<string, string[]> = {
      fromDicts: ['cn', 'tw'], toDicts: ['cn', 'tw', 'twp', 'hk'],
      configs: ['s2tw', 's2twp', 's2hk', 'tw2s'],
    };
    const edits: { start: number; end: number; text: string }[] = [];
    for (const raw of parseAst(code).body) {
      const node = raw as unknown as Node;
      if (node.type !== 'VariableDeclaration') continue;
      for (const d of node.declarations as Node[]) {
        const keys = keep[(d.id as Node).name as string];
        const init = d.init as Node;
        if (!keys || init.type !== 'ObjectExpression') continue;
        const props = (init.properties as Node[]).filter((p) => keys.includes((p.key as Node).name as string));
        edits.push({ start: init.start, end: init.end, text: '{' + props.map((p) => code.slice(p.start, p.end)).join(',') + '}' });
      }
    }
    for (const e of edits.sort((a, b) => b.start - a.start)) code = code.slice(0, e.start) + e.text + code.slice(e.end);
    return code;
  }
  const opencc = /\/opencc-js\/dist\/esm-lib\/dict\/[^/]+\.js$/.test(id);
  const pinyin = /\/pinyin-pro\/dist\/esm\/data\/(dict[1-5]|surname|special)\.mjs$/.test(id);
  if (!opencc && !pinyin) return;
  const program = parseAst(code);
  let target: Node | undefined;
  for (const raw of program.body) {
    const node = raw as unknown as Node;
    if (opencc && node.type === 'ExportDefaultDeclaration') target = node.declaration as Node;
    if (pinyin && node.type === 'VariableDeclaration') {
      target = (node.declarations as Node[]).map((d) => d.init as Node)
        .find((init) => init?.type === 'ObjectExpression');
    }
    if (target) break;
  }
  if (!target) return;
  let data = valueOf(target);
  // DICT1 iterates each value as Unicode characters; strings preserve that
  // behavior while avoiding array punctuation in the packed payload.
  if (id.endsWith('/pinyin-pro/dist/esm/data/dict1.mjs')) {
    data = Object.fromEntries(Object.entries(data as Record<string, string[]>).map(([key, chars]) => {
      if (chars.some((c) => Array.from(c).length !== 1)) throw Error('Unexpected pinyin character entry');
      return [key, chars.join('')];
    }));
  }
  const { encoded, length } = packDictionary(data);
  const decoder = fileURLToPath(new URL('../src/lib/packed-dictionary.ts', import.meta.url));
  return `import {unpackDictionary as __unpack} from ${JSON.stringify(decoder)};\n`
    + code.slice(0, target.start) + `__unpack(${JSON.stringify(encoded)},${length})` + code.slice(target.end);
}

export function compactDictionaries(): Plugin {
  return {
    name: 'compact-local-dictionaries',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      const result = compactDictionary(code, id);
      return result ? { code: result, map: null } : undefined;
    },
  };
}
