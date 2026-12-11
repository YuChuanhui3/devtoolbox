import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { LivePaper } from './LivePaper';
import { defaultSettings, paintSheetBacking } from './render';

vi.mock('./render', async (importOriginal) => ({
  ...await importOriginal<typeof import('./render')>(),
  paintSheetBacking: vi.fn(),
}));

test('uses vector glyphs for preview text and a separate canvas for paper', () => {
  const manuscript = {
    settings: defaultSettings,
    font: 'Handwriting-brush, cursive',
    sheets: [{ runs: [{ text: '手写', x: 64, y: 96 }] }],
    background: null,
    texture: null,
  };
  render(<LivePaper manuscript={manuscript} index={0} label="Handwritten page" />);

  const preview = screen.getByRole('img', { name: 'Handwritten page' });
  expect(preview.querySelector('svg')).toHaveAttribute('viewBox', '0 0 794 1123');
  expect(preview.querySelector('svg text')).toHaveTextContent('手写');
  expect(preview.querySelector('svg text')).toHaveAttribute('x', '64');
  const backing = preview.querySelector('canvas');
  expect(backing).toHaveAttribute('aria-hidden', 'true');
  expect(paintSheetBacking).toHaveBeenCalledWith(backing, manuscript, 0, 1.5);
});
