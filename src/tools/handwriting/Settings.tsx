import { type ReactNode, useEffect, useId, useRef } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/i18n/I18nProvider';
import type { L10n } from '@/i18n/locale';
import { Choice, Color, clamp } from '../design-toolkit/DesignControls';
import Realism from './Realism';
import EffectPicker from './EffectPicker';
import { handwritingFamily, loadHandwritingFont, fontOptions, type FontChoice } from './fonts';
import { fillPaper, paperPresets, type PaperStyle } from './paper';
import { blueInkPreset, defaultSettings, type HandwritingSettings } from './render';

export type Resolution = '0.8' | '1' | '2' | '3' | '4';
type Options<T extends string> = Record<T, L10n>;

const papers = Object.keys(paperPresets) as PaperStyle[];
const backgroundFits: Options<HandwritingSettings['paperFit']> = {
  cover: { zh: '铺满并裁切', en: 'Fill and crop' },
  contain: { zh: '完整显示', en: 'Fit entire image' },
  stretch: { zh: '拉伸铺满', en: 'Stretch to page' },
};
const sizes: Options<HandwritingSettings['size']> = {
  photo: { zh: 'A4 · 实拍 840 × 1188', en: 'A4 · Photo 840 × 1188' },
  a3: { zh: 'A3', en: 'A3' },
  a6: { zh: 'A6', en: 'A6' },
  a4: { zh: 'A4', en: 'A4' },
  a5: { zh: 'A5', en: 'A5' },
  letter: { zh: '美式信纸（Letter）', en: 'US Letter' },
};
const lines: Options<HandwritingSettings['lines']> = {
  none: { zh: '无线', en: 'Plain' },
  ruled: { zh: '横线', en: 'Ruled' },
  grid: { zh: '方格', en: 'Grid' },
  dots: { zh: '点阵', en: 'Dotted' },
};
const alignments: Options<HandwritingSettings['alignment']> = {
  left: { zh: '居左', en: 'Left' },
  center: { zh: '居中', en: 'Center' },
  right: { zh: '居右', en: 'Right' },
};
const effects: Options<HandwritingSettings['effect']> = {
  none: { zh: '无', en: 'None' },
  scan: { zh: '灰度扫描', en: 'Grayscale scan' },
};
const resolutions: Options<Resolution> = {
  '0.8': { zh: '0.8× · 极低', en: '0.8× · Draft' },
  '1': { zh: '1× · 低清', en: '1× · Low' },
  '2': { zh: '2× · 标准', en: '2× · Standard' },
  '3': { zh: '3× · 高清', en: '3× · High' },
  '4': { zh: '4× · 超清', en: '4× · Ultra' },
};

function Menu<T extends string>({ label, value, options, onChange }: {
  label: L10n;
  value: T;
  options: Options<T>;
  onChange: (value: T) => void;
}) {
  const { t } = useI18n();
  const entries = (Object.keys(options) as T[]).map((key): [T, string] => [key, t(options[key])]);
  return <Choice label={t(label)} options={entries} value={value} onChange={onChange} />;
}

function PaperSwatch({ style }: { style: PaperStyle }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { t } = useI18n();
  useEffect(() => {
    const context = ref.current?.getContext('2d');
    if (!context) return;
    context.setTransform(42 / 400, 0, 0, 56 / 530, 0, 0);
    context.clearRect(0, 0, 400, 530);
    fillPaper(context, style, 400, 530);
  }, [style]);
  return <span className="flex min-w-0 items-center gap-1.5">
    <canvas ref={ref} width={42} height={56} aria-hidden="true"
      className="h-5 w-[15px] shrink-0 rounded-xs border border-line bg-[repeating-conic-gradient(var(--surface-2)_0%_25%,var(--surface)_0%_50%)] bg-[length:6px_6px]" />
    <span className="truncate">{t(paperPresets[style].label)}</span>
  </span>;
}

function PaperMenu({ value, onChange }: { value: PaperStyle; onChange: (value: PaperStyle) => void }) {
  const { t } = useI18n();
  const id = useId();
  return <div className="min-w-0 space-y-1">
    <label htmlFor={id} className="block text-xs font-medium text-ink-2">{t({ zh: '纸张样式', en: 'Paper style' })}</label>
    <Select id={id} size="sm" value={value} wrapperClassName="w-full"
      onChange={(event) => onChange(event.target.value as PaperStyle)}>
      {papers.map((style) => <option key={style} value={style}><PaperSwatch style={style} /></option>)}
    </Select>
  </div>;
}

function NumberField({ label, value, onChange, min, max, step = 1, unit = 'px' }: {
  unit?: string;
  label: L10n;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const { t } = useI18n();
  const id = useId();
  return <div className="min-w-0 space-y-1">
    <label className="block text-xs font-medium text-ink-2" htmlFor={id}>{t(label)}</label>
    <div className="relative">
      <Input id={id} key={value} size="sm" mono type="number" min={min} max={max} step={step} defaultValue={value}
        className="w-full pr-8" onBlur={(event) => {
          const input = event.currentTarget;
          const next = Number.isFinite(input.valueAsNumber) ? clamp(Number((Math.round(input.valueAsNumber / step) * step).toFixed(2)), min, max) : value;
          input.value = String(next);
          if (next !== value) onChange(next);
        }} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
      <span aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-ink-3">{unit}</span>
    </div>
  </div>;
}

export function FileField({ label, accept, filename, onFile }: {
  label: L10n;
  accept: string;
  filename?: string;
  onFile: (file: File) => void;
}) {
  const { t } = useI18n();
  return <label className="block min-w-0 space-y-1 text-xs font-medium text-ink-2">
    <span>{t(label)}</span>
    <input type="file" accept={accept}
      className="block w-full min-w-0 cursor-pointer rounded-md border border-line bg-surface text-xs text-ink-2 file:mr-2 file:border-0 file:border-r file:border-line file:bg-surface-2 file:px-2 file:py-2 file:text-ink"
      onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        if (file) onFile(file);
        event.currentTarget.value = '';
      }} />
    {filename && <span className="block break-all text-ink-3">{filename}</span>}
  </label>;
}

function Section({ title, children }: { title: L10n; children: ReactNode }) {
  const { t } = useI18n();
  return <details className="group border-t border-line">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-2.5 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
      {t(title)}<ChevronDown size={15} className="text-ink-3 group-open:rotate-180" aria-hidden="true" />
    </summary>
    <div className="grid grid-cols-2 gap-3 pb-3">{children}</div>
  </details>;
}

function Toggle({ label, checked, onChange }: {
  label: L10n;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const { t } = useI18n();
  return <label className="flex min-w-0 items-center gap-2 text-xs text-ink-2">
    <input type="checkbox" className="accent-accent" checked={checked}
      onChange={(event) => onChange(event.target.checked)} />
    {t(label)}
  </label>;
}

export default function Settings({ settings, onSettings, font, onFont, resolution, onResolution, fontName, paperName, onFontFile, onPaperFile }: {
  settings: HandwritingSettings;
  onSettings: (settings: HandwritingSettings) => void;
  font: FontChoice;
  onFont: (font: FontChoice) => void;
  resolution: Resolution;
  onResolution: (resolution: Resolution) => void;
  fontName?: string;
  paperName?: string;
  onFontFile: (file: File) => void;
  onPaperFile: (file: File) => void;
}) {
  const { t } = useI18n();
  function change<Key extends keyof HandwritingSettings>(key: Key, value: HandwritingSettings[Key]) {
    const next = { ...settings, [key]: value };
    if (key === 'rotation' || key === 'inkFade') next.variation = true;
    onSettings(next);
  }
  const photo = settings.size === 'photo' && !settings.customSize;
  const grid = settings.lines === 'grid';
  const density = grid ? Math.round(380 / settings.gridColumns) / 2 : Math.round(settings.linePitch * 8.5 / 9 * 2) / 2;
  const dimensions = [
    ['top', { zh: '上边距', en: 'Top margin' }],
    ['right', { zh: '右边距', en: 'Right margin' }],
    ['bottom', { zh: '下边距', en: 'Bottom margin' }],
    ['left', { zh: '左边距', en: 'Left margin' }],
  ] as const;
  return <Panel title={t({ zh: '文稿设置', en: 'Page settings' })}
    actions={<Button size="sm" variant="ghost" onClick={() => {
      onSettings(blueInkPreset);
      onFont('apple');
      onResolution('1');
    }}><RotateCcw size={14} aria-hidden="true" />{t({ zh: '恢复默认', en: 'Reset' })}</Button>}>
    <div className="grid grid-cols-2 gap-3 pb-4">
      <Button size="sm" onClick={() => { onSettings(blueInkPreset); onFont('apple'); onResolution('1'); }}>
        {t({ zh: '白纸蓝墨', en: 'Blue on white' })}
      </Button>
      <Button size="sm" onClick={() => { onSettings(defaultSettings); onFont('auto'); onResolution('3'); }}>
        {t({ zh: '米色信纸', en: 'Ivory stationery' })}
      </Button>
      <Menu label={{ zh: '手写字体', en: 'Handwriting font' }} value={font} options={fontOptions} onChange={onFont} />
      {(photo || grid) ? <Toggle label={{ zh: '智能适配', en: 'Auto fit' }} checked={settings.autoFit} onChange={v => change('autoFit', v)} /> :
        <NumberField label={{ zh: '字号', en: 'Font size' }} min={10} max={64} step={0.5} value={settings.fontSize} onChange={(value) => change('fontSize', value)} />}
      {(photo || grid) && <label className="col-span-2 flex items-center gap-3 text-xs">
        {t({ zh: '字号', en: 'Font size' })}
        <input className="min-w-0 flex-1 accent-accent" type="range" min={5} max={30} step={0.5} disabled={settings.autoFit}
          value={settings.autoFit ? density : settings.fontSize * 3 / 8} onChange={e => change('fontSize', e.target.valueAsNumber * 8 / 3)} />
        <output>{settings.autoFit ? density : Number((settings.fontSize * 3 / 8).toFixed(1))}</output>
      </label>}
      {font === 'custom' && <div className="col-span-2"><FileField label={{ zh: '选择字体文件', en: 'Choose font file' }}
        accept=".ttf,.otf,.woff,.woff2" filename={fontName} onFile={onFontFile} /></div>}
      <details className="col-span-2" onToggle={e => {
        if (e.currentTarget.open) for (const f of Object.keys(fontOptions) as FontChoice[]) void loadHandwritingFont(f).catch(() => {});
      }}>
        <summary className="cursor-pointer text-xs text-accent">{t({ zh: '预览全部手写字体', en: 'Preview all fonts' })}</summary>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(Object.keys(fontOptions) as FontChoice[]).filter(f => f !== 'custom').map(f => <button type="button" key={f} aria-pressed={f === font}
            className="cursor-pointer rounded-lg border border-line p-2 text-left text-xs aria-pressed:border-accent" onClick={() => onFont(f)}>
            {t(fontOptions[f])}<span className="mt-2 block truncate text-xl" style={{ fontFamily: handwritingFamily(f) }}>春日记事 Abc</span>
          </button>)}
        </div>
      </details>
      <PaperMenu value={settings.paper} onChange={(value) => {
        if (value === 'transparent') onSettings({ ...settings, paper: value, lines: 'none', marginLine: false });
        else change('paper', value);
      }} />
      <Menu label={{ zh: '输出模式', en: 'Mode' }} value={settings.mode} options={{ photo: { zh: '实拍', en: 'Photo' }, print: { zh: '打印', en: 'Print' } }}
        onChange={(mode) => onSettings({ ...settings, mode, size: mode === 'photo' ? 'photo' : settings.size === 'photo' ? 'a4' : settings.size, customSize: false })} />
      {settings.mode === 'print' && <>
        <Menu label={{ zh: '打印精度', en: 'Print resolution' }} value={settings.dpi}
          options={{ '150': { zh: '150 DPI', en: '150 DPI' }, '300': { zh: '300 DPI', en: '300 DPI' }, '600': { zh: '600 DPI', en: '600 DPI' } }} onChange={v => change('dpi', v)} />
        <Toggle label={{ zh: '自定义纸张尺寸', en: 'Custom paper size' }} checked={settings.customSize} onChange={v => change('customSize', v)} />
        {settings.customSize && <>
          <NumberField label={{ zh: '宽度', en: 'Width' }} unit="mm" min={50} max={420} value={settings.widthMm} onChange={v => change('widthMm', v)} />
          <NumberField label={{ zh: '高度', en: 'Height' }} unit="mm" min={50} max={420} value={settings.heightMm} onChange={v => change('heightMm', v)} />
        </>}
      </>}
      {settings.mode === 'print' && !settings.customSize && <Menu label={{ zh: '纸张尺寸', en: 'Page size' }} value={settings.size} options={Object.fromEntries(Object.entries(sizes).filter(([key]) => key !== 'photo')) as typeof sizes} onChange={(value) => change('size', value)} />}
      {settings.paper === 'custom' && <div className="col-span-2"><FileField label={{ zh: '选择纸张图片', en: 'Choose paper image' }}
        accept="image/png,image/jpeg,image/webp" filename={paperName} onFile={onPaperFile} /></div>}
      {settings.paper === 'custom' && <div className="col-span-2">
        <Menu label={{ zh: '底图填充方式', en: 'Background image fit' }} value={settings.paperFit} options={backgroundFits} onChange={(value) => change('paperFit', value)} />
      </div>}
      <Menu label={{ zh: '纸面线条', en: 'Paper lines' }} value={settings.lines} options={lines} onChange={(value) => change('lines', value)} />
      <Color label={t({ zh: '墨色', en: 'Ink color' })} value={settings.ink} onChange={(value) => change('ink', value)} />
      {settings.lines !== 'none' && <>
        <Toggle label={{ zh: '隐藏实线', en: 'Hide lines' }} checked={settings.hideRules} onChange={v => change('hideRules', v)} />
        {!grid &&
        <Toggle label={{ zh: '线条保留页边距', en: 'Inset lines' }} checked={settings.insetRules} onChange={v => change('insetRules', v)} />}
        <Color label={t({ zh: '线条颜色', en: 'Rule color' })} value={settings.ruleColor} onChange={v => change('ruleColor', v)} />
        <NumberField label={{ zh: '线宽', en: 'Rule width' }} min={0.1} max={2} step={0.05} unit="mm" value={settings.ruleWidth} onChange={v => change('ruleWidth', v)} />
        {settings.lines === 'grid' && <>
          <NumberField label={{ zh: '垂直间距', en: 'Row gap' }} min={0} max={20} step={0.1} unit="mm" value={settings.ruleGap} onChange={v => change('ruleGap', v)} />
          <label className="col-span-2 text-xs">{t({ zh: '行字数', en: 'Characters per row' })} · {settings.gridColumns}
            <input className="mt-2 block w-full accent-accent" type="range" min={8} max={36} value={settings.gridColumns} onChange={e => change('gridColumns', e.target.valueAsNumber)} />
          </label>
        </>}
      </>}
    </div>
    <section className="space-y-3 border-t border-line py-4">
      <h3 className="text-sm font-medium">{t({ zh: '特殊效果', en: 'Special effects' })}</h3>
      <EffectPicker value={settings.specialEffect} onChange={(value) => change('specialEffect', value)} />
      {settings.specialEffect && <label className="block text-xs">{t({ zh: '效果强度', en: 'Intensity' })} · {settings.textureStrength}%
        <input type="range" className="mt-2 block w-full accent-accent" value={settings.textureStrength} onChange={e => change('textureStrength', e.target.valueAsNumber)} />
      </label>}
    </section>
    <Realism settings={settings} update={onSettings} />
    <Section title={{ zh: '排版与间距', en: 'Layout and spacing' }}>
      <Toggle label={{ zh: '粗体', en: 'Bold' }} checked={settings.bold} onChange={v => change('bold', v)} />
      <Menu label={{ zh: '文字对齐', en: 'Text alignment' }} value={settings.alignment} options={alignments} onChange={(value) => change('alignment', value)} />
      <NumberField label={{ zh: '单字旋转', en: 'Rotation' }} min={0} max={10} unit="°" value={settings.rotation} onChange={v => change('rotation', v)} />
      <NumberField label={{ zh: '墨色变化', en: 'Ink variation' }} min={0} max={100} unit="%" value={settings.inkFade} onChange={v => change('inkFade', v)} />
      {photo && !grid && <>
        {([
          ['linePitch', { zh: '行距', en: 'Line pitch' }, 3, 30, .1, 'mm'],
          ['tracking', { zh: '字距', en: 'Tracking' }, -2, 20, .5, 'px'],
        ] as const).map(([key, label, min, max, step, unit]) =>
          <label key={key} className="col-span-2 text-xs">{t(label)} · {settings[key]} {unit}
            <input type="range" className="mt-2 block w-full accent-accent" min={min} max={max} step={step} value={settings[key]}
              onChange={e => change(key, e.target.valueAsNumber)} />
          </label>)}
      </>}
      {!photo && !grid && <>
      <NumberField label={{ zh: '行间距', en: 'Line spacing' }} min={5} max={56} value={settings.lineSpacing} onChange={(value) => change('lineSpacing', value)} />
      <NumberField label={{ zh: '字间距', en: 'Letter spacing' }} min={-5} max={40} step={0.1} value={settings.letterSpacing} onChange={(value) => change('letterSpacing', value)} />
      <NumberField label={{ zh: '词间距', en: 'Word spacing' }} min={0} max={100} value={settings.wordSpacing} onChange={(value) => change('wordSpacing', value)} />
      </>}
      <NumberField label={{ zh: '文字垂直偏移', en: 'Baseline offset' }} min={-15} max={100} step={0.5} value={settings.baselineOffset} onChange={(value) => change('baselineOffset', value)} />
      <NumberField label={{ zh: '水平偏移', en: 'Horizontal offset' }} min={-100} max={100} step={0.5} value={settings.horizontalOffset} onChange={v => change('horizontalOffset', v)} />
      {!grid && !photo && <>
      <NumberField label={{ zh: '每行汉字数（0 自动）', en: 'CJK columns (0 auto)' }} unit="" min={0} max={100} value={settings.columns} onChange={v => change('columns', v)} />
      <Button size="sm" variant="ghost" onClick={() => onSettings({ ...settings, columns: 0, horizontalOffset: 0, baselineOffset: 0, letterSpacing: 0, ruleGap: 0,
        lineSpacing: Math.max(5, Math.round(settings.fontSize * 0.45)) })}>{t({ zh: '自动适配行距', en: 'Auto-fit spacing' })}</Button>
      </>}
    </Section>
    <Section title={{ zh: '页边距', en: 'Page margins' }}>
      {dimensions.map(([key, label]) => <NumberField key={key} label={label} min={0} max={175} value={settings[key]} onChange={(value) => change(key, value)} />)}
      <div className="col-span-2"><Toggle label={{ zh: '显示左边距线', en: 'Show left margin line' }} checked={settings.marginLine} onChange={(value) => change('marginLine', value)} /></div>
    </Section>
    <Section title={{ zh: '效果与分辨率', en: 'Effects and resolution' }}>
      <Menu label={{ zh: '纸面效果', en: 'Paper effect' }} value={settings.effect} options={effects} onChange={(value) => change('effect', value)} />
      {settings.mode === 'photo' && <Choice label={t({ zh: '输出分辨率', en: 'Output resolution' })}
        options={(['0.8', '1', '2', '3', '4'] as const).map((value) => [value, t(resolutions[value])])}
        value={resolution} onChange={onResolution} />}
    </Section>

  </Panel>;
}
