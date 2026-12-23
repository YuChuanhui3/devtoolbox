import { useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Panel } from '@/components/ui/Panel';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { CopyIconButton } from '@/components/tool/ToolActions';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n/I18nProvider';
import type { ReferenceDataset } from '@/types/reference';
import { cn } from '@/lib/cn';

export function ReferenceListTool({ dataset }: { dataset: ReferenceDataset }) {
  const start = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const pageSize = 12;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const { t } = useI18n();

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return dataset.items.filter((item) => {
      if (filter !== 'all' && item.category !== filter) return false;
      if (!keyword) return true;
      const haystack = [
        item.key,
        t(item.title),
        t(item.description),
        item.example ?? '',
        ...(item.tags ?? []),
        ...(item.params ?? []).map(([flag, meaning]) => `${flag} ${t(meaning)}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(keyword);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset.items, query, filter, t]);

  const categoryLabel = (id: string) =>
    dataset.filters.find((option) => option.id === id)?.label ?? { zh: id, en: id };

  const pages = Math.ceil(filtered.length / pageSize);
  const current = Math.min(page, Math.max(0, pages - 1));
  function goTo(next: number) {
    setPage(next);
    start.current?.scrollIntoView({ block: 'start' });
    start.current?.focus({ preventScroll: true });
  }

  return (
    <div className="space-y-4">
      {dataset.intro ? (
        <p className="rounded-xl border border-line bg-surface-2/50 px-3.5 py-2.5 text-xs leading-5 text-ink-3">
          {t(dataset.intro)}
        </p>
      ) : null}

      <div ref={start} tabIndex={-1} className="flex scroll-mt-20 flex-col gap-3 rounded-card border border-line bg-surface p-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => { setPage(0); setQuery(event.target.value); }}
            placeholder={t(dataset.searchPlaceholder)}
            aria-label={t({ zh: '搜索', en: 'Search' })}
            className="pl-9 pr-9"
          />
          {query ? (
            <button
              type="button"
              onClick={() => { setPage(0); setQuery(''); }}
              aria-label={t({ zh: '清空搜索', en: 'Clear search' })}
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {dataset.filters.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => { setPage(0); setFilter(option.id); }}
              aria-pressed={filter === option.id}
              className={cn(
                'rounded-full px-2.5 py-1 text-xs transition-colors duration-300',
                filter === option.id
                  ? 'bg-accent-strong text-accent-contrast'
                  : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
              )}
            >
              {t(option.label)}
            </button>
          ))}
        </div>
      </div>

      <p className="px-1 text-xs text-ink-3">
        {t({ zh: '共', en: '' })}{' '}
        <span className="font-semibold text-ink-2">{filtered.length}</span>{' '}
        {t({ zh: '条', en: 'matching entries' })}
      </p>

      {pages > 1 && (
        <nav aria-label={t({ zh: '速查分页', en: 'Reference pages' })}
          className="sticky top-16 z-10 flex flex-wrap items-center justify-center gap-1 rounded-lg border border-line bg-surface p-2 text-sm shadow-card">
          <button className="h-9 px-2 text-accent-strong disabled:text-ink-3" disabled={!current} onClick={() => goTo(current - 1)}>
            {t({ zh: '上一页', en: 'Previous' })}
          </button>
          <select aria-label={t({ zh: '页码', en: 'Page' })} value={current} onChange={e => goTo(Number(e.target.value))}
            className="h-9 rounded-md border border-line bg-surface px-2 tabular-nums text-ink">
            {Array.from({ length: pages }, (_, i) => <option key={i} value={i}>{i + 1} / {pages}</option>)}
          </select>
          <button className="h-9 px-2 text-accent-strong disabled:text-ink-3" disabled={current + 1 >= pages} onClick={() => goTo(current + 1)}>
            {t({ zh: '下一页', en: 'Next' })}
          </button>
          <button className="flex h-9 items-center gap-1 px-2 text-ink-2 hover:underline" aria-label={t({ zh: '返回搜索', en: 'Back to search' })} onClick={() => goTo(current)}>
            <Search aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">{t({ zh: '返回搜索', en: 'Back to search' })}</span>
          </button>
        </nav>
      )}
      {filtered.length === 0 ? (
        <EmptyState
          title={t(dataset.emptyText)}
          description={t({
            zh: '尝试更简短的关键词或切换分类。',
            en: 'Try a shorter keyword or switch category.',
          })}
        />
      ) : (
        <Panel bodyClassName="p-0">
          <ul className="divide-y divide-line">
            {filtered.slice(current * pageSize, (current + 1) * pageSize).map((item, index) => (
              <li
                key={`${index}-${item.key}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 px-4 py-3 sm:flex sm:gap-3 transition-colors hover:bg-surface-2/40"
              >
                <span className="mt-0.5 inline-flex min-w-16 max-w-full justify-self-start break-all shrink-0 items-center justify-center rounded-lg bg-surface-2 px-2 py-1 font-mono text-[11px] font-semibold text-ink-2">
                  {item.key}
                </span>

                <div className="col-span-2 row-start-2 min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="break-all font-mono text-[12px] font-medium text-ink">{t(item.title)}</span>
                    {item.category ? <Badge tone="neutral">{t(categoryLabel(item.category))}</Badge> : null}
                  </div>
                  <p className="mt-1 text-xs leading-5 text-ink-3">{t(item.description)}</p>
                  {item.params ? (
                    <dl className="mt-1.5 grid gap-x-6 gap-y-1 text-[11px] leading-4 sm:grid-cols-2">
                      {item.params.map(([flag, meaning]) => (
                        <div key={flag} className="flex min-w-0 flex-wrap gap-x-2">
                          <dt className="max-w-full rounded-lg bg-surface-2 px-1.5 py-0.5 font-mono text-ink-2">{flag}</dt>
                          <dd className="min-w-0 text-ink-3">{t(meaning)}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                  {item.example ? (
                    <code className="mt-1.5 block break-all rounded-lg bg-code-bg px-2 py-1 font-mono text-[11px] text-ink-2">
                      {item.example}
                    </code>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center">
                  <CopyIconButton
                    text={item.key}
                    label={t({ zh: `复制${t(dataset.keyLabel)}`, en: `Copy ${t(dataset.keyLabel)}` })}
                  />
                  {item.example ? (
                    <CopyIconButton
                      text={item.example}
                      label={t({ zh: '复制示例', en: 'Copy example' })}
                    />
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

    </div>
  );
}
