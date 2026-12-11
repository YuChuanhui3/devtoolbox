import { useDeferredValue, useEffect, useState } from 'react';
import { useHref, useLocation, useSearchParams } from 'react-router-dom';
import { CopyButton, DownloadButton } from '@/components/tool/ToolActions';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { downloadBlob } from '@/lib/download';
import { fontNames, layouts, renderFont, type Layout } from './text-ascii/figlet';
import { artColor, filterArt, filters, type Filter } from './text-ascii/filters';

const maxInput = 256;
const pageSize = 12;
const layoutLabels = [
  ['全宽', 'Full width'], ['紧排', 'Fitted'], ['按规则重叠', 'Controlled smushing'],
  ['通用重叠', 'Universal smushing'], ['字体默认', 'Font default'],
] as const;

type Settings = {
  input: string;
  horizontalLayout: Layout;
  verticalLayout: Layout;
  width: string;
  limitWidth: boolean;
  whitespaceBreak: boolean;
};

function ArtPreview({ text, filter }: { text: string; filter: Filter }) {
  return (
    <pre tabIndex={0} className="code-scroll min-h-20 max-h-96 overflow-auto rounded-md bg-surface-2 p-3 text-left font-mono text-xs leading-none text-ink">
      {artColor(filter, 0, 0)
        ? text.split('\n').map((row, y) => <span key={y}>{Array.from(row, (glyph, x) =>
          glyph === ' ' ? ' ' : <span key={x} style={{ color: artColor(filter, y, x) }}>{glyph}</span>)}{'\n'}</span>)
        : text}
    </pre>
  );
}

function FontPreview({ font, settings, filter, onSelect }: {
  font: string;
  settings: Settings;
  filter: Filter;
  onSelect?: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [result, setResult] = useState<Awaited<ReturnType<typeof renderFont>>>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setResult(undefined);
    setFailed(false);
    const width = settings.limitWidth ? Math.max(20, Math.min(500, Number(settings.width) || 80)) : 0;
    void renderFont(font, settings.input, { ...settings, width }).then(
      (value) => { if (active) setResult(value); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [font, settings]);

  const art = filterArt(result?.text ?? '', filter);
  const savePng = async () => {
    try {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      const rows = art.split('\n').map((row) => Array.from(row));
      const font = '16px monospace';
      context.font = font;
      const cell = context.measureText('M').width;
      canvas.width = Math.ceil(Math.max(...rows.map((row) => row.length)) * cell + 32);
      canvas.height = rows.length * 18 + 32;
      if (canvas.width > 8192 || canvas.height > 8192 || canvas.width * canvas.height > 24_000_000) {
        toast.error(t({ zh: '图片尺寸过大，请缩短文本或减小最大宽度。', en: 'The image is too large. Shorten the text or reduce the maximum width.' }));
        return;
      }
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.font = font;
      context.textBaseline = 'top';
      rows.forEach((row, y) => {
        row.forEach((glyph, x) => {
          if (glyph === ' ') return;
          context.fillStyle = artColor(filter, y, x) ?? '#172032';
          context.fillText(glyph, 16 + x * cell, 16 + y * 18);
        });
      });
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
      if (!blob) throw new Error('PNG unavailable');
      downloadBlob('text-art.png', blob);
    } catch {
      toast.error(t({ zh: '无法保存 PNG。', en: 'Could not save PNG.' }));
    }
  };

  return <Panel title={font} bodyClassName="space-y-3"
    actions={onSelect && <Button size="sm" variant="secondary" onClick={onSelect}>{t({ zh: '使用字体', en: 'Use font' })}</Button>}
    footer={!onSelect && art && <div className="flex flex-wrap gap-2">
      <CopyButton text={art} />
      <DownloadButton filename="text-art.txt" content={art} label={{ zh: '下载 TXT', en: 'Download TXT' }} />
      <Button size="sm" variant="secondary" onClick={() => void savePng()}>{t({ zh: '下载 PNG', en: 'Download PNG' })}</Button>
    </div>}>
    {failed ? <p role="alert" className="text-sm text-danger">{t({ zh: '无法生成此字体的字符画。', en: 'Could not render this font.' })}</p>
      : art ? <ArtPreview text={art} filter={filter} />
        : <p role="status" className="py-3 text-sm text-ink-3">{t(!settings.input
          ? { zh: '输入文字后即可预览。', en: 'Enter text to see a preview.' }
          : result ? { zh: '此字体没有可显示的字符。', en: 'This font has no glyphs for the input.' }
            : { zh: '正在生成预览…', en: 'Rendering preview…' })}</p>}
    {!onSelect && result?.comment && <details className="text-xs text-ink-3">
      <summary className="cursor-pointer">{t({ zh: '字体说明', en: 'Font information' })}</summary>
      <pre className="mt-2 whitespace-pre-wrap break-words">{result.comment}</pre>
    </details>}
  </Panel>;
}

export default function TextAsciiTool() {
  const { t } = useI18n();
  const [query] = useSearchParams();
  const { pathname } = useLocation();
  const [font, setFont] = useState(() => fontNames.find((name) => name === query.get('f')) ?? 'Isometric1');
  const [filter, setFilter] = useState<Filter>(() => Object.keys(filters).find((name) => name === query.get('x')) as Filter ?? 'none');
  const [settings, setSettings] = useState<Settings>(() => ({
    input: (query.get('t') ?? 'Hello').slice(0, maxInput),
    horizontalLayout: layouts[Number(query.get('h') ?? 4)] ?? 'default',
    verticalLayout: layouts[Number(query.get('v') ?? 4)] ?? 'default',
    width: String(Math.max(20, Math.min(500, Number(query.get('w')) || 80))),
    limitWidth: query.get('we') === 'true',
    whitespaceBreak: query.get('wb') !== 'false',
  }));
  const [search, setSearch] = useState('');
  const [all, setAll] = useState(() => query.get('p') === 'testall');
  const [page, setPage] = useState(0);
  const deferredSettings = useDeferredValue(settings);
  const matchingFonts = fontNames.filter((name) => name.toLowerCase().includes(search.trim().toLowerCase()));
  const options = matchingFonts.includes(font) ? matchingFonts : [font, ...matchingFonts];
  const pages = Math.max(1, Math.ceil(matchingFonts.length / pageSize));
  const change = <K extends keyof Settings,>(key: K, value: Settings[K]) => setSettings((prev) => ({ ...prev, [key]: value }));
  const share = useHref({ pathname, search: new URLSearchParams({
    mode: 'ascii', p: all ? 'testall' : 'display', f: font, t: settings.input, x: filter,
    h: String(layouts.indexOf(settings.horizontalLayout)), v: String(layouts.indexOf(settings.verticalLayout)),
    w: settings.width, we: String(settings.limitWidth), wb: String(settings.whitespaceBreak),
  }).toString() });

  const fieldClass = 'block min-w-0 space-y-1 text-sm';
  return <div className="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
    <Panel title={t({ zh: '文字与字体', en: 'Text and font' })} className="self-start" bodyClassName="space-y-4">
      <label className={fieldClass}>
        <span>{t({ zh: '输入文字', en: 'Input text' })}</span>
        <Textarea mono rows={4} maxLength={maxInput} value={settings.input} onChange={(event) => change('input', event.target.value)} />
      </label>
      <div className="space-y-2">
        <Input aria-label={t({ zh: '搜索字体', en: 'Search fonts' })} placeholder={t({ zh: '搜索字体', en: 'Search fonts' })}
          value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} />
        <Select aria-label={t({ zh: 'ASCII 字体', en: 'ASCII font' })} wrapperClassName="w-full"
          value={font} onChange={(event) => { setFont(event.target.value); setAll(false); }}>
          {options.map((name) => <option key={name} value={name}>{name}</option>)}
        </Select>
      </div>
      <label className={fieldClass}>
        <span>{t({ zh: '滤镜', en: 'Filter' })}</span>
        <Select wrapperClassName="w-full" value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
          {Object.entries(filters).map(([id, [zh, en]]) => <option key={id} value={id}>{t({ zh, en })}</option>)}
        </Select>
      </label>
      <details className="space-y-3 border-t border-line pt-3">
        <summary className="cursor-pointer text-sm">{t({ zh: '排版选项', en: 'Layout options' })}</summary>
        {(['horizontalLayout', 'verticalLayout'] as const).map((key) => <label className={fieldClass} key={key}>
          <span>{t(key === 'horizontalLayout' ? { zh: '水平排版', en: 'Horizontal layout' } : { zh: '垂直排版', en: 'Vertical layout' })}</span>
          <Select wrapperClassName="w-full" value={settings[key]} onChange={(event) => change(key, event.target.value as Layout)}>
            {layouts.map((value, index) => <option key={value} value={value}>{t({ zh: layoutLabels[index][0], en: layoutLabels[index][1] })}</option>)}
          </Select>
        </label>)}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={settings.limitWidth} onChange={(event) => change('limitWidth', event.target.checked)} />
          {t({ zh: '限制输出宽度', en: 'Limit output width' })}
        </label>
        {settings.limitWidth && <>
          <label className={fieldClass}>
            <span>{t({ zh: '最大宽度（20–500 字符）', en: 'Maximum width (20–500 characters)' })}</span>
            <Input type="number" min={20} max={500} value={settings.width} onChange={(event) => change('width', event.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={settings.whitespaceBreak} onChange={(event) => change('whitespaceBreak', event.target.checked)} />
            {t({ zh: '优先在空格处换行', en: 'Prefer wrapping at spaces' })}
          </label>
        </>}
      </details>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => { setAll(!all); setPage(0); }}>
          {t(all ? { zh: '返回单字体预览', en: 'Back to single font' } : { zh: '试览全部字体', en: 'Preview all fonts' })}
        </Button>
        <CopyButton text={new URL(share, window.location.href).href} label={{ zh: '复制分享链接', en: 'Copy share link' }} />
      </div>
    </Panel>
    {all ? <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-ink-3">{t({ zh: `${matchingFonts.length} 款字体`, en: `${matchingFonts.length} fonts` })}</span>
        {pages > 1 && <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>{t({ zh: '上一页', en: 'Previous' })}</Button>
          <span>{page + 1} / {pages}</span>
          <Button size="sm" variant="secondary" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>{t({ zh: '下一页', en: 'Next' })}</Button>
        </div>}
      </div>
      {matchingFonts.slice(page * pageSize, (page + 1) * pageSize).map((name) =>
        <FontPreview key={name} font={name} settings={deferredSettings} filter={filter} onSelect={() => { setFont(name); setAll(false); }} />)}
    </div> : <FontPreview key={font} font={font} settings={deferredSettings} filter={filter} />}
  </div>;
}
