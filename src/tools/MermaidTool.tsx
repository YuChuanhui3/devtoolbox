import { useMemo, useState } from 'react';
import { Columns2, Download, Eye, Pencil, SlidersHorizontal } from 'lucide-react';
import { MermaidFigure, useMermaidPreview } from '@/components/tool/MermaidPreview';
import { ActionBar, CopyButton, DownloadButton } from '@/components/tool/ToolActions';
import { InputPanel } from '@/components/tool/EditorPanels';
import { Input } from '@/components/ui/Input';
import { useToolContext } from '@/components/tool/ToolContext';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import { useToast } from '@/components/ui/Toast';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDraftAutosave } from '@/hooks/useDraftAutosave';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useI18n } from '@/i18n/I18nProvider';
import { downloadBlob, safeFilename } from '@/lib/download';
import { mermaidPng, type MermaidAppearance } from '@/lib/mermaid';
import { Choice, Color, Range } from './design-toolkit/DesignControls';

const templates = [
  { zh: '流程图', en: 'Flowchart', source: 'flowchart TD\n    A([Start]) --> B{Ready?}\n    B -->|Yes| C[Publish]\n    B -->|No| D[Revise]\n    D --> B\n    C --> E([Done])' },
  { zh: '时序图', en: 'Sequence', source: 'sequenceDiagram\n    actor User\n    participant App\n    User->>App: Request\n    App-->>User: Response' },
  { zh: '状态图', en: 'State', source: 'stateDiagram-v2\n    [*] --> Draft\n    Draft --> Review\n    Review --> Published\n    Review --> Draft\n    Published --> [*]' },
  { zh: '实体关系图', en: 'Entity relationship', source: 'erDiagram\n    CUSTOMER ||--o{ ORDER : places\n    ORDER ||--|{ ITEM : contains' },
  { zh: '类图', en: 'Class', source: 'classDiagram\n    Document <|-- Article\n    class Document {\n        +String title\n        +save()\n    }' },
  { zh: '甘特图', en: 'Gantt', source: 'gantt\n    title Project timeline\n    dateFormat YYYY-MM-DD\n    section Release\n    Design :a1, 2026-01-05, 3d\n    Build :after a1, 7d' },
  { zh: '思维导图', en: 'Mind map', source: 'mindmap\n    root((Project))\n        Design\n            Sketch\n            Prototype\n        Build\n            Test\n            Ship' },
];
type Mode = 'edit' | 'split' | 'preview';
const defaultPalette = { primaryColor: '#eff6ff', primaryBorderColor: '#2563eb', primaryTextColor: '#0f172a', lineColor: '#334155' };
const defaultAppearance = { theme: 'default' as MermaidAppearance['theme'], fontSize: 16, background: '#ffffff', transparent: true, palette: defaultPalette };
const sourceLabel = { zh: 'Mermaid 源码', en: 'Mermaid source' };

export default function MermaidTool() {
  const { t } = useI18n();
  const toast = useToast();
  const context = useToolContext();
  const [source, setSource] = useState(context?.initialInput || templates[0].source);
  const [mode, setMode] = useState<Mode>('split');
  const [template, setTemplate] = useState('');
  const [zoom, setZoom] = useState(100);
  const [appearance, setAppearance] = useState(defaultAppearance);
  const [showSettings, setShowSettings] = useState(false);
  const [filename, setFilename] = useState('diagram');
  const [pngScale, setPngScale] = useState(2);
  const [exporting, setExporting] = useState(false);
  const mobile = useMediaQuery('(max-width: 1023px)');
  const view = mobile && mode === 'split' ? 'edit' : mode;
  const debounced = useDebouncedValue(source, 260);
  const renderOptions = useMemo<MermaidAppearance>(() => ({
    theme: appearance.theme,
    fontSize: appearance.fontSize,
    background: appearance.transparent ? null : appearance.background,
    ...(appearance.theme === 'base' && { palette: appearance.palette }),
  }), [appearance]);
  const state = useMermaidPreview(debounced, renderOptions);
  let longestFence = 2;
  for (const match of source.matchAll(/`{3,}/g)) longestFence = Math.max(longestFence, match[0].length);
  const markdownFence = String.fromCharCode(96).repeat(longestFence + 1);
  const name = safeFilename(filename, 'diagram');
  const diagram = debounced === source ? state.result?.diagram : undefined;
  const { markDirty } = useDraftAutosave(() => source || null, [source], () => setSource(''));
  const updateSource = (value: string) => {
    markDirty();
    setSource(value);
    setTemplate('');
  };
  const exportPng = async () => {
    if (!diagram) return;
    setExporting(true);
    try {
      downloadBlob(`${name}.png`, await mermaidPng(diagram, pngScale));
    } catch {
      toast.error(t({ zh: 'PNG 导出失败，可下载 SVG。', en: 'PNG export failed. You can download the SVG.' }));
    } finally {
      setExporting(false);
    }
  };

  return <div className="space-y-4">
    <ActionBar>
      <div className="w-full max-w-55">
        <Choice label={t({ zh: '示例模板', en: 'Example templates' })} value={template}
          options={templates.map(({ zh, en }, index) => [String(index), t({ zh, en })])}
          onChange={(value) => { updateSource(templates[Number(value)].source); setTemplate(value); }} />
      </div>
      <Segmented<Mode> value={view} onChange={setMode}
        ariaLabel={t({ zh: '编辑器视图', en: 'Editor view' })}
        options={[
          { value: 'edit', label: t({ zh: '编辑', en: 'Edit' }), icon: <Pencil size={14} /> },
          ...(!mobile ? [{ value: 'split' as const, label: t({ zh: '分栏', en: 'Split' }), icon: <Columns2 size={14} /> }] : []),
          { value: 'preview', label: t({ zh: '预览', en: 'Preview' }), icon: <Eye size={14} /> },
        ]} />
      <Button size="sm" className="ml-auto" aria-expanded={showSettings} onClick={() => setShowSettings(!showSettings)}>
        <SlidersHorizontal className="size-3.5" aria-hidden="true" />
        {t({ zh: '外观与导出', en: 'Appearance and export' })}
      </Button>
    </ActionBar>
    {showSettings && <Panel title={t({ zh: '外观与导出', en: 'Appearance and export' })}
      actions={<Button size="sm" variant="ghost" onClick={() => { setAppearance(defaultAppearance); setPngScale(2); setFilename('diagram'); setZoom(100); }}>
        {t({ zh: '恢复默认', en: 'Reset' })}
      </Button>}
      bodyClassName="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Choice label={t({ zh: '主题', en: 'Theme' })} value={appearance.theme} options={[
        ['default', t({ zh: '默认', en: 'Default' })], ['dark', t({ zh: '深色', en: 'Dark' })],
        ['forest', t({ zh: '森林', en: 'Forest' })], ['neutral', t({ zh: '中性', en: 'Neutral' })],
        ['base', t({ zh: '自定义配色', en: 'Custom palette' })],
      ]} onChange={(theme) => setAppearance({ ...appearance, theme })} />
      <Range label={t({ zh: '字号', en: 'Font size' })} value={appearance.fontSize} min={10} max={32} unit="px"
        onChange={(fontSize) => setAppearance({ ...appearance, fontSize })} />
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs font-medium text-ink-2">
          <input type="checkbox" className="accent-accent" checked={appearance.transparent}
            onChange={(event) => setAppearance({ ...appearance, transparent: event.target.checked })} />
          {t({ zh: '透明导出背景', en: 'Transparent export background' })}
        </label>
        {!appearance.transparent && <Color label={t({ zh: '背景颜色', en: 'Background color' })} value={appearance.background}
          onChange={(background) => setAppearance({ ...appearance, background })} />}
      </div>
      {appearance.theme === 'base' && ([
        ['primaryColor', '节点填充', 'Node fill'], ['primaryBorderColor', '节点描边', 'Node border'],
        ['primaryTextColor', '节点文字', 'Node text'], ['lineColor', '连线颜色', 'Line color'],
      ] as const).map(([key, zh, en]) => <Color key={key} label={t({ zh, en })} value={appearance.palette[key]}
        onChange={(value) => setAppearance({ ...appearance, palette: { ...appearance.palette, [key]: value } })} />)}
      <Choice label={t({ zh: 'PNG 导出倍率', en: 'PNG scale' })} value={String(pngScale)} options={['1', '2', '3', '4'].map((scale) => [scale, `${scale}×`])}
        onChange={(scale) => setPngScale(Number(scale))} />
      <label className="block space-y-1 text-xs font-medium text-ink-2">
        <span>{t({ zh: '文件名', en: 'Filename' })}</span>
        <Input mono size="sm" value={filename} maxLength={80} onChange={(event) => setFilename(event.target.value)} />
      </label>
    </Panel>}
    <ActionBar>
      <CopyButton text={source} label={{ zh: '复制源码', en: 'Copy source' }} />
      <CopyButton text={source.trim() ? `${markdownFence}mermaid\n${source}\n${markdownFence}` : ''} label={{ zh: '复制 Markdown 代码块', en: 'Copy Markdown block' }} />
      <div className="flex flex-wrap gap-2 sm:ml-auto">
        <DownloadButton filename={`${name}.mmd`} content={source} label={{ zh: '下载 MMD', en: 'Download MMD' }} />
        <DownloadButton filename={`${name}.svg`} content={diagram?.svg} mime="image/svg+xml" label={{ zh: '下载 SVG', en: 'Download SVG' }} />
        <Button size="sm" disabled={!diagram || exporting} onClick={() => void exportPng()}>
          <Download className="size-3.5" aria-hidden="true" />
          {t({ zh: '下载 PNG', en: 'Download PNG' })}
        </Button>
      </div>
    </ActionBar>
    <div className={`grid min-w-0 gap-4 ${view === 'split' ? 'grid-cols-2' : ''}`}>
      {view !== 'preview' && <InputPanel label={sourceLabel} value={source} onChange={updateSource} showLineNumbers minHeight={380} />}
      {view !== 'edit' && <Panel title={t({ zh: '实时预览', en: 'Live preview' })} noPadding
        footer={<Range label={t({ zh: '预览缩放', en: 'Preview zoom' })} value={zoom} min={25} max={250} unit="%" onChange={setZoom} />}>
        <div className="code-scroll flex max-h-[65vh] min-h-80 items-start overflow-auto bg-surface-2 p-4">
          <div className="flex min-h-72 min-w-0 flex-1 items-start justify-start rounded-md border border-line p-4"
            style={{ backgroundColor: renderOptions.background ?? (appearance.theme === 'dark' ? '#111827' : '#ffffff') }}>
            <MermaidFigure state={state} zoom={zoom} paper={false} />
          </div>
        </div>
      </Panel>}
    </div>
  </div>;
}
