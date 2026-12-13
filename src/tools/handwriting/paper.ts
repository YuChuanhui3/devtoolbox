import { paperSurface } from './paperSurface';
import type { L10n } from '@/i18n/locale';

type Ornament = 'frame' | 'ribbon' | 'heart' | 'sprig' | 'star';
interface PaperPreset {
  label: L10n;
  color?: string;
  edge?: string;
  grain?: string;
  ornament?: Ornament;
  accent?: string;
}

function paper(zh: string, en: string, color?: string, edge?: string, grain?: string, ornament?: Ornament, accent?: string): PaperPreset {
  return { label: { zh, en }, color, edge, grain, ornament, accent };
}

export const paperPresets = {
  transparent: paper('透明底', 'Transparent'),
  white: paper('无纹理 · No Paper', 'No Paper', '#ffffff'),
  white1: paper('白纸 1 · 清透', 'White 1', '#fafbfc'),
  white2: paper('白纸 2 · 柔灰', 'White 2', '#eeeeee'),
  white3: paper('白纸 3 · 细纹', 'White 3', '#f1f1f1'),
  cream: paper('白纸 · 米白', 'White · Ivory', '#fff9e9'),
  blue: paper('白纸 · 冷白', 'White · Cool', '#f6faff', '#e4eef8'),
  cotton: paper('白纸 · 棉纸', 'White · Cotton', '#fdfbf7', '#eee9e2', '#7d684619'),
  parchment: paper('白纸 · 旧页', 'White · Aged', '#fff8e8', '#e4cda6', '#61461e25'),
  kraft: paper('牛皮纸 · 浅色', 'Kraft · Light', '#f4e2ba', '#daba88', '#7353262d'),
  darkKraft: paper('牛皮纸 · 深色', 'Kraft · Dark', '#e4c495', '#b78c56', '#65401d3e'),
  ribbon: paper('礼物 · 丝带', 'Gift · Ribbon', '#fff7e9', '#fae6cc', undefined, 'ribbon', '#a65d49'),
  gold: paper('礼物 · 金框', 'Gift · Gold frame', '#fffef8', '#f1e6c6', undefined, 'frame', '#a98c4e'),
  rose: paper('情书 · 玫瑰', 'Love · Rose', '#fff1f2', '#f9d9dc', undefined, 'heart', '#bd677f'),
  blush: paper('情书 · 桃粉', 'Love · Blush', '#fff6ed', '#fad9cb', undefined, 'ribbon', '#cf806e'),
  lavender: paper('情书 · 薰衣草', 'Love · Lavender', '#f9f5ff', '#e6daf5', undefined, 'sprig', '#9276ac'),
  sage: paper('情书 · 鼠尾草', 'Love · Sage', '#f7faf0', '#e3eacf', undefined, 'sprig', '#7d9166'),
  moon: paper('情书 · 月夜', 'Love · Moonlight', '#edf4ff', '#dce7fa', undefined, 'star', '#718bac'),
  lace: paper('情书 · 花边', 'Love · Lace', '#fff6f9', '#f6d9e5', undefined, 'frame', '#ba82a0'),
  cherry: paper('情书 · 樱桃', 'Love · Cherry', '#fff8f6', '#f6d6d6', undefined, 'heart', '#b35065'),
  holly: paper('节日 · 冬青', 'Festive · Holly', '#fffbeb', '#e6ebd0', undefined, 'sprig', '#507247'),
  snow: paper('节日 · 冬雪', 'Festive · Snow', '#f3f8ff', '#dceaf7', undefined, 'star', '#628ab0'),
  custom: paper('自定义背景', 'Custom background', '#ffffff'),
} satisfies Record<string, PaperPreset>;

export type PaperStyle = keyof typeof paperPresets;

export function fillPaper(context: CanvasRenderingContext2D, style: PaperStyle, width: number, height: number) {
  if (style === 'white1' || style === 'white2' || style === 'white3') {
    context.drawImage(paperSurface(Number(style.slice(-1))), 0, 0, width, height);
    return;
  }
  const preset: PaperPreset = paperPresets[style];
  if (!preset.color) return;
  context.fillStyle = preset.color;
  if (preset.edge) {
    const shade = context.createRadialGradient(width * .48, height * .44, width * .2, width * .48, height * .44, height * .73);
    shade.addColorStop(0, preset.color);
    shade.addColorStop(1, preset.edge);
    context.fillStyle = shade;
  }
  context.fillRect(0, 0, width, height);
  if (preset.grain) {
    context.strokeStyle = preset.grain;
    context.lineWidth = .65;
    context.beginPath();
    for (let i = 0; i < 1800; i += 1) {
      const x = (i * 137.21 % width);
      const y = (i * 273.71 % height);
      context.moveTo(x, y);
      context.lineTo(x + 1 + i % 4, y + (i % 5 - 2) * .45);
    }
    context.stroke();
  }
  if (!preset.ornament || !preset.accent) return;
  context.save();
  context.strokeStyle = preset.accent;
  context.fillStyle = preset.accent;
  context.lineWidth = 1.1;
  context.globalAlpha = .65;
  if (preset.ornament === 'frame') {
    context.strokeRect(16, 16, width - 32, height - 32);
    context.strokeRect(22, 22, width - 44, height - 44);
  } else {
    context.translate(width - 36, height - 38);
    drawOrnament(context, preset.ornament);
    context.translate(68 - width, 76 - height);
    context.rotate(Math.PI);
    drawOrnament(context, preset.ornament);
  }
  context.restore();
}

function drawOrnament(context: CanvasRenderingContext2D, ornament: Ornament) {
  context.beginPath();
  if (ornament === 'heart') {
    context.moveTo(0, 13);
    context.bezierCurveTo(-32, -4, -9, -22, 0, -7);
    context.bezierCurveTo(9, -22, 32, -4, 0, 13);
  } else if (ornament === 'sprig') {
    context.moveTo(-16, 16);
    context.quadraticCurveTo(-5, -1, 16, -16);
    for (let i = 0; i < 4; i += 1) {
      const x = i * 6 - 11;
      const y = 10 - i * 6;
      context.moveTo(x, y);
      context.quadraticCurveTo(x - 10, y - 4, x - 7, y - 12);
      context.quadraticCurveTo(x + 1, y - 8, x, y);
      context.quadraticCurveTo(x + 11, y + 3, x + 13, y - 6);
      context.quadraticCurveTo(x + 6, y - 8, x, y);
    }
  } else if (ornament === 'star') {
    for (let axis = 0; axis < 6; axis += 1) {
      const angle = axis * Math.PI / 3;
      const x = Math.cos(angle), y = Math.sin(angle);
      context.moveTo(0, 0);
      context.lineTo(x * 16, y * 16);
      context.moveTo(x * 8 - y * 4, y * 8 + x * 4);
      context.lineTo(x * 12, y * 12);
      context.lineTo(x * 8 + y * 4, y * 8 - x * 4);
    }
  } else {
    context.moveTo(-2, 1);
    context.bezierCurveTo(-35, -21, -32, 8, -2, 1);
    context.bezierCurveTo(32, 8, 35, -21, 2, 1);
    context.quadraticCurveTo(8, 7, 10, 16);
    context.moveTo(-2, 1);
    context.quadraticCurveTo(-8, 7, -10, 16);
  }
  context.stroke();
}
