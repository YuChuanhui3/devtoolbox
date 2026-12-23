import { gradientCss, normalizeAngle, normalizeStops } from '@/lib/gradients';
import presets from '@/data/gradients.json'
import chroma from 'chroma-js';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/I18nProvider';
import { Choice, Color, DesignResult, Handle, isColor, isNumberIn, isPoint, isRecord, Range, useDesignSettings, type Point } from './DesignControls';

const spaces = ['lrgb', 'hsl', 'hsv', 'lch', 'lab', 'oklch'] as const;
type Space = typeof spaces[number];
type Curve = [Point, Point];
const curves: Record<string, Curve> = { linear: [[25, 75], [75, 25]], ease: [[25, 90], [25, 0]], fun: [[70, 100], [30, 0]] };
const kinds = ['linear', 'radial', 'conic'] as const;
type Kind = typeof kinds[number];
type Settings = { stops: { color: string; at: number; opacity?: number }[]; kind: Kind; center: Point; repeat: boolean; angle: number; precision: number; space: Space; curve: Curve };
const initial: Settings = { stops: [{ color: '#252989', at: 0 }, { color: '#ffb438', at: 100 }], kind: 'linear', center: [50, 50], repeat: false, angle: 45, precision: 12, space: 'lch', curve: curves.linear };
const valid = (value: unknown): value is Settings => isRecord(value) && isNumberIn(value.angle, 0, 360)
  && kinds.includes(value.kind as Kind) && isPoint(value.center) && typeof value.repeat === 'boolean'
  && isNumberIn(value.precision, 2, 40) && Number.isInteger(value.precision) && spaces.includes(value.space as Space)
  && Array.isArray(value.curve) && value.curve.length === 2 && value.curve.every(isPoint)
  && Array.isArray(value.stops) && value.stops.length >= 2 && value.stops.length <= 9
  && value.stops.every((stop) => isRecord(stop) && isColor(stop.color) && isNumberIn(stop.at, 0, 100) && (stop.opacity === undefined || isNumberIn(stop.opacity, 0, 100)));

function sampleCurve(curve: Curve, x: number) {
  const cubic = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
  if (x === 0 || x === 1) return x;
  let lo = 0;
  let hi = 1;
  for (let step = 0; step < 18; step += 1) {
    const mid = (lo + hi) / 2;
    if (cubic(mid, curve[0][0] / 100, curve[1][0] / 100) < x) lo = mid;
    else hi = mid;
  }
  return cubic((lo + hi) / 2, 1 - curve[0][1] / 100, 1 - curve[1][1] / 100);
}

export default function GradientPanel() {
  const { t } = useI18n();
  const [settings, set] = useDesignSettings(initial, valid);
  const { angle, curve, precision, space, stops, kind, center, repeat } = settings;
  const sorted = [...stops].sort((a, b) => a.at - b.at);
  const sampleColor = (color: string, opacity: number) => {
    const alpha = Number((opacity / 100).toFixed(4));
    return alpha === 1 ? color : chroma(color).alpha(alpha).css('rgb');
  };
  const samples = [`${sampleColor(sorted[0].color, sorted[0].opacity ?? 100)} ${sorted[0].at}%`];
  sorted.slice(1).forEach((right, index) => {
    const left = sorted[index];
    const count = right.at === left.at ? 1 : precision;
    for (let step = 1; step <= count; step += 1) {
      const fraction = step / count;
      const eased = sampleCurve(curve, fraction);
      const opacity = (left.opacity ?? 100) * (1 - eased) + (right.opacity ?? 100) * eased;
      const color = sampleColor(step === count ? right.color : chroma.mix(left.color, right.color, eased, space).hex(), opacity);
      samples.push(`${color} ${Number((left.at + (right.at - left.at) * fraction).toFixed(3))}%`);
    }
  });
  const centerCss = `at ${center[0]}% ${center[1]}%`;
  const geometry = kind === 'linear' ? `${angle}deg` : kind === 'radial' ? `ellipse ${centerCss}` : `from ${angle}deg ${centerCss}`;
  const css = `${repeat ? 'repeating-' : ''}${kind}-gradient(${geometry},\n  ${samples.join(',\n  ')}\n)`;
  const updateCurve = (index: number, next: Point) => set({ ...settings, curve: index === 0 ? [next, curve[1]] : [curve[0], next] });
  const updateStop = (index: number, patch: Partial<Settings['stops'][number]>) =>
    set({ ...settings, stops: stops.map((stop, i) => i === index ? { ...stop, ...patch } : stop) });
  return <DesignResult mode="gradient" settings={settings} onReset={() => set(initial)} code={`background-image: ${css};`} controls={<>
 <details><summary>{t({zh:'渐变预设库',en:'Gradient presets'})} · {presets.length}</summary>
 <div className="grid max-h-72 grid-cols-3 gap-2 overflow-auto">{presets.map(g=><button key={g.index} className="text-xs" onClick={()=>set({...initial,angle:normalizeAngle(g.deg),space:'lrgb',stops:normalizeStops(g.gradient).map(({color,pos})=>({color,at:pos}))})}><span className="block h-14 rounded" style={{background:gradientCss(g.deg,g.gradient)}}/>{g.name}</button>)}</div></details>
    <Choice label={t({ zh: '渐变类型', en: 'Gradient type' })} value={kind} options={[
      ['linear', t({ zh: '线性', en: 'Linear' })], ['radial', t({ zh: '径向', en: 'Radial' })], ['conic', t({ zh: '锥形', en: 'Conic' })],
    ]} onChange={(kind) => set({ ...settings, kind })} />
    <label className="flex items-center gap-2 text-xs text-ink-2">
      <input className="accent-accent" type="checkbox" checked={repeat} onChange={(event) => set({ ...settings, repeat: event.target.checked })} />
      {t({ zh: '重复渐变', en: 'Repeat gradient' })}
    </label>
    <Choice label={t({ zh: '色彩空间', en: 'Color space' })} value={space} options={spaces.map((value) => [value, value === 'lch' ? 'HCL / LCH' : value.toUpperCase()])}
      onChange={(space) => set({ ...settings, space })} />
    {kind !== 'radial' && <Range label={t({ zh: '角度', en: 'Angle' })} value={angle} max={360} unit="°" onChange={(angle) => set({ ...settings, angle })} />}
    {kind !== 'linear' && <>
      <Range label={t({ zh: '中心 X', en: 'Center X' })} value={center[0]} unit="%" onChange={(x) => set({ ...settings, center: [x, center[1]] })} />
      <Range label={t({ zh: '中心 Y', en: 'Center Y' })} value={center[1]} unit="%" onChange={(y) => set({ ...settings, center: [center[0], y] })} />
    </>}
    <Range label={t({ zh: '每段采样数', en: 'Samples per segment' })} value={precision} min={2} max={40} onChange={(precision) => set({ ...settings, precision })} />
    <details className="space-y-2 border-t border-line pt-3">
      <summary className="cursor-pointer text-xs font-medium text-ink-2">{t({ zh: '缓动曲线', en: 'Easing curve' })}</summary>
      <div className="flex flex-wrap gap-2">
        {([['linear', '线性', 'Linear'], ['ease', '平滑', 'Ease'], ['fun', '弹跳感', 'Playful']] as const).map(([id, zh, en]) =>
          <Button key={id} size="sm" variant={curve.every((point, index) => point[0] === curves[id][index][0] && point[1] === curves[id][index][1]) ? 'primary' : 'secondary'} onClick={() => set({ ...settings, curve: curves[id] })}>{t({ zh, en })}</Button>)}
      </div>
      <div className="mx-3 my-4">
        <div className="relative h-24 border border-line bg-surface-2">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <path d={`M0 100 L${curve[0].join(' ')} M100 0 L${curve[1].join(' ')}`} fill="none" stroke="currentColor" className="text-ink-3" strokeDasharray="2 3" />
            <path d={`M0 100 C${curve[0].join(' ')} ${curve[1].join(' ')} 100 0`} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" className="text-accent" />
          </svg>
          {curve.map((point, index) => <Handle key={index} label={t({ zh: `缓动控制点 ${index + 1}`, en: `Easing handle ${index + 1}` })}
            point={point} onChange={(next) => updateCurve(index, next)} />)}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        {curve.flatMap(([x, y], index) => [
          <Range key={`x${index}`} label={`X${index + 1}`} unit="%" value={x} onChange={(next) => updateCurve(index, [next, y])} />,
          <Range key={`y${index}`} label={`Y${index + 1}`} unit="%" value={100 - y} onChange={(next) => updateCurve(index, [x, 100 - next])} />,
        ])}
      </div>
    </details>
    {stops.map((stop, index) => <div key={index} className="space-y-2 border-t border-line pt-3">
      <Color label={t({ zh: `色标 ${index + 1}`, en: `Stop ${index + 1}` })} value={stop.color} onChange={(color) => updateStop(index, { color })} />
      <Range label={t({ zh: '位置', en: 'Position' })} value={stop.at} unit="%" onChange={(at) => updateStop(index, { at })} />
      <Range label={t({ zh: '不透明度', en: 'Opacity' })} value={stop.opacity ?? 100} unit="%" onChange={(opacity) => updateStop(index, { opacity })} />
      {stops.length > 2 && <Button size="sm" variant="secondary"
        onClick={() => set({ ...settings, stops: stops.filter((_, i) => index !== i) })}>{t({ zh: '删除色标', en: 'Remove stop' })}</Button>}
    </div>)}
    <Button size="sm" variant="secondary" disabled={stops.length >= 9} onClick={() => set({ ...settings, stops: [...stops, { color: '#fa6f83', at: 50 }] })}>
      {t({ zh: '添加色标', en: 'Add stop' })}
    </Button>
  </>}>
    <div className="relative min-h-44 overflow-hidden sm:min-h-76 rounded-lg border border-line bg-surface-2 bg-dots">
      <div className="absolute inset-0" style={{ backgroundImage: css }} />
    </div>
  </DesignResult>;
}
