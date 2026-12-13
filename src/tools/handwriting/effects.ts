import { paperSurface } from './paperSurface';
import horizontal from './textures/horizontal.webp?url';
import vertical from './textures/vertical.webp?url';
import crossed from './textures/crossed.webp?url';
import diagonal from './textures/diagonal.webp?url';
import crumpled from './textures/crumpled.webp?url';
import parallel from './textures/parallel.webp?url';
import ring from './textures/ring.webp?url';
import edges from './textures/edges.webp?url';
import speckle from './textures/speckle.webp?url';
import windowShadow from './lighting/window.webp?url';
import leavesShadow from './lighting/leaves.webp?url';
import curtainShadow from './lighting/curtain.webp?url';
import revealShadow from './lighting/reveal.webp?url';
import type { L10n } from '@/i18n/locale';

export const effectGroups = {
  light: { zh: '光影', en: 'Lighting' },
  fold: { zh: '褶皱', en: 'Folds' },
  other: { zh: '其他', en: 'Other' },
} satisfies Record<string, L10n>;
export type EffectGroup = keyof typeof effectGroups;

const projections: { url: string; label: L10n }[] = [
  { url: windowShadow, label: { zh: '窗格', en: 'Window panes' } },
  { url: leavesShadow, label: { zh: '树叶', en: 'Leaves' } },
  { url: curtainShadow, label: { zh: '纱帘', en: 'Sheer curtain' } },
  { url: revealShadow, label: { zh: '窗沿斜影', en: 'Diagonal window edge' } },
];

const orientations = [
  { x: 1, y: 1, label: { zh: '', en: '' } },
  { x: -1, y: 1, label: { zh: '（左右翻转）', en: ' (mirrored)' } },
  { x: -1, y: -1, label: { zh: '（反向）', en: ' (reversed)' } },
] as const;

function variants(images: { url: string; label: L10n }[]) {
  return images.flatMap(({ url, label }) => orientations.map(({ x, y, label: suffix }) => ({
    url, x, y,
    label: { zh: label.zh + suffix.zh, en: label.en + suffix.en },
  })));
}

export const textureOptions = {
  light: variants(projections),
  fold: variants([
    { url: horizontal, label: { zh: '横向折痕', en: 'Horizontal crease' } },
    { url: vertical, label: { zh: '纵向折痕', en: 'Vertical crease' } },
    { url: crossed, label: { zh: '交叉折痕', en: 'Crossed folds' } },
    { url: diagonal, label: { zh: '斜向折痕', en: 'Diagonal fold' } },
    { url: crumpled, label: { zh: '揉皱', en: 'Crumpled paper' } },
    { url: parallel, label: { zh: '平行折痕', en: 'Parallel creases' } },
  ]),
  other: variants([
    { url: ring, label: { zh: '水渍', en: 'Water ring' } },
    { url: edges, label: { zh: '旧纸暗角', en: 'Aged corners' } },
    { url: speckle, label: { zh: '斑点', en: 'Speckled paper' } },
  ]),
};

type TextureOption = (typeof textureOptions)[EffectGroup][number];
export interface PaperTexture {
  option: TextureOption;
  image: HTMLImageElement;
}

const images = new Map<string, Promise<HTMLImageElement>>();

export async function loadTexture(option: TextureOption): Promise<PaperTexture> {
  let pending = images.get(option.url);
  if (!pending) {
    const image = new Image();
    image.src = option.url;
    pending = image.decode().then(() => image).catch((error: unknown) => {
      images.delete(option.url);
      throw error;
    });
    images.set(option.url, pending);
  }
  return { option, image: await pending };
}

export function paintTexture(context: CanvasRenderingContext2D, texture: PaperTexture, width: number, height: number) {
  const { image, option } = texture;
  context.save();
  context.translate(option.x === -1 ? width : 0, option.y === -1 ? height : 0);
  context.scale(option.x, option.y);
  if (option.url === crumpled) {
    const strength = context.globalAlpha;
    context.globalCompositeOperation = 'multiply';
    context.drawImage(paperSurface(4), 0, 0, width, height);
    context.globalAlpha = strength * .15;
  }
  context.drawImage(image, 0, 0, width, height);
  context.restore();
}
