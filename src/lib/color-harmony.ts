import chroma from 'chroma-js';
const offsets = {
  complementary: [0, 180],
  analogous: [0, 30, -30],
  triadic: [0, 120, -120],
  tetradic: [0, 90, 180, 270],
  splitComplementary: [0, 150, 210],
  monochromatic: [0, 0, 0, 0, 0],
};
export type Scheme = keyof typeof offsets;
export function harmony(hex: string, scheme: Scheme) {
  const [h, s, l] = chroma(hex).hsl();
  return offsets[scheme].map((d, i) =>
    chroma.hsl(((h || 0) + d + 360) % 360, s, scheme === 'monochromatic' ? 0.15 + 0.1875 * i : l).hex(),
  );
}
export const shades = (hex: string) =>
  Array.from({ length: 21 }, (_, i) =>
    chroma.mix(hex, i < 10 ? 'black' : 'white', Math.abs(i - 10) / 10, 'rgb').hex(),
  );
export function exportsFor(colors: string[]) {
  const tokens = colors.map((v, i) => ['color' + (i + 1), v]);
  const json = JSON.stringify(Object.fromEntries(tokens), null, 2);
  return {
    CSS: ':root {\n' + tokens.map(([k, v]) => '  --' + k + ': ' + v + ';').join('\n') + '\n}',
    Tailwind: 'export default { theme: { extend: { colors: ' + json + ' } } }',
    SCSS: tokens.map(([k, v]) => '$' + k + ': ' + v + ';').join('\n'),
    JSON: json,
    Android:
      '<resources>\n' +
      tokens.map(([k, v]) => '  <color name="' + k + '">' + v + '</color>').join('\n') +
      '\n</resources>',
  };
}
