import { useEffect, useId, useRef, useState } from 'react';
import { Download, RotateCcw, SlidersHorizontal, Stamp as StampIcon } from 'lucide-react';
import { ToolkitTabs } from '@/components/tool/ToolkitTabs';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { useToolkitMode } from '@/hooks/useToolkitMode';
import { useI18n } from '@/i18n/I18nProvider';
import { downloadBlob } from '@/lib/download';
import {loadImage} from './handwriting/render'
import { drawStamp, glyphs, type LayerId, type Stamp, type TextLayer } from './stamp/render';
import { presets, quickStamp, quickStyles } from './stamp/presets';
import './stamp/stamp.css';

const layers = {
  main: { zh: '主文字', en: 'Main text' },
  secondary: { zh: '副文字', en: 'Secondary text' },
  center: { zh: '中心内容', en: 'Center content' },
  bottom: { zh: '底部文字', en: 'Bottom text' },
  code: { zh: '编号', en: 'Serial number' },
};

const marks = {
  check: { zh: '圆形对勾', en: 'Circle check' },
  star: { zh: '圆形星标', en: 'Circle star' },
  shield: { zh: '盾形对勾', en: 'Shield check' },
};

const seamParts = {
  whole: { zh: '完整印章', en: 'Full stamp' },
  left: { zh: '左半边', en: 'Left half' },
  right: { zh: '右半边', en: 'Right half' },
};

const shapes = {
  round: { zh: '圆形', en: 'Circle' },
  oval: { zh: '椭圆', en: 'Oval' },
  square: { zh: '方形', en: 'Square' },
  rectangle: { zh: '长方形', en: 'Rectangle' },
  strip: { zh: '扁长条', en: 'Narrow rectangle' },
  diamond: { zh: '菱形', en: 'Diamond' },
};

function StampPreview({ value, pixels = 400 }: { value: Stamp; pixels?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) drawStamp(ctx, value, pixels);
  }, [value, pixels]);
  return <canvas ref={canvas} width={pixels} height={pixels} className="block aspect-square h-auto w-full" aria-hidden="true" />;
}

function Range({ label, value, min = 0, max, step = 1, onChange }: {
  label: string; value: number; min?: number; max: number; step?: number; onChange: (value: number) => void;
}) {
  return <label className="block min-w-0 space-y-1">
    <span className="flex justify-between gap-2 text-xs text-ink-2">
      <span>{label}</span><span aria-hidden="true" className="font-mono tabular-nums text-ink-3">{value}</span>
    </span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(event.target.valueAsNumber)}
      className="block h-5 w-full accent-[var(--accent)]" />
  </label>;
}

function TextSettings({ value, onChange, symbol }: { value: TextLayer; symbol: boolean; onChange: (change: Partial<TextLayer>) => void }) {
  const { t } = useI18n();
  return <div className="space-y-3 pt-3">
    {!symbol && <Select aria-label={t({ zh: '字体', en: 'Typeface' })} wrapperClassName="w-full" size="sm" value={value.font}
      onChange={(event) => onChange({ font: event.target.value as TextLayer['font'] })}>
      <option value="serif">{t({ zh: '宋体', en: 'Serif' })}</option>
      <option value="sans">{t({ zh: '黑体', en: 'Sans-serif' })}</option>
      <option value="brush">{t({ zh: '楷体', en: 'Brush' })}</option>
    </Select>}
    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
      <Range label={t(symbol ? { zh: '图案大小', en: 'Symbol size' } : { zh: '字号', en: 'Font size' })} min={6} max={72} value={value.size} onChange={(size) => onChange({ size })} />
      {!symbol && <Range label={t({ zh: '字距', en: 'Letter spacing' })} max={14} value={value.spacing} onChange={(spacing) => onChange({ spacing })} />}
      <Range label={t({ zh: '左右位置', en: 'Horizontal offset' })} min={-32} max={32} value={value.x} onChange={(x) => onChange({ x })} />
      <Range label={t({ zh: '上下位置', en: 'Vertical offset' })} min={-32} max={32} value={value.y} onChange={(y) => onChange({ y })} />
    </div>
    {!symbol && <Checkbox checked={value.bold} onChange={(bold) => onChange({ bold })} label={t({ zh: '加粗', en: 'Bold' })} />}
  </div>;
}

export default function StampGeneratorTool() {
  const { t, locale } = useI18n();
  const [mode, setMode] = useToolkitMode(['quick', 'custom'] as const, 'quick');
  const [text, setText] = useState(() => t({ zh: '山川入印', en: 'INK' }));
  const [styleIndex, setStyleIndex] = useState(0);
  const [presetId, setPresetId] = useState(presets[0].id);
  const [custom, setCustom] = useState(() => presets[0].create(locale));
  const [activeLayer, setActiveLayer] = useState<LayerId>('main');
  const [pixels, setPixels] = useState(1024);
  const [error, setError] = useState('');
  const presetLabelId = useId();
  const quickInputId = useId();
  const quickHintId = useId();
  const quickText = text.trim();
  const count = glyphs(quickText).length;
  const validQuick = count >= 1 && count <= 4;
  const quick = mode === 'quick';
  const current = quick ? quickStamp(validQuick ? quickText : '', quickStyles[styleIndex].style) : custom;
  const selectedPreset = presets.find((item) => item.id === presetId) ?? presets[0];
  const fieldLabels = { ...layers, ...selectedPreset.fields };
  const fieldKeys = (Object.keys(layers) as LayerId[]).filter((key) =>
    (custom.layout !== 'name-grid' || key !== 'code') && (!custom.mark || key !== 'center'));
  const layerLabels = custom.mark
    ? { ...fieldLabels, center: { zh: '图案', en: 'Symbol' } }
    : fieldLabels;
  const adjustableKeys = custom.mark ? [...fieldKeys, 'center' as const] : fieldKeys;
  const hasContent = current.mark || fieldKeys.some((key) => current[key].text.trim());

  const updateLayer = (key: LayerId, value: Partial<TextLayer>) =>
    setCustom((current) => ({ ...current, [key]: { ...current[key], ...value } }));
  const updateStamp = (value: Partial<Stamp>) => setCustom((current) => ({ ...current, ...value }));

  const selectPreset = (id: string) => {
    const preset = presets.find((item) => item.id === id);
    if (!preset) return;
    setCustom(preset.create(locale));
    setPresetId(id);
    setActiveLayer('main');
    setError('');
  };

  const exportPng = () => {
    setError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = pixels;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      drawStamp(ctx, current, pixels);
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(quick ? `stamp-${pixels}.png` : `stamp-${presetId}-${pixels}.png`, blob);
        else setError(t({ zh: 'PNG 生成失败，请重试。', en: 'PNG export failed. Please try again.' }));
      }, 'image/png');
    } catch {
      setError(t({ zh: 'PNG 生成失败，请重试。', en: 'PNG export failed. Please try again.' }));
    }
  };

  return <div className="space-y-4">
    <p className="text-sm text-ink-2">{t({zh:'本工具生成的印章仅供学习与界面测试，严禁用于伪造公章或任何非法用途。',en:'For learning and interface tests only. Forgery of official seals and any unlawful use are prohibited.'})}</p>
    <ToolkitTabs value={mode} onChange={(next) => { setError(''); setMode(next); }}
      ariaLabel={t({ zh: '印章生成模式', en: 'Stamp generator mode' })}
      options={[
        { value: 'quick', label: t({ zh: '一键篆印', en: 'Quick seal' }), icon: <StampIcon className="size-4" aria-hidden="true" /> },
        { value: 'custom', label: t({ zh: '自定义印章', en: 'Custom seal' }), icon: <SlidersHorizontal className="size-4" aria-hidden="true" /> },
      ]} />
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,1fr)]">
      {quick ? <Panel title={t({ zh: '文字与样式', en: 'Text and style' })} bodyClassName="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor={quickInputId} className="block text-sm font-medium text-ink">{t({ zh: '印章文字', en: 'Seal text' })}</label>
          <Input id={quickInputId} value={text} onChange={(event) => setText(event.target.value)} maxLength={64}
            aria-describedby={quickHintId} aria-invalid={!validQuick} />
          <p id={quickHintId} className="text-xs text-ink-3">{t({ zh: '输入 1–4 个字符，选择一个样式。', en: 'Enter 1–4 characters, then choose a style.' })}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-4">
          {quickStyles.map(({ name, style }, index) => (
            <button type="button" key={t(name)} aria-pressed={index === styleIndex} onClick={() => setStyleIndex(index)}
              className="stamp-style flex min-w-0 flex-col items-center rounded-xl border p-2 text-xs transition-colors">
              <div className="w-full max-w-24">
                <StampPreview value={quickStamp(validQuick ? quickText : '印', style)} pixels={160} />
              </div>
              <span className="pb-1.5 text-center">{t(name)}</span>
            </button>
          ))}
        </div>
      </Panel> : <div className="space-y-4">
        <Panel title={t({ zh: '模板与外观', en: 'Template and appearance' })} bodyClassName="space-y-4"
          actions={<Button size="sm" variant="ghost" onClick={() => selectPreset(presetId)}>
            <RotateCcw className="size-3.5" aria-hidden="true" />{t({ zh: '重置模板', en: 'Reset template' })}
          </Button>}>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <label id={presetLabelId} className="text-xs text-ink-2">{t({ zh: '印章模板', en: 'Seal template' })}</label>
              <Select value={presetId} onChange={(event) => selectPreset(event.target.value)} aria-labelledby={presetLabelId} wrapperClassName="w-full">
                {presets.map(({ id, name }) => <option key={id} value={id}>{t(name)}</option>)}
              </Select>
            </div>
            <Select aria-label={t({ zh: '印章形状', en: 'Seal shape' })} value={custom.shape} wrapperClassName="w-full"
              onChange={(event) => {
                const shape = event.target.value as Stamp['shape'];
                const layout = selectedPreset.create(locale).layout;
                const curved = layout === 'arc' || layout === 'rows' || layout === 'script';
                updateStamp({ shape, layout: curved && shape !== 'oval' && shape !== 'round' ? 'stack' : layout });
                setActiveLayer('main');
              }}>
              {Object.entries(shapes).map(([id, name]) => <option key={id} value={id}>{t(name)}</option>)}
            </Select>
            <label className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 text-sm text-ink">
              {t({ zh: '颜色', en: 'Ink color' })}
              <input type="color" value={custom.color} onChange={(event) => updateStamp({ color: event.target.value })}
                className="size-7 cursor-pointer bg-transparent" />
            </label>
          </div>
          {custom.layout==='arc'&&<div className="space-y-3 text-sm">
            <label><input type="checkbox" checked={!!custom.bilingual} onChange={e=>updateStamp({bilingual:e.target.checked,inner:e.target.checked?2:0})}/> {t({zh:'中英文双圈（上弧英文大写，下弧中文）',en:'Double ring (English above, Chinese below)'})}</label>
            <div className="flex flex-wrap gap-2"><Button size="sm" onClick={()=>updateStamp({logo:undefined,mark:undefined,center:{...custom.center,text:'★'}})}>★</Button>
            <Button size="sm" onClick={()=>updateStamp({logo:undefined,mark:undefined,center:{...custom.center,text:''}})}>{t({zh:'自定义中心字符',en:'Custom center text'})}</Button>
            <Button size="sm" onClick={()=>updateLayer('code',{text:Array.from(crypto.getRandomValues(new Uint8Array(13)),n=>n%10).join('')})}>{t({zh:'生成 13 位测试编号',en:'13-digit test serial'})}</Button></div>
            <label>{t({zh:'中心图案',en:'Center image'})}<input className="block w-full min-w-0 text-xs" type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{const f=e.target.files?.[0];if(f)try{updateStamp({logo:await loadImage(f),mark:undefined})}catch{setError(t({zh:'图片无法读取',en:'Cannot read image'}))}}}/></label>
          </div>}
          {custom.seam && <Select aria-label={t({ zh: '骑缝导出范围', en: 'Seam export area' })}
            value={custom.seam} wrapperClassName="w-full"
            onChange={(event) => updateStamp({ seam: event.target.value as Stamp['seam'] })}>
            {Object.entries(seamParts).map(([id, name]) => <option key={id} value={id}>{t(name)}</option>)}
          </Select>}
          {custom.mark && custom.mark !== 'fingerprint' && <Select
            aria-label={t({ zh: '认证标志', en: 'Certification mark' })}
            value={custom.mark} wrapperClassName="w-full"
            onChange={(event) => updateStamp({ mark: event.target.value as Stamp['mark'] })}>
            {Object.entries(marks).map(([id, name]) => <option key={id} value={id}>{t(name)}</option>)}
          </Select>}
          <div className="grid grid-cols-2 gap-3">
            <Range label={t({ zh: '外框粗细', en: 'Outer border' })} max={10} step={0.5} value={custom.outer} onChange={(outer) => updateStamp({ outer })} />
            <Range label={t({ zh: '内框粗细', en: 'Inner border' })} max={8} step={0.5} value={custom.inner} onChange={(inner) => updateStamp({ inner })} />
            <Range label={t({ zh: '做旧强度', en: 'Aging intensity' })} max={100} value={custom.aging} onChange={(aging) => updateStamp({ aging })} />
          </div>
        </Panel>
        <Panel title={t({ zh: '印章文字', en: 'Seal lettering' })} bodyClassName="space-y-3">
          {fieldKeys.map((key) =>
            <label key={key} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2 text-sm text-ink-2">
              <span>{t(fieldLabels[key])}</span>
              <Input size="sm" dir="auto" type={selectedPreset.date === key ? 'date' : 'text'}
                value={custom[key].text} maxLength={key === 'code' ? 32 : 64}
                onChange={(event) => updateLayer(key, { text: event.target.value })} />
            </label>
          )}
          <details className="rounded-lg border border-line bg-surface px-3 py-2.5">
            <summary className="cursor-pointer text-sm text-ink">{t({ zh: '字体与排版', en: 'Typeface and placement' })}</summary>
            <Select value={activeLayer} onChange={(event) => setActiveLayer(event.target.value as LayerId)}
              aria-label={t({ zh: '要调整的文字', en: 'Text layer to adjust' })} wrapperClassName="mt-3 w-full" size="sm">
              {adjustableKeys.map((key) => <option key={key} value={key}>{t(layerLabels[key])}</option>)}
            </Select>
            <TextSettings symbol={activeLayer === 'center' && Boolean(custom.mark)} value={custom[activeLayer]} onChange={(value) => updateLayer(activeLayer, value)} />
          </details>
        </Panel>
      </div>}
      <Panel title={t({ zh: '实时预览', en: 'Live preview' })} className="xl:sticky xl:top-4"
        bodyClassName="space-y-4" footer={<span className="text-xs text-ink-3">{t({
          zh: '透明背景 · 在浏览器本地生成',
          en: 'Transparent background · Rendered locally in your browser',
        })}</span>}>
        <div className="stamp-board grid min-h-64 place-items-center rounded-xl border border-line p-3"
          role="img" aria-label={t({ zh: '当前印章效果', en: 'Current stamp preview' })}>
          <div className="w-full max-w-80"><StampPreview value={current} /></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select aria-label={t({ zh: '导出尺寸', en: 'Export size' })} value={pixels}
            onChange={(event) => setPixels(Number(event.target.value))}>
            {[256, 512, 1024, 2048].map((size) => <option key={size} value={size}>{size} × {size} px</option>)}
          </Select>
          <Button className="min-w-36 flex-1" onClick={exportPng} disabled={quick ? !validQuick : !hasContent}>
            <Download className="size-4" aria-hidden="true" />{t({ zh: '下载 PNG', en: 'Download PNG' })}
          </Button>
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      </Panel>
    </div>
  </div>;
}
