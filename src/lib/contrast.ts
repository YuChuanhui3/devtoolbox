import chroma from 'chroma-js';
export const ratio = (a: string, b: string) => chroma.contrast(a, b);
export function fixContrast(fg: string, bg: string, goal = 4.5) {
  const [h, s, l] = chroma(fg).hsl();
  if (ratio(fg, bg) >= goal) return fg;
  for (let i = 1; i <= 1000; i++)
    for (const d of [-1, 1]) {
      const c = chroma.hsl(h || 0, s, Math.max(0, Math.min(1, l + (d * i) / 1000))).hex();
      if (ratio(c, bg) >= goal) return c;
    }
  return fg;
}
