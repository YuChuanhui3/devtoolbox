import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Eraser, FileScan, ImagePlus, Pencil, Settings2, Sparkles } from 'lucide-react';
import { ActionBar } from '@/components/tool/ToolActions';
import { useToolContext } from '@/components/tool/ToolContext';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDraftAutosave } from '@/hooks/useDraftAutosave';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/cn';
import { Choice, Range } from './design-toolkit/DesignControls';
import CloudPanels, { type WorkspaceMode } from './latex/CloudPanels';
import FormulaOutput from './latex/FormulaOutput';
import SourceEditor from './latex/SourceEditor';
import type { MathfieldElement } from './latex/mathfield';
import { defaultPackages, optionalPackages, renderFormula, type LatexPackage } from './latex/render';
import { examples, maxSourceLength, normalizeLatex, palette, type Numbering } from './latex/source';

const VisualEditor = lazy(() => import('./latex/VisualEditor'));
const storageKey = 'devtoolbox-latex-preferences';
const defaults = {
  wrap: true, syntax: true, autocomplete: true, split: true, fit: true,
  zoom: 100, fontSize: 16, scale: 2,
  numbering: 'none' as Numbering,
  packages: defaultPackages,
};

function loadPreferences(): typeof defaults {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (!data || typeof data !== 'object') return defaults;
    const values = { ...defaults };
    for (const key of ['wrap', 'syntax', 'autocomplete', 'split', 'fit'] as const) {
      if (typeof data[key] === 'boolean') values[key] = data[key];
    }
    for (const [key, min, max] of [['zoom', 50, 200], ['fontSize', 12, 28], ['scale', 1, 4]] as const) {
      if (Number.isInteger(data[key]) && data[key] >= min && data[key] <= max) values[key] = data[key];
    }
    if (['none', 'ams', 'all'].includes(data.numbering)) values.numbering = data.numbering;
    if (Array.isArray(data.packages)) values.packages = optionalPackages.filter((item) => data.packages.includes(item));
    return values;
  } catch {
    return defaults;
  }
}

const inputLabel = { zh: '公式编辑', en: 'Formula editor' };
const settingToggles = [
  ['syntax', '语法高亮', 'Syntax highlighting'], ['autocomplete', '命令建议', 'Command suggestions'],
  ['wrap', '源码自动换行', 'Wrap source'], ['split', '宽屏左右分栏', 'Split view on wide screens'],
  ['fit', '长公式适应预览宽度', 'Fit long formulas to preview'],
] as const;

export default function LatexTool() {
  const { t } = useI18n();
  const context = useToolContext();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const navigate = useNavigate();
  const shared = new URLSearchParams(location.hash.slice(1)).get('formula') ?? params.get('formula');
  const [source, setSource] = useState(() => (shared ?? (context?.initialInput || examples[0].source)).slice(0, maxSourceLength));
  const [editorMode, setEditorMode] = useState<'source' | 'visual'>('source');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState(loadPreferences);
  const [symbolGroup, setSymbolGroup] = useState(0);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const mathfield = useRef<MathfieldElement | null>(null);
  const debouncedSource = useDebouncedValue(source, 160);
  const requestedMode = params.get('mode');
  const mode = requestedMode === 'image' || requestedMode === 'pdf' || requestedMode === 'assistant' ? requestedMode : 'editor';
  const { markDirty } = useDraftAutosave(() => source || null, [source], () => { if (shared === null) setSource(''); });

  useEffect(() => {
    if (shared !== null) setSource(shared.slice(0, maxSourceLength));
  }, [shared]);

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch { /* Preferences remain available in memory. */ }
  }, [settings]);

  const rendering = useMemo(() => {
    if (!normalizeLatex(debouncedSource)) return {};
    try {
      return { formula: renderFormula(debouncedSource, { numbering: settings.numbering, packages: settings.packages }) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, [debouncedSource, settings.numbering, settings.packages]);

  function setMode(next: WorkspaceMode) {
    if (next === 'editor') params.delete('mode');
    else params.set('mode', next);
    navigate({ pathname: location.pathname, search: params.toString(), hash: location.hash }, { replace: true });
  }

  function updateSource(value: string, openEditor = false) {
    if (value.length > maxSourceLength) return false;
    markDirty();
    setSource(value);
    if (shared !== null || openEditor) {
      const copy = new URLSearchParams(location.search);
      copy.delete('formula');
      if (openEditor) copy.delete('mode');
      navigate({ pathname: location.pathname, search: copy.toString() }, { replace: true });
    }
    return true;
  }

  function applyFormula(value: string) {
    if (!updateSource(value, true)) return false;
    setEditorMode('source');
    return true;
  }

  function insertSymbol(template: string) {
    const [before, after = ''] = template.split('│');
    if (editorMode === 'visual') {
      const field = mathfield.current;
      if (!field) return;
      field.focus();
      field.insert(template.replace('│', '#?'), { selectionMode: 'placeholder' });
      const value = field.getValue('latex-without-placeholders');
      if (!updateSource(value)) field.value = source;
      return;
    }
    const input = textarea.current;
    if (!input) return;
    const { selectionStart: start, selectionEnd: end } = input;
    const prefix = source.slice(0, start);
    const selected = source.slice(start, end);
    const suffix = source.slice(end);
    const hasSlot = template.includes('│');
    const separator = !hasSlot && /\\[a-zA-Z]+$/.test(before) && /^[A-Za-z]/.test(suffix) ? ' ' : '';
    const value = prefix + before + (hasSlot ? selected : '') + after + separator + suffix;
    if (!updateSource(value)) return;
    const caret = prefix.length + before.length + (selected.length && hasSlot ? selected.length + after.length : 0) + separator.length;
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(caret, caret);
    });
  }

  const setPackage = (name: LatexPackage, enabled: boolean) => setSettings({
    ...settings, packages: enabled ? [...settings.packages, name] : settings.packages.filter((item) => item !== name),
  });

  return <div className="min-w-0 space-y-4">
    <ActionBar>
      <Segmented<WorkspaceMode> value={mode} onChange={setMode} ariaLabel={t({ zh: '公式工具', en: 'Formula tools' })} options={[
        { value: 'editor', label: t(inputLabel), icon: <Pencil size={14} /> },
        { value: 'image', label: t({ zh: '图片识别', en: 'Image OCR' }), icon: <ImagePlus size={14} /> },
        { value: 'pdf', label: t({ zh: 'PDF 识别', en: 'PDF OCR' }), icon: <FileScan size={14} /> },
        { value: 'assistant', label: t({ zh: 'AI 助手', en: 'AI assistant' }), icon: <Sparkles size={14} /> },
      ]} />
      {mode === 'editor' && <Button className="sm:ml-auto" size="sm" aria-expanded={settingsOpen} onClick={() => setSettingsOpen(!settingsOpen)}>
        <Settings2 size={16} aria-hidden="true" />
        {t({ zh: '编辑与预览设置', en: 'Editor and preview settings' })}
      </Button>}
    </ActionBar>
    <CloudPanels mode={mode} source={source} onApply={applyFormula} />
    {mode === 'editor' && <>
      {settingsOpen && <Panel title={t({ zh: '编辑与预览设置', en: 'Editor and preview settings' })}
        actions={<Button size="sm" variant="ghost" onClick={() => setSettings(defaults)}>{t({ zh: '恢复默认', en: 'Reset defaults' })}</Button>}
        bodyClassName="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <fieldset className="space-y-2">
          <legend className="mb-2 text-xs font-medium text-ink-2">{t({ zh: '编辑与布局', en: 'Editing and layout' })}</legend>
          {settingToggles.map(([key, zh, en]) => <label key={key} className="flex items-center gap-2 text-sm text-ink-2">
            <input type="checkbox" className="accent-accent" checked={settings[key]} onChange={(event) => setSettings({ ...settings, [key]: event.target.checked })} />
            {t({ zh, en })}
          </label>)}
        </fieldset>
        <div className="space-y-3">
          <Range label={t({ zh: '源码字号', en: 'Source font size' })} value={settings.fontSize} min={12} max={28} unit="px"
            onChange={(fontSize) => setSettings({ ...settings, fontSize })} />
          <Range label={t({ zh: '预览比例', en: 'Preview zoom' })} value={settings.zoom} min={50} max={200} unit="%"
            onChange={(zoom) => setSettings({ ...settings, zoom })} />
          <Choice label={t({ zh: '位图导出倍率', en: 'Raster export scale' })} value={String(settings.scale)}
            options={['1', '2', '3', '4'].map((scale) => [scale, scale + '×'])}
            onChange={(scale) => setSettings({ ...settings, scale: Number(scale) })} />
        </div>
        <div className="space-y-3">
          <Choice label={t({ zh: '公式编号', en: 'Equation numbering' })} value={settings.numbering}
            options={[[ 'none', t({ zh: '关闭', en: 'Off' }) ], [ 'ams', 'AMS' ], [ 'all', t({ zh: '全部', en: 'All' }) ]]}
            onChange={(numbering) => setSettings({ ...settings, numbering })} />
          <fieldset className="flex flex-wrap gap-x-3 gap-y-2">
            <legend className="mb-2 text-xs font-medium text-ink-2">{t({ zh: 'MathJax 扩展', en: 'MathJax extensions' })}</legend>
            {optionalPackages.map((name) => <label key={name} className="flex items-center gap-1.5 text-xs text-ink-2">
              <input type="checkbox" className="accent-accent" checked={settings.packages.includes(name)} onChange={(event) => setPackage(name, event.target.checked)} />
              {name}
            </label>)}
          </fieldset>
        </div>
      </Panel>}
      <div className={cn('grid min-w-0 gap-4', settings.split && 'lg:grid-cols-2')}>
        <Panel title={t(inputLabel)} actions={<Button size="sm" variant="ghost" disabled={!source} onClick={() => updateSource('')}>
          <Eraser size={14} aria-hidden="true" />
          {t({ zh: '清空', en: 'Clear' })}
        </Button>} bodyClassName="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <Segmented value={editorMode} onChange={setEditorMode} ariaLabel={t({ zh: '编辑方式', en: 'Editing mode' })}
              options={[
                { value: 'source', label: t({ zh: '源码', en: 'Source' }) },
                { value: 'visual', label: t({ zh: '可视化', en: 'Visual' }) },
              ]} />
            <Choice label={t({ zh: '加载示例', en: 'Load an example' })} value={String(examples.findIndex((example) => example.source === source))}
              options={[[ '-1', t({ zh: '选择公式', en: 'Choose a formula' }) ], ...examples.map((item, index): [string, string] => [String(index), t(item)])]}
              onChange={(id) => { const example = examples[Number(id)]; if (example) updateSource(example.source); }} />
          </div>
          <div className="space-y-2 rounded-md border border-line bg-surface-2 p-2.5">
            <label className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-2">
              {t({ zh: '插入符号', en: 'Insert a symbol' })}
              <select value={symbolGroup} onChange={(event) => setSymbolGroup(Number(event.target.value))}
                className="max-w-full rounded-md border border-line bg-surface px-2 py-1.5">
                {palette.map((group, index) => <option key={group.en} value={index}>{t(group)}</option>)}
              </select>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {palette[symbolGroup].symbols.map(([label, latex]) => <Button key={latex} size="sm" variant="secondary"
                className="min-w-9 px-2.5 font-mono" title={latex.replace('│', '')} aria-label={`${label} ${latex.replace('│', '')}`}
                onMouseDown={(event) => event.preventDefault()} onClick={() => insertSymbol(latex)}>{label}</Button>)}
            </div>
          </div>
          {editorMode === 'source' ? <SourceEditor input={textarea} source={source} onChange={updateSource}
            wrap={settings.wrap} syntax={settings.syntax} autocomplete={settings.autocomplete} fontSize={settings.fontSize} />
            : <Suspense fallback={<p className="min-h-45 p-3 text-sm text-ink-3" role="status">{t({ zh: '正在加载可视化编辑器…', en: 'Loading visual editor…' })}</p>}>
              <VisualEditor source={source} onChange={updateSource} fieldRef={mathfield} fontSize={settings.fontSize} />
            </Suspense>}
        </Panel>
        <FormulaOutput source={source} previewFormula={source.trim() ? rendering.formula : undefined}
          formula={debouncedSource === source ? rendering.formula : undefined}
          error={debouncedSource === source ? rendering.error ?? '' : ''} pending={debouncedSource !== source}
          fit={settings.fit} zoom={settings.zoom} scale={settings.scale} />
      </div>
    </>}
  </div>;
}
