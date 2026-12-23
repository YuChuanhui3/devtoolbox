import { expect, it } from 'vitest';
import { convert } from '../chinese';
import golden from './fixtures/opencc-golden.json';

// Official OpenCC-JS golden corpus, 24 nonempty lines in each supported direction.
it.each(['tw', 'twp', 'hk'] as const)('matches upstream golden text: %s', (region) => {
  for (const row of golden) expect(convert(row.input, region)).toBe(row[region]);
});
it('respects a custom dictionary before built-in conversion', () => {
  expect(convert('自定义软件', 'twp', '自定义=Widget')).toBe('Widget軟體');
});
