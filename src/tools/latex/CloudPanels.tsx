import { useCallback, useEffect, useState, type DragEvent } from 'react';
import { Download, FileUp, Sparkles } from 'lucide-react';
import { ActionBar, CopyButton, DownloadButton } from '@/components/tool/ToolActions';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import { useI18n } from '@/i18n/I18nProvider';
import { downloadBlob, safeFilename } from '@/lib/download';
import { cloudError, connectCloud, formulaAssistant, recognizeImage, recognizePdf, type AssistantTask } from './cloud';
import { documentTex, documentWord } from './export';
import { responseFormula } from './source';

type Task = 'image' | 'pdf' | 'assistant';
export type WorkspaceMode = 'editor' | Task;
type DocumentResult = { id: number; name: string; markdown: string };

const sizes = { image: 10, pdf: 30 };
const accepts = { image: 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp', pdf: 'application/pdf,.pdf' };

export default function CloudPanels({ mode, source, onApply }: {
  mode: WorkspaceMode;
  source: string;
  onApply: (latex: string) => boolean;
}) {
  const { t, locale } = useI18n();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState<'connect' | Task | 'word' | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Task, string>>>({});
  const [files, setFiles] = useState<Partial<Record<'image' | 'pdf', File>>>({});
  const [imageResult, setImageResult] = useState('');
  const [documents, setDocuments] = useState<DocumentResult[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<number>();
  const [assistantTask, setAssistantTask] = useState<AssistantTask>('generate');
  const [prompt, setPrompt] = useState('');
  const [assistantResult, setAssistantResult] = useState<{ task: AssistantTask; text: string }>();
  const [dragging, setDragging] = useState(false);
  const currentDoc = documents.find((row) => row.id === selectedDoc);
  const fileMode = mode === 'image' || mode === 'pdf' ? mode : undefined;
  const file = fileMode ? files[fileMode] : undefined;

  const report = useCallback((task: Task, error: string) => {
    setErrors((current) => ({ ...current, [task]: error }));
  }, []);

  const selectingDisabled = !!busy && busy !== 'connect';

  const chooseFile = useCallback((task: 'image' | 'pdf', choice?: File) => {
    if (!choice || selectingDisabled) return;
    const extension = task === 'pdf' ? /\.pdf$/i : /\.(?:png|jpe?g|webp)$/i;
    const mime = task === 'pdf' ? /^application\/pdf$/i : /^image\/(?:png|jpeg|webp)$/i;
    if (!mime.test(choice.type) && !extension.test(choice.name)) {
      report(task, task === 'pdf'
        ? t({ zh: '请选择 PDF 文件。', en: 'Choose a PDF file.' })
        : t({ zh: '请选择 PNG、JPG 或 WebP 图片。', en: 'Choose a PNG, JPG or WebP image.' }));
      return;
    }
    if (!choice.size || choice.size > sizes[task] * 1024 ** 2) {
      report(task, t({ zh: `请选择不超过 ${sizes[task]} MB 的非空文件。`, en: `Choose a non-empty file up to ${sizes[task]} MB.` }));
      return;
    }
    setFiles((current) => ({ ...current, [task]: choice }));
    if (task === 'image') setImageResult('');
    report(task, '');
  }, [report, selectingDisabled, t]);

  useEffect(() => {
    if (!fileMode) return;
    const paste = (event: ClipboardEvent) => {
      const pasted = Array.from(event.clipboardData?.files ?? []).find((candidate) =>
        fileMode === 'image' ? candidate.type.startsWith('image/') : candidate.type === 'application/pdf');
      if (!pasted) return;
      event.preventDefault();
      chooseFile(fileMode, pasted);
    };
    window.addEventListener('paste', paste);
    return () => window.removeEventListener('paste', paste);
  }, [chooseFile, fileMode]);

  function drop(event: DragEvent, task: 'image' | 'pdf') {
    event.preventDefault();
    setDragging(false);
    chooseFile(task, event.dataTransfer.files[0]);
  }

  const connect = async (task: Task) => {
    setBusy('connect');
    report(task, '');
    try {
      await connectCloud();
      setEnabled(true);
    } catch {
      report(task, t({ zh: '无法连接 Puter，请检查网络后重试。', en: 'Could not connect to Puter. Check your connection and retry.' }));
    } finally {
      setBusy(null);
    }
  };

  const recognize = async (task: 'image' | 'pdf', input: File) => {
    setBusy(task);
    report(task, '');
    try {
      if (task === 'image') {
        const latex = responseFormula(await recognizeImage(input));
        if (!latex || latex === 'NO_FORMULA') {
          report(task, t({ zh: '没有识别到公式。', en: 'No formula was found.' }));
        } else {
          setImageResult(latex);
        }
      } else {
        const { PDFDocument } = await import('pdf-lib');
        let pages: number;
        try {
          pages = (await PDFDocument.load(await input.arrayBuffer())).getPageCount();
        } catch {
          report(task, t({ zh: '无法打开 PDF，请检查文件是否损坏或受密码保护。', en: 'Could not open the PDF. Check for corruption or password protection.' }));
          return;
        }
        if (pages > 100) {
          report(task, t({ zh: '每个 PDF 最多 100 页。', en: 'A PDF can contain up to 100 pages.' }));
          return;
        }
        const markdown = await recognizePdf(input);
        const result = { id: Date.now(), name: safeFilename(input.name.replace(/\.pdf$/i, ''), 'document'), markdown };
        setDocuments((current) => [result, ...current].slice(0, 5));
        setSelectedDoc(result.id);
      }
    } catch (error) {
      report(task, cloudError(error) || t({ zh: '识别失败，请重试。', en: 'Recognition failed. Try again.' }));
    } finally {
      setBusy(null);
    }
  };

  const ask = async () => {
    setBusy('assistant');
    setAssistantResult(undefined);
    report('assistant', '');
    try {
      const text = await formulaAssistant(assistantTask, assistantTask === 'generate' ? '' : source, prompt, locale === 'en' ? 'English' : 'Chinese');
      setAssistantResult({ task: assistantTask, text: assistantTask === 'explain' ? text : responseFormula(text) });
    } catch (error) {
      report('assistant', cloudError(error) || t({ zh: '请求失败，请重试。', en: 'The request failed. Try again.' }));
    } finally {
      setBusy(null);
    }
  };

  const exportWord = async (result: DocumentResult) => {
    setBusy('word');
    report('pdf', '');
    try {
      // Yield a frame before converting all recognized equations.
      await new Promise((resolve) => setTimeout(resolve, 0));
      downloadBlob(`${result.name}.docx`, documentWord(result.markdown));
    } catch {
      report('pdf', t({ zh: 'Word 导出失败，可以下载 Markdown 或 LaTeX。', en: 'Word export failed. You can download Markdown or LaTeX.' }));
    } finally {
      setBusy(null);
    }
  };

  if (mode === 'editor') return null;
  const result = mode === 'image' ? imageResult : mode === 'assistant' ? assistantResult?.text : undefined;
  const isFormula = mode === 'image' || assistantResult?.task !== 'explain';

  return <Panel title={t({
    image: { zh: '图片转 LaTeX', en: 'Image to LaTeX' },
    pdf: { zh: 'PDF 文档识别', en: 'PDF recognition' },
    assistant: { zh: '公式助手', en: 'Formula assistant' },
  }[mode])} bodyClassName="space-y-4">
    <div className="space-y-2">
      <p className="max-w-2xl text-sm leading-6 text-ink-2">
        {t({ zh: '提交后，所选文件或请求会发送到 Puter 云服务，可能需要登录并消耗账户额度。', en: 'Submitting sends the selected file or request to Puter. Sign-in and account credits may be required.' })}
      </p>
      {!enabled && <Button size="sm" onClick={() => void connect(mode)} disabled={!!busy}>
        {busy === 'connect' ? t({ zh: '正在连接…', en: 'Connecting…' }) : t({ zh: '启用 Puter 云服务', en: 'Enable Puter cloud service' })}
      </Button>}
      {fileMode && <div onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
        onDrop={(event) => drop(event, fileMode)}
        className={`space-y-3 rounded-md border border-dashed p-4 ${dragging ? 'border-accent bg-accent-soft' : 'border-line bg-surface-2'}`}>
        <label className="block w-fit max-w-full cursor-pointer">
          <span className="mb-2 flex items-center gap-2 text-sm font-medium text-ink">
            <FileUp size={16} aria-hidden="true" />
            {fileMode === 'image' ? t({ zh: '选择公式图片', en: 'Choose a formula image' }) : t({ zh: '选择 PDF', en: 'Choose a PDF' })}
          </span>
          <input type="file" key={fileMode} accept={accepts[fileMode]} disabled={selectingDisabled}
            className="max-w-full text-sm text-ink-2 file:mr-3 file:rounded-md file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:font-medium file:text-accent-strong"
            onChange={(event) => {
              chooseFile(fileMode, event.target.files?.[0]);
              event.target.value = '';
            }} />
        </label>
        <p className="text-xs leading-5 text-ink-3">{fileMode === 'image'
          ? t({ zh: '支持拖放和粘贴截图 · PNG、JPG、WebP · 最大 10 MB', en: 'Drop or paste a screenshot · PNG, JPG, WebP · up to 10 MB' })
          : t({ zh: '支持拖放 · 最大 100 页、30 MB', en: 'Drop a PDF · up to 100 pages and 30 MB' })}</p>
        {file && <p className="break-all text-sm text-ink" role="status">{file.name}</p>}
        <Button size="sm" variant="primary" disabled={!enabled || !file || !!busy}
          onClick={() => file && void recognize(fileMode, file)}>
          {busy === fileMode ? t({ zh: '识别中…', en: 'Recognizing…' }) : t({ zh: '开始识别', en: 'Recognize' })}
        </Button>
      </div>}
    </div>
    {mode === 'assistant' && <>
      <Segmented<AssistantTask> value={assistantTask} onChange={setAssistantTask} ariaLabel={t({ zh: '助手任务', en: 'Assistant task' })} options={[
        { value: 'generate', label: t({ zh: '生成', en: 'Generate' }) },
        { value: 'correct', label: t({ zh: '校对', en: 'Correct' }) },
        { value: 'explain', label: t({ zh: '解释', en: 'Explain' }) },
      ]} />
      <label className="block w-full max-w-2xl space-y-1 text-sm text-ink">
        <span>{assistantTask === 'generate' ? t({ zh: '描述你需要的公式', en: 'Describe the formula' }) : t({ zh: '补充要求（可选）', en: 'Additional instructions (optional)' })}</span>
        <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={4000}
          className="min-h-24 w-full rounded-md border border-line bg-surface p-3" />
      </label>
      {assistantTask !== 'generate' && <p className="text-xs text-ink-3">{t({ zh: '校对和解释会发送编辑器中的当前公式。', en: 'Correction and explanation send the current formula.' })}</p>}
      <Button size="sm" variant="primary" disabled={!enabled || !!busy || !(assistantTask === 'generate' ? prompt.trim() : source.trim())} onClick={() => void ask()}>
        <Sparkles size={14} aria-hidden="true" />
        {busy === 'assistant' ? t({ zh: '处理中…', en: 'Working…' }) : t({ zh: '提交请求', en: 'Submit request' })}
      </Button>
    </>}
    {errors[mode] && <p className="break-words text-sm text-danger" role="alert">{errors[mode]}</p>}
    {mode === 'pdf' && currentDoc && <div className="space-y-3 border-t border-line pt-4">
      <label className="flex flex-wrap items-center gap-2 text-sm text-ink">
        {t({ zh: '本次会话的识别记录', en: 'Recognized documents in this session' })}
        <select className="min-w-0 max-w-full rounded-md border border-line bg-surface px-2 py-1" value={selectedDoc} onChange={(event) => setSelectedDoc(Number(event.target.value))}>
          {documents.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
        </select>
      </label>
      <ActionBar>
        <DownloadButton label={{ zh: '下载 Markdown', en: 'Download Markdown' }} filename={`${currentDoc.name}.md`} content={currentDoc.markdown} />
        <DownloadButton label={{ zh: '下载 LaTeX', en: 'Download LaTeX' }} filename={`${currentDoc.name}.tex`} content={documentTex(currentDoc.markdown)} />
        <Button size="sm" disabled={!!busy} onClick={() => void exportWord(currentDoc)}>
          <Download size={14} aria-hidden="true" />
          {t({ zh: '下载 Word', en: 'Download Word' })}
        </Button>
      </ActionBar>
      <pre className="code-scroll max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-md bg-surface-2 p-3 font-mono text-xs text-ink">{currentDoc.markdown}</pre>
    </div>}
    {result && <div className="space-y-2 border-t border-line pt-4">
        <pre className="code-scroll max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-md bg-surface-2 p-3 font-mono text-sm text-ink">{result}</pre>
        <ActionBar>
          <CopyButton text={result} />
          {isFormula && <Button size="sm" variant="primary" onClick={() => {
            if (!onApply(result)) report(mode, t({ zh: '返回公式超过编辑器长度限制，可单独复制。', en: 'The result exceeds the editor limit. You can copy it separately.' }));
          }}>{t({ zh: '在编辑器中打开', en: 'Open in editor' })}</Button>}
        </ActionBar>
    </div>}
  </Panel>;
}
