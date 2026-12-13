import chroma from 'chroma-js';
// Viénot projections for red/green, Brettel's two half planes for blue.
export function simulate(hex: string) {
  const [r, g, b] = chroma(hex)
    .rgb()
    .map((c) => (c <= 10 ? c / 3294.6 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  const project = (...m: number[]) =>
    chroma
      .rgb(
        ...([0, 3, 6].map((i) => {
          const c = Math.min(1, Math.max(0, m[i] * r + m[i + 1] * g + m[i + 2] * b));
          return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
        }) as [number, number, number]),
      )
      .hex();
  const y = [0.2126, 0.7152, 0.0722];
  return [
    project(0.11238, 0.88762, 0, 0.11238, 0.88762, 0, 0.00401, -0.00401, 1),
    project(0.29275, 0.70725, 0, 0.29275, 0.70725, 0, -0.02234, 0.02234, 1),
    0.03901 * r - 0.02788 * g - 0.01113 * b >= 0
      ? project(1.01277, 0.13548, -0.14826, -0.01243, 0.86812, 0.14431, 0.07589, 0.805, 0.11911)
      : project(0.93678, 0.18979, -0.12657, 0.06154, 0.81526, 0.1232, -0.37562, 1.12767, 0.24796),
    project(...y, ...y, ...y),
  ];
}
