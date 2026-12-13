import { cjkFonts, vendorFonts, type Environment } from './env-risk';

const probe = 'mmmmmmmmmmlli';
const bases = ['monospace', 'serif', 'sans-serif'];
export function isFontInstalled(font: string, ctx = document.createElement('canvas').getContext('2d')) {
  if (!ctx) return false;
  return bases.some((base) => {
    ctx.font = '72px ' + base;
    const width = ctx.measureText(probe).width;
    ctx.font = '72px "' + font + '", ' + base;
    return ctx.measureText(probe).width !== width;
  });
}

export function detectFonts(): Pick<Environment, 'fonts' | 'emoji'> {
  const result: Pick<Environment, 'fonts' | 'emoji'> = {};
  try {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return result;
    const matches = [...new Set([...cjkFonts, ...vendorFonts])].filter((f) => isFontInstalled(f, ctx));
    // An empty result can also indicate restricted font access.
    if (matches.length) result.fonts = matches;
    ctx.font = '72px system-ui';
    const a = ctx.measureText('😀').width;
    const b = ctx.measureText('🀄').width;
    if (a > 0 && b > 0) result.emoji = [a, b];
  } catch {
    /* Canvas access may be blocked independently of the other signals. */
  }
  return result;
}
