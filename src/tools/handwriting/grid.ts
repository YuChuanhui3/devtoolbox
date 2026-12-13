import type { HandwritingSettings } from './render';

export function gridLayout(s: HandwritingSettings, width: number, height: number) {
  const columns = s.gridColumns;
  const x = s.left + .75;
  const y = s.top - 8.25;
  const cell = (width - s.left - s.right - 15.25) / columns;
  const gap = s.ruleGap * (s.size === 'photo' ? 4 : 96 / 25.4);
  const pitch = cell + gap;
  const rows = cell > 0 ? Math.floor((height - s.bottom - y + gap) / pitch) : 0;
  return { columns, x, y, cell, pitch, rows };
}

export function paintGrid(ctx: CanvasRenderingContext2D, grid: ReturnType<typeof gridLayout>) {
  const { columns, x, y, cell, pitch, rows } = grid;
  ctx.beginPath();
  for (let i = 0; i < rows; i++) {
    const top = y + i * pitch;
    ctx.rect(x, top, cell * columns, cell);
    for (let j = 1; j < columns; j++) {
      ctx.moveTo(x + j * cell, top);
      ctx.lineTo(x + j * cell, top + cell);
    }
  }
  ctx.stroke();
}

const splitter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function* gridLines(text: string, columns: number) {
  for (const line of text.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n')) {
    let row = '';
    let used = 0;
    for (const { segment } of splitter.segment(line)) {
      const advance = cellUnits(segment);
      if (used + advance > columns) {
        yield row;
        row = '';
        used = 0;
      }
      row += segment;
      used += advance;
    }
    yield row;
  }
}

export function cellUnits(text: string) {
  return text === ' ' ? .25 : 1;
}
