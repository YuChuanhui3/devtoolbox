import caveat from '@fontsource/caveat/files/caveat-latin-400-normal.woff2?url';
import caveatBold from '@fontsource/caveat/files/caveat-latin-700-normal.woff2?url';
import apple from './fonts/HomemadeApple-Regular.woff2?url';
import maocao from './fonts/LiuJianMaoCao-Regular.woff2?url';
import longcang from './fonts/LongCang-Regular.woff2?url';
import brush from './fonts/MaShanZheng-Regular.woff2?url';
import qingke from './fonts/ZCOOLQingKeHuangYou-Regular.woff2?url';
import zhimang from './fonts/ZhiMangXing-Regular.woff2?url';
import type { L10n } from '@/i18n/locale';

const fontFiles = { caveat, caveatBold, apple, maocao, longcang, brush, qingke, zhimang };
type BuiltInFont = keyof typeof fontFiles;
export type FontChoice = BuiltInFont | 'auto' | 'custom';

export const fontOptions: Record<FontChoice, L10n> = {
  auto: { zh: '中英混排', en: 'Mixed Chinese and Latin' },
  brush: { zh: '马善政毛笔', en: 'Ma Shan Zheng' },
  qingke: { zh: '站酷庆科黄油体', en: 'ZCOOL QingKe HuangYou' },
  zhimang: { zh: '志莽行书', en: 'Zhi Mang Xing' },
  longcang: { zh: '龙藏体', en: 'Long Cang' },
  maocao: { zh: '刘建毛草', en: 'Liu Jian Mao Cao' },
  apple: { zh: 'Homemade Apple', en: 'Homemade Apple' },
  caveat: { zh: 'Caveat', en: 'Caveat' },
  caveatBold: { zh: 'Caveat 粗体', en: 'Caveat bold' },
  custom: { zh: '自定义字体', en: 'Custom font' },
};

const pendingFonts = new Map<BuiltInFont, Promise<void>>();
const familyName = (font: BuiltInFont) => `Handwriting-${font}`;

function loadFace(font: BuiltInFont) {
  const cached = pendingFonts.get(font);
  if (cached) return cached;
  const promise = new FontFace(familyName(font), `url("${fontFiles[font]}")`).load().then((face) => {
    document.fonts.add(face);
  }).catch((error: unknown) => {
    pendingFonts.delete(font);
    throw error;
  });
  pendingFonts.set(font, promise);
  return promise;
}

export async function loadHandwritingFont(choice: FontChoice) {
  const fonts = [loadFace('caveat'), loadFace('brush')];
  if (choice !== 'auto' && choice !== 'custom' && choice !== 'caveat' && choice !== 'brush') fonts.push(loadFace(choice));
  await Promise.all(fonts);
}

export function handwritingFamily(choice: FontChoice, custom?: FontFace) {
  const fallback = `${familyName('caveat')}, ${familyName('brush')}, cursive, sans-serif`;
  if (choice === 'apple' || choice === 'caveat' || choice === 'caveatBold') return `${familyName(choice)}, "PingFang SC", "Microsoft YaHei", sans-serif`;
  if (choice === 'auto') return fallback;
  if (choice === 'custom') return custom ? `${custom.family}, ${fallback}` : fallback;
  return `${familyName(choice)}, ${fallback}`;
}
