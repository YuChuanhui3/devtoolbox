import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/I18nProvider';
import { downloadText } from '@/lib/download';
import { Choice, Color, DesignResult, isColor, isNumberIn, isRecord, Range, useDesignSettings } from './DesignControls';

const paths = {
  wave: 'M0 50C200 112 310 20 510 28S810 100 1000 35V100H0Z',
  wavesOpacity: 'M0 53C200 112 310 20 510 42S810 97 1000 42V100H0Z',
  waves: 'M0 52Q125 6 250 52T500 52T750 52T1000 52V100H0Z',
  curve: 'M0 20Q500 140 1000 20V100H0Z',
  asymmetrical: 'M0 8Q310 142 1000 42V100H0Z',
  tilt: 'M0 10L1000 95V100H0Z',
  triangle: 'M0 92L500 8L1000 92V100H0Z',
  triangleAsymmetrical: 'M0 72L345 12L1000 92V100H0Z',
  arrow: 'M0 12H402L500 86L598 12H1000V100H0Z',
  peaks: 'M0 85L150 17L310 75L535 12L790 80L905 27L1000 85V100H0Z',
  teeth: 'M0 85L100 25L200 85L300 25L400 85L500 25L600 85L700 25L800 85L900 25L1000 85V100H0Z',
  steps: 'M0 18H250V42H500V66H750V90H1000V100H0Z',
  split: 'M0 15H460L500 74L540 15H1000V100H0Z',
  book: 'M0 12Q255 17 500 86Q745 17 1000 12V100H0Z',
} as const;
type Shape = keyof typeof paths;
type Settings = { shape: Shape; side: 'top' | 'bottom'; color: string; canvas: string; opacity: number; width: number; height: number; flip: boolean; invert: boolean };
const initial: Settings = { shape: 'wave', side: 'bottom', color: '#24a997', canvas: '#f1f5f9', opacity: 100, width: 100, height: 95, flip: false, invert: false };
const valid = (value: unknown): value is Settings => isRecord(value) && typeof value.shape === 'string' && Object.hasOwn(paths, value.shape)
  && ['top', 'bottom'].includes(value.side as string) && isColor(value.color) && isColor(value.canvas) && isNumberIn(value.opacity, 0, 100) && isNumberIn(value.width, 50, 200)
  && isNumberIn(value.height, 10, 180) && typeof value.flip === 'boolean' && typeof value.invert === 'boolean';

export default function DividerPanel() {
  const { t } = useI18n();
  const [settings, set] = useDesignSettings(initial, valid);
  const [format, setFormat] = useState<'SVG' | 'HTML/CSS'>('SVG');
  const { shape, side, color, canvas, opacity, width, height, flip, invert } = settings;
  const flipY = invert !== (side === 'top');
  const transform = `translate(${flip ? 1000 : 0} ${flipY ? 100 : 0}) scale(${flip ? -1 : 1} ${flipY ? -1 : 1})`;
  const viewWidth = 100_000 / width;
  const viewX = (1000 - viewWidth) / 2;
  const viewBox = `${viewX} 0 ${viewWidth} 100`;
  const layers = shape === 'wavesOpacity' ? [
    { path: 'M0 32C230 90 420 8 590 19S840 95 1000 28V100H0Z', opacity: 0.3 },
    { path: 'M0 41C210 8 370 76 560 50S820 12 1000 53V100H0Z', opacity: 0.45 },
    { path: paths[shape], opacity: 1 },
  ] : [{ path: paths[shape], opacity: 1 }];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${height}" viewBox="${viewBox}" preserveAspectRatio="none" aria-hidden="true">
  <g fill="${color}" opacity="${opacity / 100}" transform="${transform}">
${layers.map(({ path, opacity }) => `    <path opacity="${opacity}" d="${path}"/>`).join('\n')}
  </g>
</svg>`;
  const snippet = `<div class="shape-divider">
${svg}
</div>
<style>
.shape-divider {
  position: absolute;
  ${side}: 0;
  inset-inline: 0;
  height: ${height}px;
  overflow: hidden;
  pointer-events: none;
}
.shape-divider svg {
  display: block;
  width: 100%;
  height: 100%;
}
</style>`;
  const names: Record<Shape, [string, string]> = {
    wave: ['波浪', 'Wave'],
    wavesOpacity: ['半透明波浪', 'Layered waves'],
    waves: ['连续波浪', 'Waves'],
    curve: ['曲线', 'Curve'],
    asymmetrical: ['非对称曲线', 'Asymmetrical curve'],
    tilt: ['斜切', 'Tilt'],
    triangle: ['三角', 'Triangle'],
    triangleAsymmetrical: ['非对称三角', 'Asymmetrical triangle'],
    arrow: ['箭头', 'Arrow'],
    peaks: ['山峰', 'Peaks'],
    teeth: ['尖齿', 'Teeth'],
    steps: ['台阶', 'Steps'],
    split: ['开口', 'Split'],
    book: ['书页', 'Book'],
  };
  return <DesignResult mode="divider" settings={settings} onReset={() => { set(initial); setFormat('SVG'); }} code={format === 'SVG' ? svg : snippet} format={format}
    actions={<Button size="sm" onClick={() => downloadText('shape-divider.svg', svg, 'image/svg+xml')}>{t({ zh: '下载 SVG', en: 'Download SVG' })}</Button>} controls={<>
    <Choice label={t({ zh: '形状', en: 'Shape' })} value={shape} options={(Object.keys(paths) as Shape[]).map((key) => [key, t({ zh: names[key][0], en: names[key][1] })])}
      onChange={(shape) => set({ ...settings, shape })} />
    <Choice label={t({ zh: '位置', en: 'Placement' })} value={side} options={[['top', t({ zh: '顶部', en: 'Top' })], ['bottom', t({ zh: '底部', en: 'Bottom' })]]}
      onChange={(side) => set({ ...settings, side })} />
    <Color label={t({ zh: '填充颜色', en: 'Fill color' })} value={color} onChange={(color) => set({ ...settings, color })} />
    <Color label={t({ zh: '预览区块颜色', en: 'Preview section color' })} value={canvas} onChange={(canvas) => set({ ...settings, canvas })} />
    <Range label={t({ zh: '填充不透明度', en: 'Fill opacity' })} value={opacity} unit="%" onChange={(opacity) => set({ ...settings, opacity })} />
    <Range label={t({ zh: '宽度', en: 'Width' })} value={width} min={50} max={200} unit="%" onChange={(width) => set({ ...settings, width })} />
    <Range label={t({ zh: '高度', en: 'Height' })} value={height} min={10} max={180} unit="px" onChange={(height) => set({ ...settings, height })} />
    {([['flip', '水平翻转', 'Flip horizontally'], ['invert', '上下反转', 'Invert vertically']] as const).map(([key, zh, en]) =>
      <label key={key} className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={settings[key]} className="accent-accent" onChange={(event) => set({ ...settings, [key]: event.target.checked })} />
        {t({ zh, en })}
      </label>)}
    <Choice label={t({ zh: '代码格式', en: 'Code format' })} value={format} options={[['SVG', 'SVG'], ['HTML/CSS', 'HTML/CSS']]} onChange={setFormat} />
    {format === 'HTML/CSS' && <p className="text-xs text-ink-3">{t({ zh: '将片段置于 position: relative 的区块内。', en: 'Place the snippet inside a section with position: relative.' })}</p>}
  </>}>
    <div className="relative h-96 overflow-hidden rounded-lg border border-line" style={{ backgroundColor: canvas }}>
      <div className={`absolute inset-x-0 h-1/2 ${side === 'top' ? 'top-0' : 'bottom-0'}`} style={{ background: color, opacity: opacity / 100 }} />
      <svg viewBox={viewBox} preserveAspectRatio="none" aria-hidden="true"
        className={`absolute inset-x-0 w-full ${side === 'top' ? 'top-1/2' : 'bottom-1/2'}`}
        style={{ height }}>
        <g fill={color} opacity={opacity / 100} transform={transform}>
          {layers.map(({ path, opacity }) => <path key={path} d={path} opacity={opacity} />)}
        </g>
      </svg>
    </div>
  </DesignResult>;
}
