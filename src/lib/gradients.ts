export interface GradientStop { color: string; pos: number }
export function normalizeStops(stops: readonly GradientStop[]): GradientStop[] {
  const result = stops.filter((s, i) => i === 0 || s.color.toLowerCase() !== stops[i - 1].color.toLowerCase());
  // CSS requires two stops, including for the five intentionally solid presets.
  return result.length === 1 ? [{ ...result[0], pos: 0 }, { ...result[0], pos: 100 }] : result;
}
export const normalizeAngle = (angle: number) => ((angle % 360) + 360) % 360;
export const gradientCss = (angle: number, stops: readonly GradientStop[]) =>
  `linear-gradient(${normalizeAngle(angle)}deg,${normalizeStops(stops).map((s) => `${s.color} ${s.pos}%`).join(',')})`;
