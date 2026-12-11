export const stampFonts = {
  serif: '"Songti SC", SimSun, "Noto Serif CJK SC", serif',
  sans: '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
  brush: 'STKaiti, KaiTi, "Songti SC", serif',
};

export type StampFont = keyof typeof stampFonts;
export type StampShape = 'round' | 'oval' | 'square' | 'rectangle' | 'diamond';
export type StampLayout = 'arc' | 'stack' | 'grid';
export type LayerId = 'main' | 'secondary' | 'center' | 'bottom' | 'code';

export interface TextLayer {
  text: string;
  font: StampFont;
  size: number;
  bold: boolean;
  spacing: number;
  x: number;
  y: number;
}

export type Stamp = {
  shape: StampShape;
  layout: StampLayout;
  color: string;
  outer: number;
  inner: number;
  filled: boolean;
  aging: number;
} & Record<LayerId, TextLayer>;

export const layer = (text: string, size: number, overrides: Partial<TextLayer> = {}): TextLayer => ({
  text, size, font: 'serif', bold: true, spacing: 0, x: 0, y: 0, ...overrides,
});

export const glyphs = (value: string) =>
  Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value), ({ segment }) => segment);

const bounds: Record<StampShape, [number, number]> = {
  round: [98, 98],
  oval: [104, 74],
  square: [87, 87],
  rectangle: [105, 62],
  diamond: [106, 106],
};

function outline(ctx: CanvasRenderingContext2D, shape: StampShape, rx: number, ry: number) {
  ctx.beginPath();
  if (shape === 'round' || shape === 'oval') {
    ctx.ellipse(0, 0, rx, ry, 0, 0, 2 * Math.PI);
  } else if (shape === 'diamond') {
    ctx.moveTo(0, -ry);
    ctx.lineTo(rx, 0);
    ctx.lineTo(0, ry);
    ctx.lineTo(-rx, 0);
    ctx.closePath();
  } else {
    ctx.roundRect(-rx, -ry, 2 * rx, 2 * ry, shape === 'square' ? 9 : 6);
  }
}

function font(ctx: CanvasRenderingContext2D, item: TextLayer) {
  ctx.font = `${item.bold ? 700 : 400} ${item.size}px ${stampFonts[item.font]}`;
}

function line(ctx: CanvasRenderingContext2D, item: TextLayer, y: number, maxWidth: number) {
  if (!item.text.trim()) return;
  font(ctx, item);
  const chars = glyphs(item.text);
  const widths = chars.map((char) => ctx.measureText(char).width);
  const width = widths.reduce((sum, value) => sum + value, 0) + item.spacing * (chars.length - 1);
  ctx.save();
  ctx.translate(item.x, y + item.y);
  if (width > maxWidth) ctx.scale(maxWidth / width, 1);
  if (item.spacing === 0) {
    ctx.fillText(item.text, 0, 0);
  } else {
    let cursor = -width / 2;
    chars.forEach((char, index) => {
      ctx.fillText(char, cursor + widths[index] / 2, 0);
      cursor += widths[index] + item.spacing;
    });
  }
  ctx.restore();
}

function arc(
  ctx: CanvasRenderingContext2D, item: TextLayer, rx: number, ry: number, bottom = false, maxAngle = 3.6,
) {
  const chars = glyphs(item.text.trim());
  if (!chars.length) return;
  font(ctx, item);
  const widths = chars.map((char) => ctx.measureText(char).width);
  const radius = (rx + ry) / 2;
  const span = widths.reduce((sum, width) => sum + width, 0) + item.spacing * (widths.length - 1);
  const scale = Math.min(1, maxAngle * radius / Math.max(span, 1));
  const direction = bottom ? -1 : 1;
  let cursor = -span / 2;
  chars.forEach((char, index) => {
    const angle = direction * (Math.PI / -2 + (cursor + widths[index] / 2) * scale / radius);
    ctx.save();
    ctx.translate(item.x + rx * Math.cos(angle), item.y + ry * Math.sin(angle));
    ctx.rotate(Math.atan2(direction * ry * Math.cos(angle), -direction * rx * Math.sin(angle)));
    ctx.scale(scale, Math.max(0.68, scale));
    ctx.fillText(char, 0, 0);
    ctx.restore();
    cursor += widths[index] + item.spacing;
  });
}

function grid(ctx: CanvasRenderingContext2D, item: TextLayer, rx: number, ry: number) {
  const chars = glyphs(item.text);
  const columns = Math.min(chars.length, chars.length === 2 ? 1 : 2);
  const rows = Math.ceil(chars.length / Math.max(columns, 1));
  chars.forEach((char, index) => {
    const count = Math.min(columns, chars.length - Math.floor(index / columns) * columns);
    line(ctx, { ...item, text: char, x: item.x + (index % columns - (count - 1) / 2) * rx * 0.72 },
      (Math.floor(index / columns) - (rows - 1) / 2) * ry * 0.74, rx * 0.75);
  });
}

function distress(ctx: CanvasRenderingContext2D, amount: number) {
  let seed = 92357;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  for (let i = 0; i < amount * 60; i++) {
    const x = random() * 232 - 116;
    const y = random() * 232 - 116;
    const radius = 0.15 + random() ** 3 * (0.7 + amount * 0.016);
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  }
  ctx.fill();
}

export function drawStamp(ctx: CanvasRenderingContext2D, stamp: Stamp, pixels: number) {
  const { shape, color, outer, inner, filled, aging, layout, main, secondary, center, bottom, code } = stamp;
  const [rx, ry] = bounds[shape];
  ctx.save();
  ctx.clearRect(0, 0, pixels, pixels);
  ctx.scale(pixels / 240, pixels / 240);
  ctx.translate(120, 120);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  outline(ctx, shape, rx, ry);
  if (filled) ctx.fill();
  if (outer > 0) {
    ctx.lineWidth = outer;
    ctx.stroke();
  }
  if (inner > 0) {
    const inset = 6 + (outer + inner) / 2;
    outline(ctx, shape, rx - inset, ry - inset);
    ctx.lineWidth = inner;
    ctx.stroke();
  }
  if (filled) ctx.globalCompositeOperation = 'destination-out';

  const inset = 5 + outer / 2 + (inner ? 6 + inner : 0);
  if (layout === 'grid') {
    grid(ctx, main, rx, ry);
  } else if (layout === 'arc') {
    const mainInset = inset + main.size * 0.56;
    arc(ctx, main, Math.max(24, rx - mainInset), Math.max(20, ry - mainInset));
    const secondaryInset = inset + secondary.size * 0.56;
    arc(ctx, secondary, Math.max(24, rx - secondaryInset), Math.max(20, ry - secondaryInset), true, 3.2);
    line(ctx, center, -1, rx * 1.16);
    line(ctx, bottom, ry * 0.42, rx * 1.45);
    arc(ctx, code, rx * 0.71, ry * (secondary.text.trim() ? 0.62 : 0.8), true, 2);
  } else {
    const width = (rx - inset) * (shape === 'diamond' ? 1 : 1.86);
    const hasDetails = Boolean(center.text.trim() || bottom.text.trim() || secondary.text.trim() || code.text.trim());
    line(ctx, main, hasDetails ? -ry * 0.4 : 0, width);
    line(ctx, center, 0, width);
    line(ctx, bottom, ry * 0.38, width);
    line(ctx, secondary, ry * (bottom.text.trim() ? 0.58 : 0.39), width);
    line(ctx, code, ry * 0.72, width);
  }
  if (aging > 0) distress(ctx, aging);
  ctx.restore();
}
