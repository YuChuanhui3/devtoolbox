import { cellUnits, gridLayout, gridLines, paintGrid } from './grid';
import { mistake, strikePath, strokePainter } from './strokes';
import { paintTexture, type EffectGroup, type PaperTexture } from './effects';
import { fillPaper, type PaperStyle } from './paper';

export const pageSizes = {
  photo: { width: 840, height: 1188, points: [595.28, 841.89] },
  a3: { width: 1123, height: 1587, points: [841.89, 1190.55] },
  a6: { width: 397, height: 559, points: [297.64, 419.53] },
  a4: { width: 794, height: 1123, points: [595.28, 841.89] },
  a5: { width: 559, height: 794, points: [419.53, 595.28] },
  letter: { width: 816, height: 1056, points: [612, 792] },
} as const;

export const defaultSettings = {
  size: 'a4' as keyof typeof pageSizes,
  paper: 'cream' as PaperStyle,
  paperFit: 'cover' as 'cover' | 'contain' | 'stretch',
  lines: 'ruled' as 'none' | 'ruled' | 'grid' | 'dots',
  effect: 'none' as 'none' | 'scan',
  specialEffect: null as { group: EffectGroup; variant: number } | null,
  alignment: 'left' as 'left' | 'center' | 'right',
  fontSize: 24,
  ink: '#173553',
  marginLine: true,
  top: 72,
  right: 64,
  bottom: 64,
  left: 64,
  lineSpacing: 15,
  baselineOffset: 0,
  letterSpacing: 0,
  wordSpacing: 0,
  variation: true,
  autoFit: true,
  linePitch: 9,
  tracking: 0,
  gridColumns: 20,
  hideRules: false,
  textureStrength: 100,
  mode: 'photo' as 'photo' | 'print',
  dpi: '300' as '150' | '300' | '600',
  customSize: false,
  widthMm: 210,
  heightMm: 297,
  ruleColor: '#4e7294',
  ruleWidth: 0.3,
  ruleGap: 0,
  horizontalOffset: 0,
  columns: 0,
  jitter: 10,
  stroke: 0,
  inkFade: 8,
  rotation: 2,
  correction: 0,
  seed: 1,
  insetRules: false,
  bold: false,
};

export type HandwritingSettings = typeof defaultSettings;
export const blueInkPreset: HandwritingSettings = {
  ...defaultSettings, size: 'photo', paper: 'white', ink: '#000f55', bold: true,
  top: 119, left: 70, right: 60, bottom: 68, marginLine: false,
  fontSize: 23, letterSpacing: 12.5, lineSpacing: 13, baselineOffset: 0,
  variation: false, insetRules: true, ruleColor: '#a8b8c8',
  jitter: 0, stroke: 0, correction: 0, inkFade: 0, rotation: 0,
};

export function sheetSize(settings: HandwritingSettings) {
  if (!settings.customSize) return pageSizes[settings.size];
  const { widthMm, heightMm } = settings;
  return {
    width: Math.round(widthMm * 96 / 25.4), height: Math.round(heightMm * 96 / 25.4),
    points: [widthMm * 72 / 25.4, heightMm * 72 / 25.4] as const,
  };
}

export interface Diagram {
  image: HTMLCanvasElement;
}

interface Line {
  text: string;
  width: number;
}

interface Sheet {
  lines: Line[];
  diagram?: { image: HTMLCanvasElement; width: number; height: number; top: number };
}

interface PositionedText {
  text: string;
  x: number;
  y: number;
  matrix?: [number, number, number, number, number, number];
  opacity?: number;
  strike?: number;
  phase?: number;
}

export interface Manuscript {
  sheets: (Pick<Sheet, 'diagram'> & { runs: PositionedText[] })[];
  settings: HandwritingSettings;
  font: string;
  background: HTMLImageElement | null;
  texture: PaperTexture | null;
}

export const maxPages = 30;
export const maxSourceLength = 24000;

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const words = new Intl.Segmenter(undefined, { granularity: 'word' });
const closingPunctuation = /^[，。！？；：、）》】」』’”]/;
const openingPunctuation = /[（《【「『‘“]$/;

function applyFont(context: CanvasRenderingContext2D, font: string, settings: HandwritingSettings) {
  context.font = `${settings.bold ? 'bold ' : ''}${settings.fontSize}px ${font}`;
  context.textBaseline = 'alphabetic';
  if ('letterSpacing' in context) context.letterSpacing = `${settings.letterSpacing}px`;
  if ('wordSpacing' in context) context.wordSpacing = `${settings.wordSpacing}px`;
}

function manualSpacing(context: CanvasRenderingContext2D, settings: HandwritingSettings) {
  return {
    letter: Reflect.has(context, 'letterSpacing') ? 0 : settings.letterSpacing,
    word: Reflect.has(context, 'wordSpacing') ? 0 : settings.wordSpacing,
  };
}

function textWidth(context: CanvasRenderingContext2D, text: string, spacing: ReturnType<typeof manualSpacing>) {
  if (!spacing.letter && !spacing.word) return context.measureText(text).width;
  let width = 0;
  for (const { segment } of graphemes.segment(text)) {
    width += context.measureText(segment).width + spacing.letter + (segment === ' ' ? spacing.word : 0);
  }
  return width;
}

function* wrapText(text: string, maxWidth: number, measure: (text: string) => number) {
  // Keep ordinary words and CJK punctuation together when possible. Long words still wrap.
  for (const paragraph of text.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n')) {
    let line = '';
    let wrapped = false;
    const textParts = Array.from(words.segment(paragraph), ({ segment }) => segment);
    const parts: string[] = [];
    for (const part of textParts) {
      if (parts.length && (closingPunctuation.test(part) || openingPunctuation.test(parts[parts.length - 1]))) {
        parts[parts.length - 1] += part;
      } else {
        parts.push(part);
      }
    }
    for (const part of parts) {
      if (measure(line + part) <= maxWidth) {
        line += part;
        continue;
      }
      if (line) {
        if (line.trimEnd()) yield line.trimEnd();
        line = '';
        wrapped = true;
      }
      if (wrapped && !part.trim()) continue;
      if (measure(part) <= maxWidth) {
        line = part;
        continue;
      }
      for (const { segment } of graphemes.segment(part)) {
        if (line && measure(line + segment) > maxWidth) {
          yield line;
          line = '';
        }
        line += segment;
      }
    }
    yield line.trimEnd();
  }
}

export function makeManuscript(
  text: string,
  settings: HandwritingSettings,
  font: string,
  background: HTMLImageElement | null,
  diagram: Diagram | null,
  texture: PaperTexture | null,
): Manuscript | null {
  const { width, height } = sheetSize(settings);
  if (settings.size === 'photo' && !settings.customSize && settings.lines !== 'grid') {
    const pitch = settings.linePitch * 4;
    const fontSize = settings.autoFit ? pitch * 23 / 36 : settings.fontSize;
    const letterSpacing = pitch * 12.5 / 36 + settings.tracking;
    settings = { ...settings, fontSize, letterSpacing, lineSpacing: pitch - fontSize };
  }
  const grid = settings.lines === 'grid' ? gridLayout(settings, width, height) : null;
  if (grid) {
    if (grid.cell < 4 || grid.rows < 1) return null;
    const fontSize = settings.autoFit ? grid.cell * .73 : settings.fontSize;
    settings = { ...settings, fontSize, letterSpacing: 0, wordSpacing: 0, lineSpacing: grid.pitch - fontSize };
  }
  const context = getContext(document.createElement('canvas'));
  applyFont(context, font, settings);
  const spacing = manualSpacing(context, settings);
  const measure = (line: string) => textWidth(context, line, spacing);
  const innerWidth = width - settings.left - settings.right;
  const availableWidth = !grid && settings.size !== 'photo' && settings.columns ? Math.min(innerWidth, measure('中'.repeat(settings.columns))) : innerWidth;
  const availableHeight = height - settings.top - settings.bottom;
  const lineHeight = settings.fontSize + settings.lineSpacing;
  const linesPerPage = grid?.rows ?? 1 + Math.floor((availableHeight - settings.fontSize - Math.max(0, settings.baselineOffset)) / lineHeight);
  if (availableWidth < settings.fontSize || linesPerPage < 1) return null;
  const sheets: Sheet[] = [{ lines: [] }];

  if (text.trim()) {
    for (const line of grid ? gridLines(text, grid.columns) : wrapText(text, availableWidth, measure)) {
      let sheet = sheets[sheets.length - 1];
      if (sheet.lines.length === linesPerPage) {
        if (sheets.length === maxPages) return null;
        sheet = { lines: [] };
        sheets.push(sheet);
      }
      sheet.lines.push({ text: line, width: measure(line) });
    }
  }
  if (diagram) {
    const { image } = diagram;
    const scale = Math.min(1, availableWidth / image.width, availableHeight / image.height);
    const height = image.height * scale;
    let sheet = sheets[sheets.length - 1];
    let offset = sheet.lines.length * lineHeight + (sheet.lines.length ? settings.lineSpacing : 0);
    if (offset + height > availableHeight) {
      if (sheets.length === maxPages) return null;
      sheet = { lines: [] };
      sheets.push(sheet);
      offset = 0;
    }
    sheet.diagram = { image, width: image.width * scale, height, top: settings.top + offset };
  }
  return {
    sheets: sheets.map(({ lines, diagram: drawing }, index) => ({
      diagram: drawing,
      runs: lines.flatMap((line, lineIndex) => positionLine(line, lineIndex, index, settings, measure, Boolean(grid || spacing.letter || spacing.word), grid, font)),
    })),
    settings,
    font,
    background,
    texture,
  };
}

function alignedX(settings: HandwritingSettings, contentWidth: number) {
  const remainder = sheetSize(settings).width - settings.left - settings.right - contentWidth;
  if (settings.alignment === 'center') return settings.left + remainder / 2;
  if (settings.alignment === 'right') return settings.left + remainder;
  return settings.left;
}

function positionLine(
  line: Line,
  lineIndex: number,
  sheetIndex: number,
  settings: HandwritingSettings,
  measure: (text: string) => number,
  spaceByGlyph: boolean,
  grid: ReturnType<typeof gridLayout> | null,
  font: string,
): PositionedText[] {
  if (!line.text) return [];
  let x = alignedX(settings, line.width) + settings.horizontalOffset;
  const count = grid ? Array.from(graphemes.segment(line.text)).reduce((n, g) => n + cellUnits(g.segment), 0) : 0;
  const offset = settings.alignment === 'center' ? .5 : settings.alignment === 'right' ? 1 : 0;
  if (grid) x = grid.x + (grid.columns - count) * offset * grid.cell + settings.horizontalOffset;
  // Baseline metrics differ between the bundled Latin and CJK faces.
  const primary = font.split(',')[0];
  const lift = primary === 'Handwriting-apple' ? 0 : primary.startsWith('Handwriting-caveat') ? .175 : .30;
  const photoShift = settings.size === 'photo' ? settings.linePitch * 4 - settings.fontSize - 13 : 0;
  const baseline = grid ? grid.y + lineIndex * grid.pitch + grid.cell * (.74 + lift * .65) + settings.baselineOffset
    : settings.top + settings.fontSize + settings.baselineOffset + photoShift + (settings.size === 'photo' ? lift * settings.fontSize : 0)
    + lineIndex * (settings.fontSize + settings.lineSpacing);
  if (!settings.variation && !spaceByGlyph) return [{ text: line.text, x, y: baseline }];

  const positions: PositionedText[] = [];
  let state = (Math.imul(settings.seed, 0x9e3779b1) + sheetIndex * 65537 + lineIndex * 997) | 0;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    return (state >>> 0) / 4294967296;
  }
  const signed = () => random() * 2 - 1;
  const size = settings.fontSize;
  // Preserve joined scripts and kerning within words.
  const segments = spaceByGlyph || settings.correction || settings.stroke || settings.jitter ? graphemes.segment(line.text) : words.segment(line.text);
  for (const part of segments) {
    const units = !spaceByGlyph && /\p{Script=Han}/u.test(part.segment)
      ? graphemes.segment(part.segment) : [part];
    for (const { segment: text } of units) {
      const advance = measure(text);
      const left = grid ? x + (grid.cell - advance) / 2 - grid.cell * .04 : x;
      if (text.trim() && settings.variation) {
        const dx = signed() * settings.jitter * size / 400;
        const dy = signed() * settings.jitter * size / 250;
        const angle = signed() * (settings.rotation + settings.jitter * .08) * Math.PI / 180;
        const scale = 1 + signed() * settings.jitter / 750;
        const skew = signed() * settings.jitter / 900;
        const opacity = 1 - random() * settings.inkFade / 100;
        const fix = random() * 100 < settings.correction && /^[\p{Script=Han}A-Za-z0-9]$/u.test(text);
        const phase = random() * 6.28;
        const origin = left + dx;
        const y = baseline + dy;
        if (fix) {
          const wrong = mistake(text, phase);
          positions.push({ text: wrong, x: origin, y, opacity, phase, strike: size });
        }
        const k = fix ? 0.54 : 1;
        const cos = Math.cos(angle) * k;
        const sin = Math.sin(angle) * k;
        positions.push({ text, x: 0, y: 0, opacity, phase,
          matrix: [cos, sin, skew * cos - scale * sin, skew * sin + scale * cos,
            origin + (fix ? size * 0.50 : 0), y - (fix ? size * 0.68 : 0)] });
      } else if (text.trim()) positions.push({ text, x: left, y: baseline });
      x += grid ? grid.cell * cellUnits(text) : advance;
    }
  }
  return positions;
}

export function inkColor(settings: HandwritingSettings) {
  if (settings.effect !== 'scan') return settings.ink;
  const channels = [1, 3, 5].map((start) => Number.parseInt(settings.ink.slice(start, start + 2), 16));
  const intensity = Math.round(channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722);
  return `rgb(${intensity} ${intensity} ${intensity})`;
}

export function getContext(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable');
  return context;
}

export function drawImageCover(context: CanvasRenderingContext2D, image: HTMLImageElement, width: number, height: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  context.drawImage(image, (image.naturalWidth - sourceWidth) / 2, (image.naturalHeight - sourceHeight) / 2,
    sourceWidth, sourceHeight, 0, 0, width, height);
}

function drawPaper(context: CanvasRenderingContext2D, manuscript: Manuscript) {
  const { settings, background, texture } = manuscript;
  const { width, height } = sheetSize(settings);
  fillPaper(context, settings.paper, width, height);
  if (settings.paper === 'custom' && background) {
    if (settings.paperFit === 'cover') drawImageCover(context, background, width, height);
    else if (settings.paperFit === 'stretch') context.drawImage(background, 0, 0, width, height);
    else {
      const scale = Math.min(width / background.naturalWidth, height / background.naturalHeight);
      const imageWidth = background.naturalWidth * scale;
      const imageHeight = background.naturalHeight * scale;
      context.drawImage(background, (width - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight);
    }
  }

  if (texture) {
    context.save();
    context.globalAlpha = settings.textureStrength / 100;
    paintTexture(context, texture, width, height);
    context.restore();
  }

  const step = settings.fontSize + settings.lineSpacing;
  const firstRule = settings.size === 'photo' && settings.insetRules
    ? settings.top - 8.25 : settings.top + settings.fontSize + 5 - (settings.insetRules ? step : 0);
  const start = settings.insetRules ? Math.max(0, settings.left - 10) : 0;
  const end = settings.insetRules ? width - settings.right : width;
  const bottom = settings.insetRules ? height - settings.bottom + 5 : height;
  if (!settings.hideRules && settings.lines === 'grid') {
    context.strokeStyle = settings.ruleColor;
    context.lineWidth = settings.ruleWidth * (settings.size === 'photo' ? 4 : 96 / 25.4) * 1.2;
    paintGrid(context, gridLayout(settings, width, height));
  } else if (!settings.hideRules && settings.lines !== 'none') {
    context.strokeStyle = settings.ruleColor;
    context.fillStyle = settings.ruleColor + '88';
    context.lineWidth = settings.ruleWidth * (settings.size === 'photo' ? 4 : 96 / 25.4);
    context.beginPath();
    for (let y = firstRule; y < bottom; y += step) {
      if (settings.lines === 'dots') {
        for (let x = settings.left; x < end; x += step) context.fillRect(x, y, 1.4, 1.4);
      } else {
        context.moveTo(start, y);
        context.lineTo(end, y);
      }
    }
    context.stroke();
  }
  if (settings.marginLine && settings.left >= 12) {
    context.strokeStyle = '#b659665a';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(settings.left - 12, 0);
    context.lineTo(settings.left - 12, height);
    context.stroke();
  }
}

function drawEffect(context: CanvasRenderingContext2D, settings: HandwritingSettings) {
  const { width, height } = sheetSize(settings);
  context.save();
  if (settings.effect === 'scan') {
    if (settings.paper !== 'transparent') {
      context.globalCompositeOperation = 'saturation';
      context.fillStyle = '#777';
      context.fillRect(0, 0, width, height);
    }
    context.globalCompositeOperation = 'source-atop';
    context.fillStyle = '#60708010';
    context.fillRect(0, 0, width, height);
  }
  context.restore();
}

// Paper and photographic layers are independent from the live vector text.
export function paintSheetBacking(canvas: HTMLCanvasElement, manuscript: Manuscript, index: number, scale: number, dpi?: number) {
  const { sheets, settings } = manuscript;
  const { width, height } = sheetSize(settings);
  const points = sheetSize(settings).points;
  canvas.width = Math.round(dpi ? points[0] * dpi / 72 : width * scale);
  canvas.height = Math.round(dpi ? points[1] * dpi / 72 : height * scale);
  const context = getContext(canvas);
  context.scale(canvas.width / width, canvas.height / height);
  context.imageSmoothingQuality = 'high';
  drawPaper(context, manuscript);
  drawEffect(context, settings);

  const drawing = sheets[index]?.diagram;
  if (drawing) {
    if (settings.effect === 'scan') context.filter = 'grayscale(1)';
    context.drawImage(drawing.image, alignedX(settings, drawing.width), drawing.top, drawing.width, drawing.height);
    context.filter = 'none';
  }
  return context;
}

export function paintSheet(canvas: HTMLCanvasElement, manuscript: Manuscript, index: number, scale: number, dpi?: number) {
  const { settings, font, sheets } = manuscript;
  const context = paintSheetBacking(canvas, manuscript, index, scale, dpi);
  applyFont(context, font, settings);
  context.fillStyle = inkColor(settings);
  const warp = settings.variation && settings.stroke ? strokePainter(context, settings.fontSize, settings.stroke) : null;
  for (const { text, x, y, matrix, opacity, strike, phase = 0 } of sheets[index].runs) {
    context.save();
    if (matrix) context.transform(...matrix);
    context.globalAlpha = opacity ?? 1;
    if (warp) warp(text, x, y, phase);
    else context.fillText(text, x, y);
    if (strike) {
      context.strokeStyle = context.fillStyle;
      context.lineWidth = strike / 19;
      context.stroke(new Path2D(strikePath(x, y, strike, phase)));
    }
    context.restore();
  }
}

export function encodeCanvas(canvas: HTMLCanvasElement, format = 'image/png', quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error(`Could not encode ${format}`)), format, quality);
  });
}

export async function loadImage(file: File) {
  if (file.size > 20 * 1024 ** 2) throw new Error('Image exceeds 20 MB');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('Image has no dimensions');
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
