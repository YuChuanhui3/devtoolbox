import { paintTexture, type EffectGroup, type PaperTexture } from './effects';
import { fillPaper, type PaperStyle } from './paper';

export const pageSizes = {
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
};

export type HandwritingSettings = typeof defaultSettings;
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
  context.font = `${settings.fontSize}px ${font}`;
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
  const context = getContext(document.createElement('canvas'));
  applyFont(context, font, settings);
  const spacing = manualSpacing(context, settings);
  const measure = (line: string) => textWidth(context, line, spacing);
  const { width, height } = pageSizes[settings.size];
  const availableWidth = width - settings.left - settings.right;
  const availableHeight = height - settings.top - settings.bottom;
  const lineHeight = settings.fontSize + settings.lineSpacing;
  const linesPerPage = 1 + Math.floor((availableHeight - settings.fontSize - Math.max(0, settings.baselineOffset)) / lineHeight);
  const sheets: Sheet[] = [{ lines: [] }];

  if (text.trim()) {
    for (const line of wrapText(text, availableWidth, measure)) {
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
      runs: lines.flatMap((line, lineIndex) => positionLine(line, lineIndex, index, settings, measure, Boolean(spacing.letter || spacing.word))),
    })),
    settings,
    font,
    background,
    texture,
  };
}

function alignedX(settings: HandwritingSettings, contentWidth: number) {
  const remainder = pageSizes[settings.size].width - settings.left - settings.right - contentWidth;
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
): PositionedText[] {
  if (!line.text) return [];
  let x = alignedX(settings, line.width);
  const baseline = settings.top + settings.fontSize + settings.baselineOffset
    + lineIndex * (settings.fontSize + settings.lineSpacing);
  if (!settings.variation && !spaceByGlyph) return [{ text: line.text, x, y: baseline }];

  const positions: PositionedText[] = [];
  const segments = spaceByGlyph ? graphemes.segment(line.text) : words.segment(line.text);
  for (const { segment, index } of segments) {
    const drift = settings.variation ? Math.sin(sheetIndex * 17 + lineIndex * 5 + index * 11) * settings.fontSize * 0.04 : 0;
    if (segment.trim()) positions.push({ text: segment, x, y: baseline + drift });
    x += measure(segment);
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
  const { width, height } = pageSizes[settings.size];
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

  if (texture) paintTexture(context, texture, width, height);

  const step = settings.fontSize + settings.lineSpacing;
  const firstRule = settings.top + settings.fontSize + 5;
  if (settings.lines !== 'none') {
    context.strokeStyle = '#4e729450';
    context.fillStyle = '#4e729478';
    context.lineWidth = 0.8;
    context.beginPath();
    for (let y = firstRule; y < height; y += step) {
      if (settings.lines === 'dots') {
        for (let x = settings.left; x < width; x += step) context.fillRect(x, y, 1.4, 1.4);
      } else {
        context.moveTo(0, y);
        context.lineTo(width, y);
      }
    }
    if (settings.lines === 'grid') {
      for (let x = settings.left % step; x < width; x += step) {
        context.moveTo(x, 0);
        context.lineTo(x, height);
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
  const { width, height } = pageSizes[settings.size];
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
export function paintSheetBacking(canvas: HTMLCanvasElement, manuscript: Manuscript, index: number, scale: number) {
  const { sheets, settings } = manuscript;
  const { width, height } = pageSizes[settings.size];
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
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

export function paintSheet(canvas: HTMLCanvasElement, manuscript: Manuscript, index: number, scale: number) {
  const { settings, font, sheets } = manuscript;
  const context = paintSheetBacking(canvas, manuscript, index, scale);
  applyFont(context, font, settings);
  context.fillStyle = inkColor(settings);
  for (const { text, x, y } of sheets[index].runs) context.fillText(text, x, y);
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
