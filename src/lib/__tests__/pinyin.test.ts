import { expect, it } from 'vitest';
import { plain, readings } from '../pinyin';
it('preserves mixed Latin, spaces and supplementary Unicode alignment', () => {
  const text = 'Hi 重庆 😀银行!';
  const rows = readings(text);
  expect(rows.map((r) => r.char).join('')).toBe(text);
  expect(rows.map((r) => plain(r.value))).toEqual(['H','i',' ','chong','qing',' ','😀','yin','hang','!']);
  expect(rows[8].options).toContain('xíng');
});
it.each([['单','shàn'],['仇','qiú'],['解','xiè'],['曾','zēng'],['查','zhā']])('prioritizes surname %s', (name, value) => {
  expect(readings(name + '明', true)[0].value).toBe(value);
});
