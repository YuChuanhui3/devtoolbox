import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ActionBar, CopyButton } from '@/components/tool/ToolActions';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import { useI18n } from '@/i18n/I18nProvider';
import { useToast } from '@/components/ui/Toast';
import { downloadBlob } from '@/lib/download';
import { Choice } from '../design-toolkit/DesignControls';
import { formulaOmml, formulaWord, mathmlWithPrefix, rasterFormula, svgUrl } from './export';
import type { Formula } from './render';
import { sharedFormulaUrl } from './source';

type OutputMode = 'image' | 'code' | 'escape';
const codeFormats = [
  ['latex', 'LaTeX', 'LaTeX'], ['mathml', 'MathML', 'MathML'], ['mml-prefix', 'MathML (mml:)', 'MathML (mml:)'],
  ['m-prefix', 'MathML (m:)', 'MathML (m:)'], ['mathml-attr', 'MathML（带源文）', 'MathML with source'],
  ['omml', 'OMML', 'OMML'], ['svg', 'SVG 源码', 'SVG markup'], ['html-inline', 'HTML 行内', 'Inline HTML'],
  ['html-display', 'HTML 块级', 'Block HTML'], ['ascii-math', 'AsciiMath', 'AsciiMath'], ['typst', 'Typst', 'Typst'],
] as const;
type CodeFormat = typeof codeFormats[number][0];
const escapeFormats = [
  ['json', 'JSON 字符串', 'JSON string'], ['slash', '转义反斜杠', 'Escape backslashes'],
  ['dollar-inline', '$…$', '$…$'], ['dollar-display', '$$…$$', '$$…$$'],
  ['latex-inline', '\\(…\\)', '\\(…\\)'], ['latex-display', '\\[…\\]', '\\[…\\]'],
] as const;
type EscapeFormat = typeof escapeFormats[number][0];

function escapeOutput(latex: string, format: EscapeFormat): string {
  switch (format) {
    case 'json': return JSON.stringify(latex);
    case 'slash': return latex.replaceAll('\\', '\\\\');
    case 'dollar-inline': return `$${latex}$`;
    case 'dollar-display': return `$$\n${latex}\n$$`;
    case 'latex-inline': return `\\(${latex}\\)`;
    case 'latex-display': return `\\[\n${latex}\n\\]`;
  }
}

async function codeOutput(formula: Formula, format: CodeFormat): Promise<string> {
  switch (format) {
    case 'latex': return formula.latex;
    case 'mathml': return formula.mathml;
    case 'mml-prefix': return mathmlWithPrefix(formula.mathml, 'mml');
    case 'm-prefix': return mathmlWithPrefix(formula.mathml, 'm');
    case 'mathml-attr': {
      const escaped = formula.latex.replace(/[&"<>]/g, (char) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[char]!);
      return formula.mathml.replace('<math ', `<math data-latex="${escaped}" `);
    }
    case 'omml': return formulaOmml(formula);
    case 'svg': return formula.svg;
    case 'html-inline': return formula.mathml.replace(/ display="block"/, '');
    case 'html-display': return formula.mathml.includes(' display="block"') ? formula.mathml : formula.mathml.replace('<math ', '<math display="block" ');
    case 'ascii-math':
    case 'typst': return (await import('./mathfield')).convertMathfield(formula.latex, format);
  }
}

export default function FormulaOutput({ formula, previewFormula, source, error, pending, zoom, fit, scale }: {
  formula?: Formula;
  previewFormula?: Formula;
  source: string;
  error: string;
  pending: boolean;
  zoom: number;
  fit: boolean;
  scale: number;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [mode, setMode] = useState<OutputMode>('image');
  const [code, setCode] = useState<CodeFormat>('latex');
  const [escape, setEscape] = useState<EscapeFormat>('json');
  const [conversion, setConversion] = useState<{ formula: Formula; code: CodeFormat; text?: string }>();
  const [fileType, setFileType] = useState<'svg' | 'png' | 'jpg' | 'docx'>('svg');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (mode !== 'code' || !formula) return;
    let active = true;
    void codeOutput(formula, code).then(
      (text) => { if (active) setConversion({ formula, code, text }); },
      () => { if (active) setConversion({ formula, code }); },
    );
    return () => { active = false; };
  }, [mode, formula, code]);

  const content = mode === 'escape' && source.trim()
    ? escapeOutput(source.trim(), escape)
    : conversion?.formula === formula && conversion?.code === code ? conversion?.text ?? '' : '';
  const conversionFailed = mode === 'code' && formula && conversion?.formula === formula && conversion?.code === code && !content;

  const save = async () => {
    if (!formula) return;
    setExporting(true);
    try {
      let blob: Blob;
      if (fileType === 'svg') blob = new Blob([formula.svg], { type: 'image/svg+xml' });
      else if (fileType === 'docx') blob = formulaWord(formula);
      else blob = await rasterFormula(formula, fileType, scale);
      downloadBlob(`formula.${fileType}`, blob);
    } catch {
      toast.error(t({ zh: '未能导出所选格式。', en: 'Could not export this format.' }));
    } finally {
      setExporting(false);
    }
  };

  return <Panel title={t({ zh: '实时预览', en: 'Live preview' })} bodyClassName="flex flex-col gap-3">
    <div aria-busy={pending} className="relative flex min-h-50 flex-1 items-center overflow-auto rounded-md border border-line bg-surface-2 p-3">
      {previewFormula ? <img src={svgUrl(previewFormula.svg)} alt={previewFormula.latex}
        className="m-auto h-auto rounded-sm bg-white p-3"
        style={{ width: previewFormula.width * zoom / 100 + 24, maxWidth: fit ? '100%' : 'none' }} />
        : error ? <div className="m-auto max-w-full space-y-1 text-sm text-danger" role="alert">
          <div className="font-medium">{t({ zh: '公式无法渲染', en: 'Unable to render the formula' })}</div>
          <div className="break-words font-mono text-xs">{error}</div>
        </div> : <p className="m-auto text-center text-sm text-ink-3">
          {pending ? t({ zh: '正在渲染…', en: 'Rendering…' }) : t({ zh: '输入 LaTeX 后在此预览', en: 'Enter LaTeX to see a preview' })}
        </p>}
    </div>
    <Segmented<OutputMode> value={mode} onChange={setMode} ariaLabel={t({ zh: '输出类型', en: 'Output type' })} options={[
      { value: 'image', label: t({ zh: '文件', en: 'File' }) },
      { value: 'code', label: t({ zh: '代码', en: 'Code' }) },
      { value: 'escape', label: t({ zh: '转义', en: 'Escape' }) },
    ]} />
    <ActionBar className="items-end">
      {mode === 'image' && <>
        <Choice label={t({ zh: '文件格式', en: 'File format' })} value={fileType}
          options={[[ 'svg', 'SVG' ], [ 'png', 'PNG' ], [ 'jpg', 'JPG' ], [ 'docx', 'Word (.docx)' ]]} onChange={setFileType} />
        <Button size="sm" variant="primary" disabled={!formula || exporting} onClick={() => void save()}>
          <Download size={14} aria-hidden="true" />
          {exporting ? t({ zh: '导出中…', en: 'Exporting…' }) : t({ zh: '下载', en: 'Download' })}
        </Button>
        <CopyButton text={source.trim()} label={{ zh: '复制 LaTeX', en: 'Copy LaTeX' }} />
      </>}
      {mode === 'code' && <Choice label={t({ zh: '代码格式', en: 'Code format' })} value={code}
        options={codeFormats.map(([id, zh, en]) => [id, t({ zh, en })])} onChange={setCode} />}
      {mode === 'escape' && <Choice label={t({ zh: '转义格式', en: 'Escape format' })} value={escape}
        options={escapeFormats.map(([id, zh, en]) => [id, t({ zh, en })])} onChange={setEscape} />}
      {mode !== 'image' && <CopyButton text={content} label={{ zh: '复制结果', en: 'Copy result' }} />}
      <CopyButton text={source.trim() ? sharedFormulaUrl(window.location.href, source.trim()) : ''} label={{ zh: '复制分享链接', en: 'Copy share link' }} />
    </ActionBar>
    {conversionFailed && <p className="text-xs text-danger" role="alert">{t({ zh: '当前公式无法转换为此格式。', en: 'This formula could not be converted to the selected format.' })}</p>}
    {mode !== 'image' && content && <pre aria-label={t({ zh: '输出代码', en: 'Output code' })}
      className="code-scroll max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-md bg-surface-2 p-3 font-mono text-xs text-ink">{content}</pre>}
  </Panel>;
}
