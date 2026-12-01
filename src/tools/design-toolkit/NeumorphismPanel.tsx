import { useI18n } from '@/i18n/I18nProvider';
import { Choice, Color, DesignResult, clamp, isColor, isNumberIn, isRecord, Range, useDesignSettings } from './DesignControls';

const surfaces = ['flat', 'convex', 'concave', 'pressed'] as const;
type Surface = typeof surfaces[number];
type Settings = { color: string; size: number; height?: number; canvas: string; customCanvas: boolean; dark: string; light: string; customShadows: boolean; spread: number; radius: number; distance: number; intensity: number; blur: number; angle: number; surface: Surface };
const initial: Settings = { color: '#e0e0e0', size: 180, canvas: '#e0e0e0', customCanvas: false, dark: '#aaaaaa', light: '#ffffff', customShadows: false, spread: 0, radius: 36, distance: 12, intensity: 18, blur: 26, angle: 135, surface: 'flat' };
const valid = (value: unknown): value is Settings => isRecord(value) && isColor(value.color)
  && isColor(value.canvas) && isColor(value.dark) && isColor(value.light) && typeof value.customCanvas === 'boolean'
  && typeof value.customShadows === 'boolean' && isNumberIn(value.spread, -30, 30)
  && (value.height === undefined || isNumberIn(value.height, 60, 290))
  && isNumberIn(value.size, 60, 290) && isNumberIn(value.radius, 0, 145) && isNumberIn(value.distance, 0, 40)
  && isNumberIn(value.intensity, 0, 80) && isNumberIn(value.blur, 0, 100)
  && isNumberIn(value.angle, 0, 360) && surfaces.includes(value.surface as Surface);

function tint(color: string, strength: number) {
  const channels = color.slice(1).match(/../g)!.map((pair) => parseInt(pair, 16));
  return '#' + channels.map((channel) => {
    const next = strength < 0 ? channel * (1 + strength) : channel + (255 - channel) * strength;
    return Math.round(clamp(next, 0, 255)).toString(16).padStart(2, '0');
  }).join('');
}

export default function NeumorphismPanel() {
  const { t } = useI18n();
  const [settings, set] = useDesignSettings(initial, valid);
  const { color, size, height = size, radius, distance, intensity, blur, angle, surface, spread } = settings;
  const radians = angle * Math.PI / 180;
  const x = Math.round(Math.sin(radians) * distance);
  const y = -Math.round(Math.cos(radians) * distance);
  const inset = surface === 'pressed' ? 'inset ' : '';
  const dark = settings.customShadows ? settings.dark : tint(color, -intensity / 100);
  const light = settings.customShadows ? settings.light : tint(color, intensity / 55);
  const shadow = `${inset}${x}px ${y}px ${blur}px ${spread}px ${dark}, ${inset}${-x}px ${-y}px ${blur}px ${spread}px ${light}`;
  const isCurved = surface === 'convex' || surface === 'concave';
  const turn = surface === 'convex' ? 1 : -1;
  const background = isCurved ? `linear-gradient(${angle}deg, ${tint(color, turn * intensity / 170)}, ${tint(color, -turn * intensity / 170)})` : color;
  return <DesignResult mode="neumorphism" settings={settings} onReset={() => set(initial)} code={`width: ${size}px;\nheight: ${height}px;\nborder-radius: ${radius}px;\nbackground: ${background};\nbox-shadow: ${shadow};`} controls={<>
    <Color label={t({ zh: '底色', en: 'Base color' })} value={color} onChange={(color) => set({ ...settings, color })} />
    <Choice label={t({ zh: '表面', en: 'Surface' })} value={surface} options={surfaces.map((key, index) =>
      [key, t({ zh: ['平面', '凸面', '凹面', '内凹'][index], en: key[0].toUpperCase() + key.slice(1) })])}
      onChange={(surface) => set({ ...settings, surface })} />
    <Range label={t({ zh: '高度', en: 'Height' })} value={height} min={60} max={290} unit="px" onChange={(height) => set({ ...settings, height })} />
    {([
      ['size', '宽度', 'Width', 60, 290, 'px'],
      ['radius', '圆角', 'Radius', 0, 145, 'px'],
      ['distance', '阴影距离', 'Shadow distance', 0, 40, 'px'],
      ['intensity', '阴影强度', 'Shadow intensity', 0, 80, '%'],
      ['blur', '模糊', 'Blur', 0, 100, 'px'],
      ['spread', '扩散', 'Spread', -30, 30, 'px'],
      ['angle', '阴影方向', 'Shadow direction', 0, 360, '°'],
    ] as const).map(([key, zh, en, min, max, unit]) => <Range key={key} label={t({ zh, en })} value={settings[key]} min={min} max={max} unit={unit}
      onChange={(value) => set({ ...settings, [key]: value })} />)}
    <details className="space-y-3 border-t border-line pt-3">
      <summary className="cursor-pointer text-xs font-medium text-ink-2">{t({ zh: '自定义阴影和画布颜色', en: 'Custom shadow and canvas colors' })}</summary>
      {([['customShadows', '自定义阴影颜色', 'Custom shadow colors'], ['customCanvas', '自定义画布颜色', 'Custom canvas color']] as const).map(([key, zh, en]) =>
        <label key={key} className="flex items-center gap-2 text-xs text-ink-2">
          <input className="accent-accent" type="checkbox" checked={settings[key]} onChange={(event) => set({ ...settings, [key]: event.target.checked })} />
          {t({ zh, en })}
        </label>)}
      {settings.customShadows && <>
        <Color label={t({ zh: '暗部颜色', en: 'Dark shadow' })} value={settings.dark} onChange={(dark) => set({ ...settings, dark })} />
        <Color label={t({ zh: '高光颜色', en: 'Highlight' })} value={settings.light} onChange={(light) => set({ ...settings, light })} />
      </>}
      {settings.customCanvas && <Color label={t({ zh: '画布颜色', en: 'Canvas color' })} value={settings.canvas} onChange={(canvas) => set({ ...settings, canvas })} />}
    </details>
  </>}>
    <div className="flex min-h-80 items-center justify-center overflow-hidden rounded-lg border border-line p-8" style={{ backgroundColor: settings.customCanvas ? settings.canvas : color }}>
      <div className="max-w-full" style={{ width: size, aspectRatio: size / height, borderRadius: radius, background, boxShadow: shadow }} />
    </div>
  </DesignResult>;
}
