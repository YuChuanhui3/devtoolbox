import { useI18n } from '@/i18n/I18nProvider';
import { canvasClass, Choice, Color, isColor, DesignResult, Handle, isNumberIn, isPercent, isRecord, Range, useDesignSettings, type Point } from './DesignControls';

const initial = { full: false, fill: '#2563eb', background: '#f1f5f9', width: 280, height: 240, x: [45, 55, 35, 65], y: [35, 60, 40, 65] };
type Settings = typeof initial;
const valid = (value: unknown): value is Settings => isRecord(value) && typeof value.full === 'boolean'
  && isColor(value.fill) && isColor(value.background) && isNumberIn(value.width, 80, 600) && isNumberIn(value.height, 80, 600)
  && [value.x, value.y].every((axis) => Array.isArray(axis) && axis.length === 4 && axis.every(isPercent));

export default function RadiusPanel() {
  const { t } = useI18n();
  const [settings, set] = useDesignSettings(initial, valid);
  const { x, y, full, width, height } = settings;
  const format = (values: number[]) => values.map((value) => `${value}%`).join(' ');
  const radius = `${format(x)} / ${format(y)}`;
  const horizontal: Point[] = [[x[0], 0], [100 - x[1], 0], [100 - x[2], 100], [x[3], 100]];
  const vertical: Point[] = [[0, y[0]], [100, y[1]], [100, 100 - y[2]], [0, 100 - y[3]]];
  const update = (axis: 'x' | 'y', index: number, value: number) => {
    const values = [...settings[axis]];
    values[index] = value;
    if (!full) {
      const partner = (axis === 'x' ? [1, 0, 3, 2] : [3, 2, 1, 0])[index];
      values[partner] = 100 - value;
    }
    set({ ...settings, [axis]: values });
  };
  const points = (axis: 'x' | 'y', vertices: Point[]) => vertices.map((point, index) => {
    if (!full && (axis === 'x' ? index % 2 === 1 : index > 1)) return null;
    return <Handle key={index} label={t({ zh: `${axis.toUpperCase()} 圆角 ${index + 1}`, en: `${axis.toUpperCase()} radius ${index + 1}` })}
      point={point} axis={axis} offset={full ? (
        axis === 'x' ? [0, (index % 2 === 0 ? -12 : 12) * (point[1] === 0 ? 1 : -1)] :
          [(index < 2 ? -12 : 12) * (point[0] === 0 ? 1 : -1), 0]
      ) : undefined} onChange={([px, py]) => update(axis, index, axis === 'x' ? ([1, 2].includes(index) ? 100 - px : px) : (index > 1 ? 100 - py : py))} />;
  });
  const scale = Math.min(1, 360 / Math.max(width, height));
  return <DesignResult mode="radius" settings={settings} onReset={() => set(initial)} code={`border-radius: ${radius};\nbackground-color: ${settings.fill};`} controls={<>
    <Choice label={t({ zh: '控制模式', en: 'Control mode' })} value={full ? 'full' : 'quick'} options={[
      ['quick', t({ zh: '四点快捷控制', en: 'Four linked handles' })],
      ['full', t({ zh: '八点独立控制', en: 'Eight independent handles' })],
    ]} onChange={(value) => set(value === 'full' ? { ...settings, full: true } : {
      ...settings, full: false, x: [x[0], 100 - x[0], x[2], 100 - x[2]], y: [y[0], y[1], 100 - y[1], 100 - y[0]],
    })} />
    <Range label={t({ zh: '宽度', en: 'Width' })} value={width} min={80} max={600} unit="px" onChange={(width) => set({ ...settings, width })} />
    <Range label={t({ zh: '高度', en: 'Height' })} value={height} min={80} max={600} unit="px" onChange={(height) => set({ ...settings, height })} />
    <details className="space-y-3 border-t border-line pt-3">
      <summary className="cursor-pointer text-xs font-medium text-ink-2">{t({ zh: '颜色与精确圆角', en: 'Colors and precise radii' })}</summary>
      <Color label={t({ zh: '形状颜色', en: 'Shape color' })} value={settings.fill} onChange={(fill) => set({ ...settings, fill })} />
      <Color label={t({ zh: '画布颜色', en: 'Canvas color' })} value={settings.background} onChange={(background) => set({ ...settings, background })} />
      {(['x', 'y'] as const).flatMap((axis) => settings[axis].map((value, index) => {
        if (!full && (axis === 'x' ? index % 2 === 1 : index > 1)) return null;
        const corners = [['左上', 'Top left'], ['右上', 'Top right'], ['右下', 'Bottom right'], ['左下', 'Bottom left']];
        return <Range key={axis + index} label={t({ zh: `${corners[index][0]} ${axis.toUpperCase()}`, en: `${corners[index][1]} ${axis.toUpperCase()}` })}
          value={value} unit="%" onChange={(next) => update(axis, index, next)} />;
      }))}
    </details>
    <p className="text-xs text-ink-3">{t({ zh: '拖动控制点，或用方向键调整。', en: 'Drag a handle or adjust it with the arrow keys.' })}</p>
  </>}>
    <div className={canvasClass} style={{ backgroundColor: settings.background }}>
      <div className="relative max-w-full border border-dashed border-ink-3" style={{ width: width * scale, aspectRatio: width / height }}>
        <div className="absolute inset-0" style={{ borderRadius: radius, backgroundColor: settings.fill }} />
        {points('x', horizontal)}
        {points('y', vertical)}
      </div>
    </div>
  </DesignResult>;
}
