import { Button } from '@/components/ui/Button';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';

const targets = [
  ['text-toolkit', 'diff', 'left', '文本对比 · 左侧', 'Text diff · Left'],
  ['text-toolkit', 'diff', 'right', '文本对比 · 右侧', 'Text diff · Right'],
  ['text-toolkit', 'count', 'left', '字数统计', 'Text statistics'],
  ['text-toolkit', 'dedupe', 'left', '文本去重', 'Remove duplicates'],
  ['text-toolkit', 'sort', 'left', '文本排序', 'Sort lines'],
  ['json-toolkit', 'format', 'left', 'JSON 格式化', 'Format JSON'],
  ['json-toolkit', 'diff', 'left', 'JSON 对比 · 左侧', 'JSON diff · Left'],
  ['json-toolkit', 'diff', 'right', 'JSON 对比 · 右侧', 'JSON diff · Right'],
  ['json-toolkit', 'path', 'left', 'JSONPath 查询', 'JSONPath'],
  ['json-toolkit', 'code', 'left', 'JSON 转代码', 'Generate code'],
  ['json-toolkit', 'convert', 'left', '数据格式转换', 'Convert data'],
] as const;

// Only an opaque id enters browser history. A new send supersedes an abandoned one.
let pending: { id: string; tool: string; side: string; text: string; original?: string } | undefined;

export function SendToTool({ text, original, compare = false }: { text: string; original?: string; compare?: boolean }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const label = t({ zh: '发送到…', en: 'Send to…' });
  function send(value: string) {
    if (!value || !text) return;
    const pair = value === 'pair';
    const [tool, mode, side] = targets[pair ? 1 : Number(value)];
    const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
    pending = { id, tool, side, text, original: pair ? original : undefined };
    navigate('/tools/' + tool + '?mode=' + mode, { state: { transfer: id } });
  }
  return (
    <>
      {compare && original && text && (
        <Button size="sm" variant="secondary" onClick={() => send('pair')}>
          {t({ zh: '对比原文', en: 'Compare input' })}
        </Button>
      )}
      <select aria-label={label} disabled={!text} value=""
        className="h-8 w-28 rounded-md border border-line bg-surface text-ink px-2 text-sm disabled:opacity-50"
        onChange={event => send(event.target.value)}>
        <option value="" disabled>{label}</option>
        {original && <option value="pair">{t({ zh: '文本对比 · 原文与结果', en: 'Text diff · Input vs output' })}</option>}
        {targets.map(([, , , zh, en], index) =>
          <option key={index} value={index}>{t({ zh, en })}</option>)}
      </select>
    </>
  );
}

export function useReceiveText(tool: string, left: string, right: string,
  setLeft: (value: string) => void, setRight: (value: string) => void) {
  const { state } = useLocation();
  const { t } = useI18n();
  const [undo, setUndo] = useState<{ side: string; previous: string; sent: string; original?: string; previousLeft?: string }>();
  useEffect(() => {
    if (!pending || pending.tool !== tool || pending.id !== state?.transfer) return;
    const { side, text, original } = pending;
    pending = undefined;
    if (original !== undefined) setLeft(original);
    setUndo({ side, sent: text, original, previousLeft: original === undefined ? undefined : left, previous: side === 'right' ? right : left });
    (side === 'right' ? setRight : setLeft)(text);
  }, [state, tool, left, right, setLeft, setRight]);

  if (!undo || (undo.original !== undefined && undo.original !== left) || undo.sent !== (undo.side === 'right' ? right : left)) return null;
  return <div role="status" className="flex items-center gap-3 text-sm">
    {t({ zh: '已接收文本', en: 'Text received' })}
    <button type="button" className="underline" onClick={() => {
      if (undo.previousLeft !== undefined) setLeft(undo.previousLeft);
      (undo.side === 'right' ? setRight : setLeft)(undo.previous);
      setUndo(undefined);
    }}>{t({ zh: '撤销导入', en: 'Undo import' })}</button>
  </div>;
}
