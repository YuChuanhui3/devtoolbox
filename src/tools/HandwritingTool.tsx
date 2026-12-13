import PhotoPanel from './handwriting/PhotoPanel'
import {ToolkitTabs} from '@/components/tool/ToolkitTabs'
import {useToolkitMode} from '@/hooks/useToolkitMode'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Download, FileImage, FileText, Maximize2, PenLine, Trash2 } from 'lucide-react';
import { ToolAlert } from '@/components/tool/ToolAlert';
import { useToolContext } from '@/components/tool/ToolContext';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Panel } from '@/components/ui/Panel';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDraftAutosave } from '@/hooks/useDraftAutosave';
import { useI18n } from '@/i18n/I18nProvider';
import type { L10n } from '@/i18n/locale';
import { downloadBlob } from '@/lib/download';
import { handwritingFamily, loadHandwritingFont, type FontChoice } from './handwriting/fonts';
import { textureOptions, loadTexture, type PaperTexture } from './handwriting/effects';
import { withPrintDensity } from './handwriting/print';
import { LivePaper } from './handwriting/LivePaper';
import OutputPreview, { type OutputPage } from './handwriting/OutputPreview';
import Settings, { type Resolution } from './handwriting/Settings';
import Sketch from './handwriting/Sketch';
import {
  blueInkPreset, encodeCanvas, loadImage, makeManuscript, maxPages, maxSourceLength, sheetSize, paintSheet, type Diagram, type Manuscript,
} from './handwriting/render';

const sample = {
  zh: '给未来的自己\n\n今天的风有一点凉。下班路上，我绕去河边看了看。水面很慢，桥上的灯一盏一盏亮起来。\n\n如果以后忘了今天做过什么，就记住这一小段路吧。\n\nP.S. 记得带一件外套。',
  en: 'To my future self\n\nThe air felt cooler today, so I took the long way home along the river. The water was still, and the lights on the bridge came on one by one.\n\nIf you forget what you did today, remember this little stretch of road.\n\nP.S. Bring a jacket next time.',
};
const outputLimit = 60;
type FontState = 'loading' | 'ready' | 'failed';

function Preview({ manuscript, page, onPage, loading, resolution, action }: {
  manuscript: Manuscript | null;
  page: number;
  onPage: (page: number) => void;
  loading: boolean;
  resolution: Resolution;
  action: ReactNode;
}) {
  const { t } = useI18n();
  const pageCount = manuscript?.sheets.length ?? 0;
  const index = Math.max(0, Math.min(page, pageCount - 1));
  return <Panel title={t({ zh: '纸张预览', en: 'Page preview' })} actions={action} noPadding
    footer={manuscript && <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs text-ink-3">{manuscript?.settings.mode === 'print' ? manuscript.settings.dpi + ' DPI' : t({ zh: `导出倍率 ${resolution}×`, en: `${resolution}× export` })}</span>
      <div className="flex items-center gap-1">
        {pageCount > 1 && <Button size="sm" variant="ghost" aria-label={t({ zh: '上一页', en: 'Previous page' })}
          className="px-2" disabled={index === 0} onClick={() => onPage(index - 1)}><ChevronLeft size={16} aria-hidden="true" /></Button>}
        <span aria-live="polite" className="text-xs tabular-nums text-ink-2">{index + 1} / {pageCount}</span>
        {pageCount > 1 && <Button size="sm" variant="ghost" aria-label={t({ zh: '下一页', en: 'Next page' })}
          className="px-2" disabled={index + 1 === pageCount} onClick={() => onPage(index + 1)}><ChevronRight size={16} aria-hidden="true" /></Button>}
      </div>
    </div>}>
    <div className="flex min-h-68 items-center justify-center bg-surface-2 p-4 sm:p-6" aria-busy={loading}>
      {manuscript ? <LivePaper manuscript={manuscript} index={index}
        label={t({ zh: `手写文稿预览，第 ${index + 1} 页，共 ${pageCount} 页`, en: `Handwriting preview, page ${index + 1} of ${pageCount}` })} /> :
        <p className="text-sm text-ink-3" role="status">{loading
          ? t({ zh: '正在加载手写字体…', en: 'Loading handwriting fonts…' })
          : t({ zh: '暂无预览', en: 'No preview available' })}</p>}
    </div>
  </Panel>;
}

export default function HandwritingTool() {
  const { t } = useI18n();
  const context = useToolContext();
  const [text, setText] = useState(() => (context?.initialInput || t(sample)).slice(0, maxSourceLength));
  const [settings, setSettings] = useState(blueInkPreset);
  const textureOption = settings.specialEffect ? textureOptions[settings.specialEffect.group][settings.specialEffect.variant] : undefined;
  const [texture, setTexture] = useState<PaperTexture>();
  const [failedTexture, setFailedTexture] = useState<typeof textureOption>();
  const selectedTexture = texture && texture.option === textureOption ? texture : null;
  const missingTexture = Boolean(textureOption && !selectedTexture);
  const texturePending = missingTexture && failedTexture !== textureOption;
  const [font, setFont] = useState<FontChoice>('apple');
  const [fontLoad, setFontLoad] = useState<{ choice: FontChoice; state: FontState }>({ choice: 'apple', state: 'loading' });
  const fontState = fontLoad.choice === font ? fontLoad.state : 'loading';
  const [customFont, setCustomFont] = useState<{ face: FontFace; name: string }>();
  const [background, setBackground] = useState<{ image: HTMLImageElement; name: string }>();
  const [loadingFont, setLoadingFont] = useState(false);
  const [loadingImage, setLoadingImage] = useState(false);
  const [resolution, setResolution] = useState<Resolution>('1');
  const [sketchOpen, setSketchOpen] = useState(false);
  const [diagram, setDiagram] = useState<Diagram | null>(null);
  const [previewPage, setPreviewPage] = useState(0);
  const [output, setOutput] = useState<OutputPage[]>([]);
  const nextPageId = useRef(1);
  const [previewOutputId, setPreviewOutputId] = useState<number>();
  const closeOutput = useCallback(() => setPreviewOutputId(undefined), []);
  const previewOutputIndex = output.findIndex((page) => page.id === previewOutputId);
  const [generating, setGenerating] = useState(false);
  const [savingPdf, setSavingPdf] = useState(false);
  const [error, setError] = useState<L10n>();
  const debouncedText = useDebouncedValue(text, 140);
  const { markDirty } = useDraftAutosave(() => text || null, [text], () => setText(''));

  useEffect(() => {
    let active = true;
    void loadHandwritingFont(font).then(() => {
      if (active) setFontLoad({ choice: font, state: 'ready' });
    }).catch(() => {
      if (active) setFontLoad({ choice: font, state: 'failed' });
    });
    return () => { active = false; };
  }, [font]);

  useEffect(() => {
    if (!textureOption) return;
    let active = true;
    setFailedTexture(undefined);
    void loadTexture(textureOption).then((result) => {
      if (active) setTexture(result);
    }).catch(() => {
      if (active) setFailedTexture(textureOption);
    });
    return () => { active = false; };
  }, [textureOption]);

  // Register the custom face before measuring it for the first time.
  const [registeredFont, setRegisteredFont] = useState<FontFace>();
  useEffect(() => {
    if (!customFont) return;
    document.fonts.add(customFont.face);
    setRegisteredFont(customFont.face);
    return () => { document.fonts.delete(customFont.face); };
  }, [customFont]);

  const pending = fontState === 'loading' || loadingFont || loadingImage || texturePending || customFont?.face !== registeredFont;
  const family = handwritingFamily(font, registeredFont);
  const manuscript = useMemo(() => {
    if (fontState === 'loading' || typeof document === 'undefined') return null;
    return makeManuscript(debouncedText, settings, family, background?.image ?? null, diagram, selectedTexture);
  }, [fontState, family, debouncedText, settings, background, diagram, selectedTexture]);

  function editText(value: string) {
    markDirty();
    setText(value);
    setPreviewPage(0);
  }

  const wordInput = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  async function importWord(file: File) {
    setReading(true);
    setError(undefined);
    try {
      if (file.size > 20 * 1024 ** 2) throw Error('Too large');
      const { readDocument } = await import('./handwriting/document');
      const body = readDocument(new Uint8Array(await file.arrayBuffer()));
      if (!body.trim()) throw Error('Empty');
      if (body.length > maxSourceLength) {
        setError({ zh: '文档超出 24000 字符，请拆分后导入。', en: 'Split the document into parts of up to 24,000 characters.' });
      } else editText(body);
    } catch {
      setError({ zh: '无法读取正文，请选择 20 MB 以内、包含文字的未加密 .docx 文件。', en: 'Choose an unencrypted .docx containing text, up to 20 MB.' });
    } finally {
      setReading(false);
    }
  }

  async function importFont(file: File) {
    if (loadingFont) return;
    setLoadingFont(true);
    setError(undefined);
    try {
      if (file.size > 20 * 1024 ** 2) throw new Error('Font exceeds 20 MB');
      const family = `Handwriting-Custom-${Date.now()}`;
      const face = await new FontFace(family, await file.arrayBuffer()).load();
      setCustomFont({ face, name: file.name });
      setFont('custom');
    } catch {
      setError({ zh: '无法读取字体。请选择不超过 20 MB 的 TTF、OTF、WOFF 或 WOFF2 文件。', en: 'Could not read this font. Choose a TTF, OTF, WOFF, or WOFF2 file up to 20 MB.' });
    } finally {
      setLoadingFont(false);
    }
  }

  async function importPaper(file: File) {
    if (loadingImage) return;
    setLoadingImage(true);
    setError(undefined);
    try {
      const image = await loadImage(file);
      setBackground({ image, name: file.name });
      setSettings((current) => ({ ...current, paper: 'custom' }));
    } catch {
      setError({ zh: '无法读取纸张图片。请选择不超过 20 MB 的 PNG、JPG 或 WebP 文件。', en: 'Could not read the paper image. Choose a PNG, JPG, or WebP file up to 20 MB.' });
    } finally {
      setLoadingImage(false);
    }
  }

  async function generate() {
    if (!manuscript || generating || pending || missingTexture || text !== debouncedText) return;
    if (output.length + manuscript.sheets.length > outputLimit) {
      setError({ zh: `输出区最多保留 ${outputLimit} 页，请先清理已有图片。`, en: `The output area holds up to ${outputLimit} pages. Clear it before generating more.` });
      return;
    }
    setGenerating(true);
    setError(undefined);
    const canvas = document.createElement('canvas');
    const pages: OutputPage[] = [];
    try {
      for (const [index] of manuscript.sheets.entries()) {
        const size = sheetSize(manuscript.settings);
        const thumbnailDensity = Math.max(3, Math.min(4, window.devicePixelRatio));
        paintSheet(canvas, manuscript, index, 148 * thumbnailDensity / size.height);
        const thumbnail = canvas.toDataURL('image/png');
        const dpi = settings.mode === 'print' ? Number(settings.dpi) : undefined;
        paintSheet(canvas, manuscript, index, Number(resolution), dpi);
        const encoded = await encodeCanvas(canvas);
        const png = dpi ? await withPrintDensity(encoded, dpi) : encoded;
        pages.push({ id: nextPageId.current++, thumbnail, png, width: canvas.width, height: canvas.height, size: size.points });
      }
      setOutput((current) => [...current, ...pages]);
    } catch {
      setError({ zh: '生成图片失败。请调低输出分辨率后重试。', en: 'Could not generate the images. Try a lower output resolution.' });
    } finally {
      canvas.width = 0;
      canvas.height = 0;
      setGenerating(false);
    }
  }

  async function savePdf() {
    if (!output.length || savingPdf) return;
    setSavingPdf(true);
    setError(undefined);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      for (const page of output) {
        const sheet = pdf.addPage([...page.size]);
        const image = await pdf.embedPng(await page.png.arrayBuffer());
        await image.embed();
        sheet.drawImage(image, { x: 0, y: 0, width: sheet.getWidth(), height: sheet.getHeight() });
      }
      const bytes = await pdf.save();
      downloadBlob('handwriting.pdf', new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }));
    } catch {
      setError({ zh: '导出 PDF 失败，请重试。', en: 'Could not export the PDF. Try again.' });
    } finally {
      setSavingPdf(false);
    }
  }

  function moveOutput(id: number, offset: -1 | 1) {
    setOutput((pages) => {
      const from = pages.findIndex((page) => page.id === id);
      const to = from + offset;
      if (from === -1 || to < 0 || to >= pages.length) return pages;
      const ordered = [...pages];
      [ordered[from], ordered[to]] = [ordered[to], ordered[from]];
      return ordered;
    });
  }

  const missingAsset = (settings.paper === 'custom' && !background) || (font === 'custom' && !registeredFont);
  const [workflow,switchWorkflow]=useToolkitMode(['quick','overlay','replace','advanced'] as const,'quick')
  const pageLimit = !manuscript && !pending;
  return <div className="space-y-4">
    <ToolkitTabs value={workflow} onChange={switchWorkflow} ariaLabel={t({zh:'手写模式',en:'Handwriting mode'})} options={[
      {value:'quick',label:t({zh:'快速转换',en:'Quick'})},{value:'overlay',label:t({zh:'照片叠加',en:'Photo overlay'})},{value:'replace',label:t({zh:'字体替换',en:'Replace lettering'})},{value:'advanced',label:t({zh:'高级排版',en:'Advanced'})}]}/>
    {(workflow==='overlay'||workflow==='replace')&&<PhotoPanel key={workflow} manuscript={manuscript} page={previewPage} replace={workflow==='replace'}/>}
    {workflow==='advanced'&&<div className="flex flex-wrap gap-4">{(['jitter','rotation','inkFade','stroke'] as const).map((key,i)=><label key={key} className="grid text-sm">{t({zh:['字距与基线抖动','单字旋转','墨色变化','笔画变化'][i],en:['Spacing and baseline jitter','Rotation','Ink variation','Stroke variation'][i]})} · {settings[key]}<input type="range" min={0} max={key==='rotation'?2:30} step={key==='rotation'?0.1:1} value={settings[key]} onChange={e=>{const v=+e.target.value;setSettings(s=>({...s,variation:true,[key]:v}))}}/></label>)}</div>}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <div className="min-w-0 space-y-4">
        <Panel title={<label htmlFor="handwriting-text">{t({ zh: '文稿正文', en: 'Document text' })}</label>}
          actions={<>
            <input hidden type="file" accept=".docx" ref={wordInput} onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void importWord(file);
            }} />
            <Button size="sm" variant="ghost" disabled={reading} onClick={() => wordInput.current?.click()}>{t({ zh: '导入 Word 正文', en: 'Import DOCX text' })}</Button>
            <Button size="sm" variant="ghost" disabled={reading} onClick={() => editText(t(sample))}>{t({ zh: '载入示例', en: 'Load example' })}</Button>
            <Button size="sm" variant="ghost" disabled={reading || !text} onClick={() => editText('')}>{t({ zh: '清空正文', en: 'Clear text' })}</Button>
          </>}>
          <div className="space-y-2">
            <Textarea disabled={reading} id="handwriting-text" value={text} maxLength={maxSourceLength}
              className="block min-h-64" onChange={(event) => editText(event.target.value)}
              placeholder={t({ zh: '输入或粘贴文字…', en: 'Type or paste text…' })} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs tabular-nums text-ink-3">{text.length} / {maxSourceLength}</span>
              <Button size="sm" variant="ghost" aria-expanded={sketchOpen} onClick={() => setSketchOpen(!sketchOpen)}>
                <PenLine size={14} aria-hidden="true" />{t({ zh: '绘图', en: 'Sketch' })}
              </Button>
            </div>
            {sketchOpen && <Sketch ink={settings.ink} diagram={diagram} onChange={setDiagram} />}
            {!sketchOpen && diagram && <p className="text-xs text-ink-3">{t({ zh: '已附加绘图', en: 'Sketch attached' })}</p>}
          </div>
        </Panel>
        <Settings settings={settings} onSettings={setSettings} font={font} onFont={setFont} resolution={resolution} onResolution={setResolution}
          fontName={customFont?.name} paperName={background?.name} onFontFile={importFont} onPaperFile={importPaper} />
      </div>
      <div className="min-w-0 space-y-3 lg:sticky lg:top-16">
        <Preview manuscript={manuscript} page={previewPage} onPage={setPreviewPage} loading={pending} resolution={resolution}
          action={<Button size="sm" variant="primary" onClick={generate}
            disabled={!manuscript || generating || pending || missingTexture || missingAsset || (!text.trim() && !diagram) || text !== debouncedText}>
            <FileImage size={15} aria-hidden="true" />
            {generating ? t({ zh: '正在生成…', en: 'Generating…' }) : t({ zh: '生成图片', en: 'Generate images' })}
          </Button>} />
        {textureOption && failedTexture === textureOption && <ToolAlert tone="warning"
          title={{ zh: '纸面贴图加载失败，请重新选择效果。', en: 'The paper texture could not load. Select it again to retry.' }} />}
        {fontState === 'failed' && <ToolAlert tone="warning" title={{ zh: '内置字体加载失败，预览已使用系统字体。', en: 'Built-in fonts failed to load. The preview uses system fonts.' }} />}
        {pageLimit && <ToolAlert tone="warning" title={{ zh: `请检查纸张尺寸和页边距。单次最多生成 ${maxPages} 页。请缩短正文或调整排版。`, en: `Check paper size and margins. A document can contain up to ${maxPages} pages. Shorten the text or adjust the layout.` }} />}
        {error && <ToolAlert tone="error" title={error} />}
      </div>
    </div>
    <Panel title={t({ zh: '输出图片', en: 'Generated pages' })}
      actions={<>
        <Button size="sm" onClick={savePdf} disabled={!output.length || savingPdf || generating}>
          <FileText size={15} aria-hidden="true" />
          {savingPdf ? t({ zh: '正在导出…', en: 'Exporting…' }) : t({ zh: '下载全部为 PDF', en: 'Download all as PDF' })}
        </Button>
        <Button size="sm" variant="ghost" disabled={!output.length || generating || savingPdf} onClick={() => {
          setOutput([]);
          setError(undefined);
        }}><Trash2 size={14} aria-hidden="true" />{t({ zh: '清空输出', en: 'Clear output' })}</Button>
      </>}>
      {output.length ? <ol className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,8.5rem),1fr))] gap-3" aria-live="polite">
        {output.map((page, index) => {
          const label = t({ zh: `第 ${index + 1} 页`, en: `Page ${index + 1}` });
          return <li key={page.id} className="min-w-0 rounded-md border border-line bg-surface-2 p-2">
            <button type="button" onClick={() => setPreviewOutputId(page.id)}
              aria-label={t({ zh: `查看${label}原图`, en: `View ${label} original` })}
              className="group relative block w-full cursor-zoom-in rounded-sm focus-visible:outline-2 focus-visible:outline-accent">
              <img src={page.thumbnail} alt={t({ zh: `输出第 ${index + 1} 页`, en: `Generated page ${index + 1}` })}
                loading="lazy" className="mx-auto h-37 w-full object-contain" />
              <Maximize2 size={15} aria-hidden="true" className="absolute right-1 bottom-1 rounded-sm bg-surface text-ink opacity-80 group-hover:opacity-100" />
            </button>
            <Button size="sm" className="mt-2 w-full" onClick={() => downloadBlob(`handwriting-${index + 1}.png`, page.png)}>
              <Download size={14} aria-hidden="true" />{t({ zh: `第 ${index + 1} 页 PNG`, en: `Page ${index + 1} PNG` })}
            </Button>
            <div className="mt-1 flex items-center justify-between">
              <div className="flex items-center">
                <Button size="sm" variant="ghost" className="px-2" disabled={index === 0 || savingPdf}
                  aria-label={t({ zh: `前移${label}`, en: `Move ${label} earlier` })} onClick={() => moveOutput(page.id, -1)}>
                  <ArrowLeft size={14} aria-hidden="true" />
                </Button>
                <Button size="sm" variant="ghost" className="px-2" disabled={index === output.length - 1 || savingPdf}
                  aria-label={t({ zh: `后移${label}`, en: `Move ${label} later` })} onClick={() => moveOutput(page.id, 1)}>
                  <ArrowRight size={14} aria-hidden="true" />
                </Button>
              </div>
              <Button size="sm" variant="ghost" className="px-2" disabled={savingPdf}
                aria-label={t({ zh: `删除${label}`, en: `Remove ${label}` })}
                onClick={() => setOutput((pages) => pages.filter((item) => item.id !== page.id))}>
                <Trash2 size={14} aria-hidden="true" />
              </Button>
            </div>
          </li>;
        })}
      </ol> : <p className="text-sm text-ink-3">{t({ zh: '生成后的图片会保留在这里，可逐页下载或合并为 PDF。', en: 'Generated pages appear here for individual PNG downloads or a combined PDF.' })}</p>}
    </Panel>
    {previewOutputIndex >= 0 && <OutputPreview key={previewOutputId} page={output[previewOutputIndex]}
      number={previewOutputIndex + 1} onClose={closeOutput} />}
  </div>;
}
