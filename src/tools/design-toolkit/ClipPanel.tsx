import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/i18n/I18nProvider';
import { canvasClass, Choice, Color, isColor, clamp, DesignResult, Handle, isNumberIn, isPoint, isRecord, Range, useDesignSettings, type Point } from './DesignControls';

const polygons: Record<string, Point[]> = {
  triangle: [[50, 0], [100, 100], [0, 100]],
  diamond: [[50, 0], [100, 50], [50, 100], [0, 50]],
  hexagon: [[25, 0], [75, 0], [100, 50], [75, 100], [25, 100], [0, 50]],
  star: [[50, 0], [62, 33], [98, 35], [70, 57], [80, 94], [50, 72], [20, 94], [30, 57], [2, 35], [38, 33]],
  arrow: [[0, 28], [63, 28], [63, 0], [100, 50], [63, 100], [63, 72], [0, 72]],
  chevron: [[0, 0], [72, 0], [100, 50], [72, 100], [0, 100], [28, 50]],
  trapezoid: [[18, 0], [82, 0], [100, 100], [0, 100]],
  parallelogram: [[24, 0], [100, 0], [76, 100], [0, 100]],
  pentagon: [[50, 0], [100, 38], [81, 100], [19, 100], [0, 38]],
  octagon: [[30, 0], [70, 0], [100, 30], [100, 70], [70, 100], [30, 100], [0, 70], [0, 30]],
  cross: [[35, 0], [65, 0], [65, 35], [100, 35], [100, 65], [65, 65], [65, 100], [35, 100], [35, 65], [0, 65], [0, 35], [35, 35]],
  custom: [[20, 10], [90, 20], [80, 88], [12, 76]],
};
const shapes = ['triangle', 'diamond', 'hexagon', 'star', 'arrow', 'chevron', 'trapezoid', 'parallelogram', 'pentagon', 'octagon', 'cross', 'custom', 'circle', 'ellipse', 'inset'] as const;
type Shape = typeof shapes[number];
type Settings = { shape: Shape; points: Point[]; center: Point; rx: number; ry: number; edges: [number, number, number, number]; round: string; ghost: boolean; width: number; height: number; fill: string; canvas: string; fit: 'cover' | 'contain' | 'stretch' };
const initial: Settings = { shape: 'hexagon', points: polygons.hexagon, center: [50, 50], rx: 39, ry: 30, edges: [15, 12, 15, 12], round: '8%', ghost: true, width: 320, height: 240, fill: '#2563eb', canvas: '#f1f5f9', fit: 'cover' };
const editableRound = (text: string) => text.length <= 75 && /^[\d.%/\s-]*$/.test(text.replaceAll('px', '')) && CSS.supports('border-radius', text);
const valid = (value: unknown): value is Settings => isRecord(value) && shapes.includes(value.shape as Shape)
  && Array.isArray(value.points) && value.points.length >= 3 && value.points.length <= 24 && value.points.every(isPoint)
  && isPoint(value.center) && [value.rx, value.ry].every((n) => isNumberIn(n, 0, 100))
  && Array.isArray(value.edges) && value.edges.length === 4 && value.edges.every((n) => isNumberIn(n, 0, 50))
  && typeof value.round === 'string' && value.round.length <= 75 && typeof value.ghost === 'boolean'
  && isColor(value.fill) && isColor(value.canvas) && ['cover', 'contain', 'stretch'].includes(value.fit as string)
  && isNumberIn(value.width, 100, 600) && isNumberIn(value.height, 100, 600);

export default function ClipPanel() {
  const { t } = useI18n();
  const [settings, set] = useDesignSettings(initial, valid);
  const [selected, setSelected] = useState(0);
  const [file, setFile] = useState<File>();
  const [image, setImage] = useState('');
  const { shape, points, center, rx, ry, edges, round, ghost, width, height } = settings;
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImage(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const isPolygon = shape in polygons;
  const changePoint = (index: number, point: Point) => {
    setSelected(index);
    set({ ...settings, points: points.map((old, i) => i === index ? point : old) });
  };
  const centerCss = `at ${center[0]}% ${center[1]}%`;
  const path = isPolygon ? `polygon(${points.map(([x, y]) => `${x}% ${y}%`).join(', ')})`
    : shape === 'circle' ? `circle(${rx}% ${centerCss})`
    : shape === 'ellipse' ? `ellipse(${rx}% ${ry}% ${centerCss})`
    : `inset(${edges.map((edge) => `${edge}%`).join(' ')}${editableRound(round) ? ` round ${round.trim()}` : ''})`;
  const fit = settings.fit === 'stretch' ? '100% 100%' : settings.fit;
  const background = image ? `url("${image}") center / ${fit} no-repeat ${settings.fill}` : settings.fill;
  const shapeNames = ['三角形', '菱形', '六边形', '星形', '箭头', '折角', '梯形', '平行四边形', '五边形', '八边形', '十字', '自定义多边形', '圆形', '椭圆', '内缩矩形'];
  const scale = Math.min(1, 360 / Math.max(width, height));
  return <DesignResult mode="clip" settings={settings} onReset={() => { set(initial); setSelected(0); setFile(undefined); setImage(''); }} code={`clip-path: ${path};\nbackground-color: ${settings.fill};`} controls={<>
    <Choice label={t({ zh: '形状', en: 'Shape' })} value={shape}
      options={shapes.map((id, index) => [id, t({ zh: shapeNames[index], en: id === 'custom' ? 'Custom polygon' : id[0].toUpperCase() + id.slice(1) })])}
      onChange={(shape) => {
        setSelected(0);
        set({ ...settings, shape, points: shape === 'custom' && isPolygon ? points : polygons[shape] ?? points });
      }} />
    {shape === 'custom' && <div className="space-y-2">
      <Choice label={t({ zh: '选择顶点', en: 'Select vertex' })} value={String(selected)}
        options={points.map((_, index) => [String(index), String(index + 1)])} onChange={(value) => setSelected(Number(value))} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={points.length >= 24} onClick={() => {
          const [a, b] = [points[selected], points[(selected + 1) % points.length]];
          const next = [...points];
          next.splice(selected + 1, 0, [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]);
          set({ ...settings, points: next });
          setSelected(selected + 1);
        }}>{t({ zh: '添加顶点', en: 'Add vertex' })}</Button>
        <Button size="sm" disabled={points.length <= 3} onClick={() => {
          set({ ...settings, points: points.filter((_, index) => index !== selected) });
          setSelected(Math.min(selected, points.length - 2));
        }}>{t({ zh: '移除顶点', en: 'Remove vertex' })}</Button>
      </div>
    </div>}
    {(shape === 'ellipse' || shape === 'circle') && <>
      <Range label={shape === 'circle' ? t({ zh: '半径', en: 'Radius' }) : t({ zh: '水平半径', en: 'Horizontal radius' })} value={rx} unit="%" onChange={(rx) => set({ ...settings, rx })} />
      {shape === 'ellipse' && <Range label={t({ zh: '垂直半径', en: 'Vertical radius' })} value={ry} unit="%" onChange={(ry) => set({ ...settings, ry })} />}
    </>}
    {shape === 'inset' && <>
      {[['顶部', 'Top'], ['右侧', 'Right'], ['底部', 'Bottom'], ['左侧', 'Left']].map(([zh, en], index) =>
        <Range key={en} label={t({ zh, en })} value={edges[index]} max={50} unit="%" onChange={(value) => {
          const next: Settings['edges'] = [...edges];
          next[index] = value;
          set({ ...settings, edges: next });
        }} />)}
      <label className="block space-y-1 text-sm">
        <span>{t({ zh: '圆角', en: 'Rounded edges' })}</span>
        <Input mono value={round} maxLength={75} aria-invalid={!!round && !editableRound(round)} onChange={(event) => set({ ...settings, round: event.target.value })} />
      </label>
    </>}
    <Range label={t({ zh: '预览宽度', en: 'Preview width' })} value={width} min={100} max={600} unit="px" onChange={(width) => set({ ...settings, width })} />
    <Range label={t({ zh: '预览高度', en: 'Preview height' })} value={height} min={100} max={600} unit="px" onChange={(height) => set({ ...settings, height })} />
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={ghost} className="accent-accent" onChange={(event) => set({ ...settings, ghost: event.target.checked })} />
      {t({ zh: '显示裁剪外区域', en: 'Show clipped area' })}
    </label>
    {isPolygon && <details className="space-y-3 border-t border-line pt-3">
      <summary className="cursor-pointer text-xs font-medium text-ink-2">{t({ zh: '精确顶点坐标', en: 'Precise vertex coordinates' })}</summary>
      {shape !== 'custom' && <Choice label={t({ zh: '选择顶点', en: 'Select vertex' })} value={String(selected)}
        options={points.map((_, index) => [String(index), String(index + 1)])} onChange={(index) => setSelected(Number(index))} />}
      {points[selected] && <div className="space-y-3">
        <Range label="X" unit="%" value={points[selected][0]} onChange={(x) => changePoint(selected, [x, points[selected][1]])} />
        <Range label="Y" unit="%" value={points[selected][1]} onChange={(y) => changePoint(selected, [points[selected][0], y])} />
      </div>}
    </details>}
    <Color label={t({ zh: '形状颜色', en: 'Shape color' })} value={settings.fill} onChange={(fill) => set({ ...settings, fill })} />
    <Color label={t({ zh: '画布颜色', en: 'Canvas color' })} value={settings.canvas} onChange={(canvas) => set({ ...settings, canvas })} />
    {file && <Choice label={t({ zh: '图片适配', en: 'Image fit' })} value={settings.fit} options={[
      ['cover', t({ zh: '铺满', en: 'Cover' })], ['contain', t({ zh: '完整显示', en: 'Contain' })],
      ['stretch', t({ zh: '拉伸', en: 'Stretch' })],
    ]} onChange={(fit) => set({ ...settings, fit })} />}
    <label className="block space-y-1 text-sm">
      <span>{t({ zh: '本地预览图片', en: 'Local preview image' })}</span>
      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" className="block w-full text-xs"
        onChange={(event) => {
          if (event.target.files?.[0]) setFile(event.target.files[0]);
          event.target.value = '';
        }} />
    </label>
    {file && <div className="space-y-2">
      <p className="break-all font-mono text-xs text-ink-3">{file.name}</p>
      <Button size="sm" onClick={() => { setFile(undefined); setImage(''); }}>{t({ zh: '移除背景图片', en: 'Remove background image' })}</Button>
    </div>}
  </>}>
    <div className={canvasClass} style={{ backgroundColor: settings.canvas }}>
      <div className="relative max-w-full border border-dashed border-ink-3" style={{ width: width * scale, aspectRatio: width / height }}>
        {ghost && <div className="absolute inset-0 opacity-25" style={{ background }} />}
        <div className="absolute inset-0" style={{ background, clipPath: path }} />
        {isPolygon && points.map((point, index) =>
          <Handle key={index} point={point} label={t({ zh: `顶点 ${index + 1}`, en: `Vertex ${index + 1}` })} onChange={(next) => changePoint(index, next)} />)}
        {(shape === 'circle' || shape === 'ellipse') &&
          <Handle point={center} label={t({ zh: '中心点', en: 'Center' })} onChange={([x, y]) => set({ ...settings, center: [clamp(x), clamp(y)] })} />}
      </div>
    </div>
  </DesignResult>;
}
