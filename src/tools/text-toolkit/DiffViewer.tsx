import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Segmented } from '@/components/ui/Segmented';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/cn';
import {
  getDiffUnits, type compareTextAligned, type AlignedDiffRow, type DiffLine,
  type DiffSide, type DiffUnit, type DiffGranularity,
} from '@/lib/diff';

type View = 'all' | 'context' | 'changes';
type Result = ReturnType<typeof compareTextAligned>;

function visibleRanges({ rows, blocks }: Result, view: View) {
  if (view === 'all' || blocks.length === 0) return [{ start: 0, end: rows.length }];
  const context = view === 'context' ? 2 : 0;
  const ranges: { start: number; end: number }[] = [];
  for (let index = 0; index < rows.length; index++) {
    if (rows[index].block === undefined) continue;
    const start = Math.max(0, index - context);
    const end = Math.min(rows.length, index + context + 1);
    const previous = ranges.at(-1);
    if (previous && start <= previous.end) previous.end = end;
    else ranges.push({ start, end });
  }
  return ranges;
}

const ENDING_LABEL = { '': 'EOF', '\n': 'LF', '\r\n': 'CRLF' };

function DiffCell({ line, side, changed, units, active }: {
  line?: DiffLine;
  side: DiffSide;
  changed: boolean;
  units: DiffUnit[];
  active?: DiffUnit;
}) {
  const { t } = useI18n();
  if (!line) return <div className="min-w-0 bg-surface-2/70" aria-hidden="true" />;

  const left = side === 'left';
  const spans = [];
  let offset = line.offset;
  for (const unit of units) {
    if (unit.kind === 'line' || unit.kind === 'ending') continue;
    const [start, end] = unit[side];
    spans.push(line.text.slice(offset - line.offset, start - line.offset));
    if (start !== end || unit === active) {
      spans.push(
        <span key={spans.length} data-diff-focus={unit === active ? '' : undefined} className={cn(
          left ? 'bg-danger/20 font-semibold text-danger' : 'bg-ok/20 font-semibold text-ok',
          unit === active && 'outline outline-2 -outline-offset-1 outline-accent',
          start === end && 'inline-block h-[1em] w-0 align-middle outline-offset-0',
        )}>
          {line.text.slice(start - line.offset, end - line.offset)}
        </span>,
      );
    }
    offset = end;
  }
  spans.push(line.text.slice(offset - line.offset));
  const ending = units.find(({ kind }) => kind === 'ending');

  return (
    <div className={cn('flex min-w-0 items-start', changed && (left ? 'bg-danger-soft' : 'bg-ok-soft'))}>
      <span aria-hidden="true" className="w-[6ch] shrink-0 select-none px-1 text-right tabular-nums text-ink-3 sm:w-[7ch] sm:px-2">
        {line.number}
      </span>
      <span aria-hidden="true" className={cn('w-2.5 shrink-0 select-none', left ? 'text-danger' : 'text-ok')}>
        {changed ? (left ? '−' : '+') : ''}
      </span>
      <span className="min-w-0 whitespace-pre-wrap wrap-anywhere pr-2">
        {spans}
        {ending && (
          <span
            data-diff-focus={ending === active ? '' : undefined}
            className={cn('ml-1 select-none rounded border border-line px-1 text-[10px] text-ink-2',
              ending === active && 'outline outline-2 outline-accent')}
            title={t({ zh: '行尾类型', en: 'Line ending' })}
          >
            {ENDING_LABEL[line.ending]}
          </span>
        )}
      </span>
    </div>
  );
}

function DiffRow({ row, firstInBlock, units, active }: {
  row: AlignedDiffRow;
  firstInBlock: boolean;
  units: DiffUnit[];
  active?: DiffUnit;
}) {
  return (
    <div
      data-diff-active={active ? 'true' : undefined}
      data-diff-focus={active?.kind === 'line' ? '' : undefined}
      className={cn(
        'grid min-h-6 grid-cols-2 divide-x divide-line',
        firstInBlock && 'border-t border-line',
        active?.kind === 'line' && 'relative z-10 outline outline-accent -outline-offset-1',
      )}
    >
      <DiffCell side="left" line={row.left} changed={row.block !== undefined} units={units} active={active} />
      <DiffCell side="right" line={row.right} changed={row.block !== undefined} units={units} active={active} />
    </div>
  );
}

export function DiffViewer({ computedUnits, result, granularity, ignoreWhitespace = false, stale, onSync, canSync }: {
  computedUnits?: DiffUnit[];
  result: Result;
  granularity: DiffGranularity;
  ignoreWhitespace?: boolean;
  stale: boolean;
  onSync?: (unit: DiffUnit, target: DiffSide) => void;
  canSync?: (unit: DiffUnit, target: DiffSide) => boolean;
}) {
  const { t } = useI18n();
  const [view, setView] = useState<View>('context');
  const [selection, setSelection] = useState({ granularity, index: 0 });
  const viewport = useRef<HTMLDivElement>(null);
  const allRanges = useMemo(() => visibleRanges(result, view), [result, view]);
  const { units, unitsByRow } = useMemo(() => {
    const units = computedUnits ?? getDiffUnits(result, granularity, ignoreWhitespace);
    const unitsByRow = new Map<number, DiffUnit[]>();
    for (const unit of units) {
      const rowUnits = unitsByRow.get(unit.row);
      if (rowUnits) rowUnits.push(unit);
      else unitsByRow.set(unit.row, [unit]);
    }
    return { units, unitsByRow };
  }, [result, granularity, ignoreWhitespace, computedUnits]);
  const activeIndex = Math.min(selection.granularity === granularity ? selection.index : 0, units.length - 1);
  const active = units[activeIndex];
  // Page the visible rows, keeping difference navigation independent of the view.
  const pageSize = 500;
  const visible = useMemo(() => {
    const indices: number[] = [];
    for (const { start, end } of allRanges) {
      for (let i = start; i < end; i++) indices.push(i);
    }
    return indices;
  }, [allRanges]);
  const [manual, setManual] = useState<{ page: number; rows: number[]; focus?: DiffUnit }>();
  const pages = Math.ceil(visible.length / pageSize);
  const page = manual?.rows === visible && manual.focus === active
    ? manual.page : Math.floor(Math.max(0, visible.indexOf(active?.row ?? 0)) / pageSize);
  const first = page * pageSize;
  const indices = visible.slice(first, first + pageSize);
  const unitLabel = active && t({
    zh: { line: '整行', word: '词', char: '字符', ending: '换行符' }[active.kind],
    en: { line: 'Line', word: 'Word', char: 'Character', ending: 'Line ending' }[active.kind],
  });

  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    const target = node.querySelector<HTMLElement>('[data-diff-focus]');
    if (!target) {
      node.scrollTop = 0;
      return;
    }
    const viewportBounds = node.getBoundingClientRect();
    const targetBounds = target.getBoundingClientRect();
    if (targetBounds.top < viewportBounds.top || targetBounds.bottom > viewportBounds.bottom) {
      node.scrollTop += targetBounds.top - viewportBounds.top;
    }
  }, [view, active, page]);

  const gap = (count: number) => (
    <div className="border-y border-line bg-surface-2 px-3 py-1 text-center font-sans text-[11px] text-ink-3">
      {t({ zh: `省略 ${count} 行相同内容`, en: `${count} matching lines hidden` })}
    </div>
  );

  return (
    <div>
      {active ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
          <Segmented<View> size="sm" value={view} onChange={setView} ariaLabel={t({ zh: '显示范围', en: 'Visible lines' })}
            options={[
              { value: 'all', label: t({ zh: '全部', en: 'All' }) },
              { value: 'context', label: t({ zh: '上下文', en: 'Context' }) },
              { value: 'changes', label: t({ zh: '仅差异', en: 'Changes' }) },
            ]} />
          <div className="flex items-center gap-1 text-xs text-ink-2">
            <span className="mr-1 tabular-nums" role="status">
              {t({ zh: `第 ${activeIndex + 1} / ${units.length} 处 · ${unitLabel}`, en: `Difference ${activeIndex + 1} / ${units.length} · ${unitLabel}` })}
            </span>
            <IconButton size="sm" label={t({ zh: '上一处差异', en: 'Previous difference' })}
              disabled={stale || activeIndex <= 0}
              onClick={() => setSelection({ granularity, index: activeIndex - 1 })}>
              <ChevronUp size={16} aria-hidden="true" />
            </IconButton>
            <IconButton size="sm" label={t({ zh: '下一处差异', en: 'Next difference' })}
              disabled={stale || activeIndex >= units.length - 1}
              onClick={() => setSelection({ granularity, index: activeIndex + 1 })}>
              <ChevronDown size={16} aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      ) : null}
      {active && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
          {onSync ? (
            <>
              <Button size="sm" disabled={stale || canSync?.(active, 'left') === false} onClick={() => onSync(active, 'left')}>
                <ArrowLeft size={14} aria-hidden="true" />{t({ zh: '同步到左侧', en: 'Sync to left' })}
              </Button>
              <Button size="sm" disabled={stale || canSync?.(active, 'right') === false} onClick={() => onSync(active, 'right')}>
                {t({ zh: '同步到右侧', en: 'Sync to right' })}<ArrowRight size={14} aria-hidden="true" />
              </Button>
            </>
          ) : (
            <p className="text-xs text-ink-2">{t({ zh: '关闭 JSON 对比后可同步原文中的差异。', en: 'Turn off JSON comparison to sync differences in the source text.' })}</p>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 divide-x divide-line border-b border-line bg-surface-2 text-xs font-medium text-ink-2">
        <div className="px-3 py-2">{t({ zh: '原始文本', en: 'Original text' })}</div>
        <div className="px-3 py-2">{t({ zh: '修改后文本', en: 'Modified text' })}</div>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 py-2 text-xs">
          <Button size="sm" variant="ghost" disabled={!page}
            onClick={() => setManual({ page: page - 1, rows: visible, focus: active })}>
            {t({ zh: '上一页', en: 'Previous page' })}
          </Button>
          {page + 1} / {pages}
          <Button size="sm" variant="ghost" disabled={page + 1 >= pages}
            onClick={() => setManual({ page: page + 1, rows: visible, focus: active })}>
            {t({ zh: '下一页', en: 'Next page' })}
          </Button>
        </div>
      )}
      <div ref={viewport} tabIndex={0} role="region" aria-label={t({ zh: '对齐的文本差异', en: 'Aligned text differences' })}
        aria-busy={stale}
        className="code-scroll relative max-h-[55vh] min-h-20 overflow-auto font-mono text-[11px] leading-6 text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:text-xs">
        {indices.map((index, offset) => {
          const skipped = index - (visible[first + offset - 1] ?? -1) - 1;
          const row = result.rows[index];
          return (
            <div key={index}>
              {skipped > 0 && gap(skipped)}
              <DiffRow row={row} units={unitsByRow.get(index) ?? []}
                firstInBlock={index > 0 && row.block !== undefined && result.blocks[row.block].row === index}
                active={active?.row === index ? active : undefined} />
            </div>
          );
        })}
        {page === pages - 1 && visible.at(-1)! < result.rows.length - 1 &&
          gap(result.rows.length - visible.at(-1)! - 1)}
      </div>
    </div>
  );
}
