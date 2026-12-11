import { type ReactNode, useEffect, useId, useRef } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/i18n/I18nProvider';
import type { L10n } from '@/i18n/locale';
import { Choice, Color, clamp } from '../design-toolkit/DesignControls';
import EffectPicker from './EffectPicker';
import { fontOptions, type FontChoice } from './fonts';
import { fillPaper, paperPresets, type PaperStyle } from './paper';
import { defaultSettings, type HandwritingSettings } from './render';

export type Resolution = '0.8' | '1' | '2' | '3' | '4';
type Options<T extends string> = Record<T, L10n>;

const papers = Object.keys(paperPresets) as PaperStyle[];
const backgroundFits: Options<HandwritingSettings['paperFit']> = {
  cover: { zh: '铺满并裁切', en: 'Fill and crop' },
  contain: { zh: '完整显示', en: 'Fit entire image' },
  stretch: { zh: '拉伸铺满', en: 'Stretch to page' },
};
const sizes: Options<HandwritingSettings['size']> = {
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

function NumberField({ label, value, onChange, min, max, step = 1 }: {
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
      <span aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-ink-3">px</span>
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
    onSettings({ ...settings, [key]: value });
  }
  const dimensions = [
    ['top', { zh: '上边距', en: 'Top margin' }],
    ['right', { zh: '右边距', en: 'Right margin' }],
    ['bottom', { zh: '下边距', en: 'Bottom margin' }],
    ['left', { zh: '左边距', en: 'Left margin' }],
  ] as const;
  return <Panel title={t({ zh: '文稿设置', en: 'Page settings' })}
    actions={<Button size="sm" variant="ghost" onClick={() => {
      onSettings(defaultSettings);
      onFont('auto');
      onResolution('3');
    }}><RotateCcw size={14} aria-hidden="true" />{t({ zh: '恢复默认', en: 'Reset' })}</Button>}>
    <div className="grid grid-cols-2 gap-3 pb-4">
      <Menu label={{ zh: '手写字体', en: 'Handwriting font' }} value={font} options={fontOptions} onChange={onFont} />
      <NumberField label={{ zh: '字号', en: 'Font size' }} min={10} max={64} step={0.5} value={settings.fontSize} onChange={(value) => change('fontSize', value)} />
      {font === 'custom' && <div className="col-span-2"><FileField label={{ zh: '选择字体文件', en: 'Choose font file' }}
        accept=".ttf,.otf,.woff,.woff2" filename={fontName} onFile={onFontFile} /></div>}
      <PaperMenu value={settings.paper} onChange={(value) => {
        if (value === 'transparent') onSettings({ ...settings, paper: value, lines: 'none', marginLine: false });
        else change('paper', value);
      }} />
      <Menu label={{ zh: '纸张尺寸', en: 'Page size' }} value={settings.size} options={sizes} onChange={(value) => change('size', value)} />
      {settings.paper === 'custom' && <div className="col-span-2"><FileField label={{ zh: '选择纸张图片', en: 'Choose paper image' }}
        accept="image/png,image/jpeg,image/webp" filename={paperName} onFile={onPaperFile} /></div>}
      {settings.paper === 'custom' && <div className="col-span-2">
        <Menu label={{ zh: '底图填充方式', en: 'Background image fit' }} value={settings.paperFit} options={backgroundFits} onChange={(value) => change('paperFit', value)} />
      </div>}
      <Menu label={{ zh: '纸面线条', en: 'Paper lines' }} value={settings.lines} options={lines} onChange={(value) => change('lines', value)} />
      <Color label={t({ zh: '墨色', en: 'Ink color' })} value={settings.ink} onChange={(value) => change('ink', value)} />
    </div>
    <Section title={{ zh: '排版与间距', en: 'Layout and spacing' }}>
      <Menu label={{ zh: '文字对齐', en: 'Text alignment' }} value={settings.alignment} options={alignments} onChange={(value) => change('alignment', value)} />
      <NumberField label={{ zh: '行间距', en: 'Line spacing' }} min={5} max={56} value={settings.lineSpacing} onChange={(value) => change('lineSpacing', value)} />
      <NumberField label={{ zh: '字间距', en: 'Letter spacing' }} min={-5} max={40} step={0.1} value={settings.letterSpacing} onChange={(value) => change('letterSpacing', value)} />
      <NumberField label={{ zh: '词间距', en: 'Word spacing' }} min={0} max={100} value={settings.wordSpacing} onChange={(value) => change('wordSpacing', value)} />
      <NumberField label={{ zh: '文字垂直偏移', en: 'Baseline offset' }} min={-12} max={100} value={settings.baselineOffset} onChange={(value) => change('baselineOffset', value)} />
      <Toggle label={{ zh: '模拟手写起伏', en: 'Vary the handwriting baseline' }} checked={settings.variation} onChange={(value) => change('variation', value)} />
    </Section>
    <Section title={{ zh: '页边距', en: 'Page margins' }}>
      {dimensions.map(([key, label]) => <NumberField key={key} label={label} min={0} max={175} value={settings[key]} onChange={(value) => change(key, value)} />)}
      <div className="col-span-2"><Toggle label={{ zh: '显示左边距线', en: 'Show left margin line' }} checked={settings.marginLine} onChange={(value) => change('marginLine', value)} /></div>
    </Section>
    <Section title={{ zh: '效果与分辨率', en: 'Effects and resolution' }}>
      <Menu label={{ zh: '纸面效果', en: 'Paper effect' }} value={settings.effect} options={effects} onChange={(value) => change('effect', value)} />
      <Choice label={t({ zh: '输出分辨率', en: 'Output resolution' })}
        options={(['0.8', '1', '2', '3', '4'] as const).map((value) => [value, t(resolutions[value])])}
        value={resolution} onChange={onResolution} />
    </Section>
    <Section title={{ zh: '特殊效果', en: 'Special effects' }}>
      <div className="col-span-2">
        <EffectPicker value={settings.specialEffect} onChange={(value) => change('specialEffect', value)} />
      </div>
    </Section>
  </Panel>;
}
