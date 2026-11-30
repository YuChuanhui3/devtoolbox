import { useMemo, useState } from 'react';
import { ArrowLeftRight, GitCompareArrows, Undo2 } from 'lucide-react';
import { Panel } from '@/components/ui/Panel';
import { Checkbox } from '@/components/ui/Checkbox';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { InputPanel } from '@/components/tool/EditorPanels';
import { Segmented } from '@/components/ui/Segmented';
import { ActionBar, ClearButton, CopyButton, DownloadButton, SampleButton } from '@/components/tool/ToolActions';
import { ToolAlert } from '@/components/tool/ToolAlert';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useI18n } from '@/i18n/I18nProvider';
import { compareTextAligned, syncDiffUnit, type DiffGranularity, type DiffSide, type DiffUnit } from '@/lib/diff';
import { toToolError, type ToolError } from '@/lib/errors';
import {
  SAMPLE_DIFF_LEFT,
  SAMPLE_DIFF_RIGHT,
  SAMPLE_TEXT_DIFF_LEFT,
  SAMPLE_TEXT_DIFF_RIGHT,
} from '@/data/samples';
import type { DiffPanelProps } from './types';

import { DiffViewer } from './DiffViewer';

export function DiffPanel({ value: left, onValueChange: setLeft, right, onRightChange: setRight }: DiffPanelProps) {
  const { t } = useI18n();
  const [granularity, setGranularity] = useState<DiffGranularity>('line');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [compareAsJson, setCompareAsJson] = useState(false);
  const [undo, setUndo] = useState<{ target: DiffSide; previous: string }>();

  function edit(target: DiffSide, text: string) {
    setUndo(undefined);
    (target === 'left' ? setLeft : setRight)(text);
  }

  const loadSample = () => {
    // 词 / 字符粒度看代码只会糊成一片，示例随粒度切换成中文段落。
    const [first, second] =
      granularity === 'line'
        ? [SAMPLE_DIFF_LEFT, SAMPLE_DIFF_RIGHT]
        : [SAMPLE_TEXT_DIFF_LEFT, SAMPLE_TEXT_DIFF_RIGHT];
    edit('left', first);
    edit('right', second);
  };

  const debouncedLeft = useDebouncedValue(left, 300);
  const debouncedRight = useDebouncedValue(right, 300);

  const { result, error } = useMemo<{
    result?: ReturnType<typeof compareTextAligned>;
    error?: ToolError;
  }>(() => {
    if (!debouncedLeft && !debouncedRight) return {};
    try {
      return { result: compareTextAligned(debouncedLeft, debouncedRight, { ignoreWhitespace, compareAsJson }) };
    } catch (cause) {
      return { error: toToolError(cause) };
    }
  }, [debouncedLeft, debouncedRight, ignoreWhitespace, compareAsJson]);

  const hasInput = Boolean(left || right);
  const stale = left !== debouncedLeft || right !== debouncedRight;
  const stats = result?.stats;
  const diffText = hasInput && !stale ? result?.exportText ?? '' : '';

  function canSync(unit: DiffUnit, target: DiffSide) {
    return syncDiffUnit(left, right, unit, target) !== (target === 'left' ? left : right);
  }

  function sync(unit: DiffUnit, target: DiffSide) {
    if (stale || compareAsJson) return;
    const previous = target === 'left' ? left : right;
    const next = syncDiffUnit(left, right, unit, target);
    if (next === previous) return;
    setUndo({ target, previous });
    (target === 'left' ? setLeft : setRight)(next);
  }

  return (
    <div className="space-y-4">
      <ActionBar>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            edit('left', right);
            edit('right', left);
          }}
        >
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          {t({ zh: '交换两侧', en: 'Swap sides' })}
        </Button>
        <Segmented<DiffGranularity>
          value={granularity}
          onChange={setGranularity}
          ariaLabel={t({ zh: '对比粒度', en: 'Diff granularity' })}
          options={[
            { value: 'line', label: t({ zh: '按行', en: 'Line' }) },
            { value: 'word', label: t({ zh: '按词', en: 'Word' }) },
            { value: 'char', label: t({ zh: '按字符', en: 'Char' }) },
          ]}
        />
        <Checkbox
          checked={ignoreWhitespace}
          onChange={setIgnoreWhitespace}
          label={t({ zh: '忽略行尾空白', en: 'Ignore trailing whitespace' })}
          className="text-xs"
        />
        <Checkbox
          checked={compareAsJson}
          onChange={setCompareAsJson}
          label={t({ zh: '按 JSON 对比', en: 'Compare as JSON' })}
          className="text-xs"
        />
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <SampleButton onClick={loadSample} />
          <ClearButton
            onClick={() => {
              edit('left', '');
              edit('right', '');
            }}
          />
          {undo && (
            <Button size="sm" variant="ghost" onClick={() => edit(undo.target, undo.previous)}>
              <Undo2 size={14} aria-hidden="true" />
              {t({ zh: '撤销同步', en: 'Undo sync' })}
            </Button>
          )}
          <CopyButton text={diffText} label={{ zh: '复制差异', en: 'Copy diff' }} />
          <DownloadButton filename="diff.txt" content={diffText} />
        </div>
      </ActionBar>

      {hasInput && !stale && error && <ToolAlert tone="error" title={error.localized} hint={error.hint} />}

      <div className="grid gap-4 md:grid-cols-2">
        <InputPanel
          label={{ zh: '原始文本', en: 'Original text' }}
          value={left}
          onChange={(text) => edit('left', text)}
          placeholder={{ zh: '粘贴修改前的文本或代码…', en: 'Paste the text or code before the change…' }}
          minHeight={152}
        />
        <InputPanel
          label={{ zh: '修改后文本', en: 'Modified text' }}
          value={right}
          onChange={(text) => edit('right', text)}
          placeholder={{ zh: '粘贴修改后的文本或代码…', en: 'Paste the text or code after the change…' }}
          minHeight={152}
        />
      </div>

      <Panel
        title={t({ zh: '差异结果', en: 'Diff result' })}
        subtitle={
          stale && hasInput
            ? t({ zh: '正在对比…', en: 'Comparing…' })
            : hasInput && result && t({
                zh: result.blocks.length
                  ? `新增 ${result.stats.added} 行，删除 ${result.stats.removed} 行`
                  : '按当前规则，两侧内容一致',
                en: result.blocks.length
                  ? `${result.stats.added} lines added, ${result.stats.removed} lines removed`
                  : 'Both sides match under the current rules',
              })
        }
        actions={hasInput && stats && !stale ? (
          <div className="flex items-center gap-1.5">
            <Badge tone="success">+{stats.added}</Badge>
            <Badge tone="danger">−{stats.removed}</Badge>
            <Badge tone="neutral">={stats.unchanged}</Badge>
          </div>
        ) : undefined}
        noPadding
      >
        {hasInput && result ? (
          <DiffViewer result={result} granularity={granularity} ignoreWhitespace={ignoreWhitespace} stale={stale}
            onSync={compareAsJson ? undefined : sync} canSync={canSync} />
        ) : (
          <div className="flex min-h-32 items-center justify-center gap-2 px-4 text-center text-xs text-ink-3">
            <GitCompareArrows className="h-4 w-4 shrink-0" aria-hidden="true" />
            {hasInput && error && !stale
              ? t({ zh: '修正输入后重试对比', en: 'Fix the input to compare again' })
              : hasInput
                ? t({ zh: '正在对比…', en: 'Comparing…' })
                : t({ zh: '输入文本即可自动对比', en: 'Enter text to compare automatically' })}
          </div>
        )}
      </Panel>
    </div>
  );
}
