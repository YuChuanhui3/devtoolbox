import { useMemo, useState } from 'react';
import { ArrowUpRight, CalendarClock, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CopyIconButton } from '@/components/tool/ToolActions';
import { ToolAlert } from '@/components/tool/ToolAlert';
import { useI18n } from '@/i18n/I18nProvider';
import type { L10n } from '@/i18n/locale';
import {
  CRON_DIALECTS, CRON_FIELDS, WEEKDAYS, cronFields, cronLimits, cronPreset, cronStepMax, parseCronSchedule,
  type CronDialect, type CronField,
} from '@/lib/cronDialects';
import { toToolError, type ToolError } from '@/lib/errors';
import { cn } from '@/lib/cn';

const SELECTED = 'aria-pressed:border-accent/35 aria-pressed:bg-accent-soft aria-pressed:text-accent-strong';
const SHORT_LABELS: Record<CronField, string> = {
  second: 'Sec', minute: 'Min', hour: 'Hour', day: 'Day', month: 'Month', weekday: 'Week', year: 'Year',
};
const DIALECTS = Object.keys(CRON_DIALECTS) as CronDialect[];
const START = '0 9 * * MON-FRI';
const DEFAULT_COUNTS: Record<CronDialect, number> = { linux: 5, spring: 6, quartz: 6, node: 5 };
const PRESETS: Array<{ label: L10n; value: string }> = [
  { label: { zh: '每分钟', en: 'Every minute' }, value: '* * * * *' },
  { label: { zh: '每 5 分钟', en: 'Every 5 minutes' }, value: '*/5 * * * *' },
  { label: { zh: '每小时', en: 'Hourly' }, value: '0 * * * *' },
  { label: { zh: '每天 09:00', en: 'Daily at 09:00' }, value: '0 9 * * *' },
  { label: { zh: '工作日 09:00', en: 'Weekdays at 09:00' }, value: START },
  { label: { zh: '每月 1 日', en: 'First of the month' }, value: '0 0 1 * *' },
];
const TIME_ZONES: Array<{ value: string; label: L10n }> = [
  { value: 'UTC', label: { zh: 'UTC', en: 'UTC' } },
  { value: 'Asia/Shanghai', label: { zh: '中国标准时间', en: 'China Standard Time' } },
  { value: 'Asia/Tokyo', label: { zh: '东京', en: 'Tokyo' } },
  { value: 'Asia/Kolkata', label: { zh: '印度标准时间', en: 'India Standard Time' } },
  { value: 'Europe/London', label: { zh: '伦敦', en: 'London' } },
  { value: 'Europe/Berlin', label: { zh: '柏林', en: 'Berlin' } },
  { value: 'America/New_York', label: { zh: '纽约', en: 'New York' } },
  { value: 'America/Los_Angeles', label: { zh: '洛杉矶', en: 'Los Angeles' } },
];
const ALL_TIME_ZONES = Intl.supportedValuesOf?.('timeZone') ?? [];
const MODES = [
  { id: 'any', label: { zh: '任意', en: 'Any' } },
  { id: 'range', label: { zh: '范围', en: 'Range' } },
  { id: 'step', label: { zh: '步长', en: 'Step' } },
  { id: 'specific', label: { zh: '指定', en: 'Specific' } },
  { id: 'custom', label: { zh: '自定义', en: 'Custom' } },
] as const;
type Mode = typeof MODES[number]['id'];

function FieldEditor({ field, dialect, value, onChange }: {
  field: CronField; dialect: CronDialect; value: string; onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const { min, max } = cronLimits(field, dialect);
  const inferred = value === '*' ? 'any' : /^\d+-\d+$/.test(value) ? 'range'
    : /^(?:\*|\d+(?:-\d+)?)\/\d+$/.test(value) ? 'step'
      : field !== 'year' && /^\d+(,\d+)*$/.test(value) ? 'specific' : 'custom';
  const [modeOverride, setMode] = useState<Mode>();
  const [custom, setCustom] = useState(value);
  const mode = modeOverride ?? inferred;
  const [from, to] = (mode === 'step' ? value.split('/')[0] : value).split('-').map(Number);
  const stepMin = field === 'weekday' && dialect === 'spring' ? 1 : min;
  const start = Number.isInteger(from) ? from : mode === 'step' ? stepMin : min;
  const canWrap = dialect === 'quartz' || dialect === 'node';
  const end = Number.isInteger(to) ? to : mode === 'step' ? max : Math.min(start + 1, max);
  const step = Number(value.split('/')[1]) || 1;
  const selected = new Set(inferred === 'specific' ? value.split(',').map(Number) : []);
  const isDay = field === 'day' || field === 'weekday';

  function selectMode(next: Mode) {
    setMode(next);
    setCustom(value);
    if (next === 'any') onChange('*');
    if (next === 'range' && inferred !== 'range') onChange(`${min}-${Math.min(min + 1, max)}`);
    if (next === 'step' && inferred !== 'step') onChange('*/2');
    if (next === 'specific' && inferred !== 'specific') onChange(String(min));
  }

  function numberPicker(label: L10n, number: number, low: number, high: number, update: (number: number) => void) {
    return (
      <label className="flex items-center gap-2 text-sm text-ink-2">
        {t(label)}
        <select value={number} onChange={(event) => update(Number(event.target.value))}
          className="h-10 min-w-16 rounded-md border border-line-strong bg-surface px-2 font-mono text-sm text-ink">
          {Array.from({ length: Math.max(0, high - low + 1) }, (_, index) => low + index)
            .concat(number < low || number > high ? [number] : [])
            .map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </label>
    );
  }

  function setStep(first: number, last: number, stride: number) {
    const range = first === stepMin && last === max ? '*' : `${first}-${last}`;
    onChange(`${range}/${stride}`);
  }

  function saveCustom() {
    if (/^\S+$/.test(custom.trim())) onChange(custom.trim().toUpperCase());
  }

  return (
    <div className="px-3 pb-4 pt-3 sm:px-4">
      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label={t({ zh: '字段设置方式', en: 'Field editing mode' })}>
        {MODES.filter((option) => field !== 'year' || option.id !== 'specific').map((option) => (
          <Button key={option.id} size="sm" variant="ghost" aria-pressed={mode === option.id}
            className={cn('border border-transparent', SELECTED)}
            onClick={() => selectMode(option.id)}>
            {t(option.label)}
          </Button>
        ))}
      </div>

      {mode === 'any' && (
        <p className="text-sm leading-relaxed text-ink-2">
          <code className="mr-2 rounded bg-surface-2 px-1.5 py-0.5 text-accent-strong">*</code>
          {t({ zh: '匹配本字段的所有取值。', en: 'Matches every value in this field.' })}
        </p>
      )}
      {(mode === 'range' || mode === 'step') && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {numberPicker({ zh: '从', en: 'From' }, start, min, canWrap || mode === 'step' ? max : end,
            (first) => mode === 'step' ? setStep(first, canWrap ? end : Math.max(first, end), step) : onChange(`${first}-${end}`))}
          {numberPicker({ zh: '到', en: 'To' }, end, canWrap ? min : start, max,
            (last) => mode === 'step' ? setStep(start, last, step) : onChange(`${start}-${last}`))}
          {mode === 'step' && numberPicker({ zh: '间隔', en: 'Step' }, step, 1, cronStepMax(field, dialect),
            (stride) => setStep(start, end, stride))}
        </div>
      )}
      {mode === 'specific' && (
        <>
          <div className="mb-2 flex items-center justify-between gap-2 text-xs text-ink-2">
            <span>{t({ zh: `已选 ${selected.size} 项`, en: `${selected.size} selected` })}</span>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => { setMode(undefined); onChange('*'); }}>
                {t({ zh: '全选', en: 'Select all' })}
              </Button>
              <Button size="sm" variant="ghost" disabled={!selected.size} onClick={() => onChange('*')}>
                {t({ zh: '清空', en: 'Clear' })}
              </Button>
            </div>
          </div>
          <div className={cn('grid gap-1.5', field === 'weekday'
            ? 'grid-cols-[repeat(auto-fit,minmax(3.5rem,1fr))]' : 'grid-cols-[repeat(auto-fit,minmax(2.55rem,1fr))]')}>
            {Array.from({ length: max - min + 1 }, (_, index) => min + index).map((option) => {
              const checked = selected.has(option);
              const name = field === 'weekday' ? WEEKDAYS[(option - min) % 7] : String(option).padStart(2, '0');
              return (
                <Button key={option} size="sm" aria-pressed={checked}
                  className={cn('px-0 font-mono', SELECTED)}
                  aria-label={field === 'weekday' ? `${name} (${option})` : name}
                  onClick={() => {
                    if (checked) selected.delete(option);
                    else selected.add(option);
                    onChange([...selected].sort((a, b) => a - b).join(',') || '*');
                  }}>{field === 'weekday' ? `${name} ${option}` : name}</Button>
              );
            })}
          </div>
        </>
      )}
      {mode === 'custom' && (
        <div className="space-y-2">
          <form className="flex items-center gap-2" onSubmit={(event) => { event.preventDefault(); saveCustom(); }}>
            <Input maxLength={600} value={custom} onChange={(event) => setCustom(event.target.value)} mono
              aria-label={t({ zh: '自定义字段值', en: 'Custom field value' })} />
            <Button type="submit" disabled={!/^\S+$/.test(custom.trim())}>{t({ zh: '应用', en: 'Apply' })}</Button>
          </form>
          {isDay && dialect !== 'linux' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(field === 'day' ? ['?', 'L', 'LW', '15W'] : ['?', 'FRIL', 'MON#2']).map((token) => (
                <Button key={token} size="sm" className="font-mono" onClick={() => { setCustom(token); onChange(token); }}>
                  {token}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
      <p className="mt-3 text-xs leading-relaxed text-ink-3">
        {t({ zh: `取值 ${min}–${max}`, en: `Values ${min}–${max}` })}
        {field === 'weekday' && ` · ${t(dialect === 'quartz' ? { zh: '1 = 周日', en: '1 = Sunday' } : { zh: '0 / 7 = 周日', en: '0 / 7 = Sunday' })}`}
        {mode === 'step' && ` · ${t({ zh: '步长在这个字段的范围内计算', en: 'Steps reset at the field boundary' })}`}
      </p>
    </div>
  );
}

export default function CronTool() {
  const { locale, t } = useI18n();
  const [dialect, setDialect] = useState<CronDialect>('linux');
  const [expressions, setExpressions] = useState<Partial<Record<CronDialect, string>>>({});
  const [drafts, setDrafts] = useState<Partial<Record<CronDialect, string>>>({});
  const [active, setActive] = useState<CronField>('minute');
  const [editorVersion, setEditorVersion] = useState(0);
  const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [zone, setZone] = useState('');
  const timeZone = zone || localZone;
  const config = CRON_DIALECTS[dialect];
  const expression = expressions[dialect] ?? cronPreset(START, dialect, DEFAULT_COUNTS[dialect]);
  const draft = drafts[dialect] ?? expression;
  const pending = draft !== expression;

  const parsed = useMemo(() => {
    try {
      return { data: parseCronSchedule(expression, dialect, timeZone), error: null };
    } catch (error) {
      return { data: null, error: toToolError(error) };
    }
  }, [expression, dialect, timeZone]);
  const [inputError, setInputError] = useState<ToolError | null>(null);
  const raw = expression.trim().split(/\s+/);
  const fields = parsed.data?.fields ?? raw;
  const keys = cronFields(fields.length);
  const field = keys.includes(active) ? active : 'minute';
  const fieldIndex = keys.indexOf(field);

  const displayFormat = useMemo(() => new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset',
  }), [timeZone]);
  const weekdayFormat = useMemo(() => new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en', {
    timeZone, weekday: 'short',
  }), [locale, timeZone]);
  const runs = (parsed.data?.nextRuns ?? []).map((date) => {
    const parts = Object.fromEntries(displayFormat.formatToParts(date).map(({ type, value }) => [type, value]));
    return {
      iso: date.toISOString(), day: `${parts.year}-${parts.month}-${parts.day}`,
      time: `${parts.hour}:${parts.minute}:${parts.second}`, weekday: weekdayFormat.format(date),
      offset: parts.timeZoneName,
    };
  });
  const hasOffsetChange = new Set(runs.map((run) => run.offset)).size > 1;
  const visibleRuns = pending || inputError ? [] : runs;
  const nextRunsText = visibleRuns.map((run) => `${run.day} ${run.time} ${run.offset}`).join('\n');
  const preview = parsed.data;
  const interval = Number(preview?.minuteInterval);
  const weekdays = preview?.weekdays?.map((date) => new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en', {
    timeZone: 'UTC', weekday: 'short',
  }).format(date)).join(locale === 'zh' ? '、' : ', ');
  const scheduleSummary = preview?.clockTime
    ? preview.everyDay
      ? t({ zh: `每天 ${preview.clockTime} 运行。`, en: `Runs daily at ${preview.clockTime}.` })
      : weekdays
        ? t({ zh: `每周的${weekdays}在 ${preview.clockTime} 运行。`, en: `Runs at ${preview.clockTime} on ${weekdays}.` })
        : t({ zh: `在匹配日期的 ${preview.clockTime} 运行。`, en: `Runs at ${preview.clockTime} on matching dates.` })
    : interval === 1
      ? t({ zh: '在匹配时段的每分钟开始时运行。', en: 'Runs at the start of every matching minute.' })
      : interval > 1
        ? t({ zh: `从每小时的第 0 分钟开始，每隔 ${interval} 分钟匹配一次。`, en: `Matches every ${interval} minutes within each hour, starting at minute 0.` })
        : null;
  const displayedError = inputError ?? parsed.error;
  const zoneLabel = t({ zh: '计算时区', en: 'Preview time zone' });

  function apply(next: string, resetEditor = true) {
    setExpressions({ ...expressions, [dialect]: next });
    setDrafts({ ...drafts, [dialect]: next });
    setInputError(null);
    if (resetEditor) setEditorVersion(editorVersion + 1);
  }

  function updateField(value: string) {
    const next = [...fields];
    next[fieldIndex] = value;
    if (dialect === 'quartz' && (field === 'day' || field === 'weekday')) {
      const peer = keys.indexOf(field === 'day' ? 'weekday' : 'day');
      if (value !== '?') next[peer] = '?';
      else if (next[peer] === '?') next[peer] = '*';
    }
    apply(next.join(' '), false);
  }

  function updateCount(count: number) {
    const next = Object.fromEntries(keys.map((key, index) => [key, fields[index]]));
    apply(cronFields(count).map((key) => next[key] ?? (key === 'second' ? '0' : '*')).join(' '));
  }

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @[54rem]:grid-cols-[minmax(0,1fr)_17.5rem] @[70rem]:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-xl border border-line bg-surface" aria-label={t({ zh: 'Cron 编辑器', en: 'Cron editor' })}>
            <div className="grid @[40rem]:grid-cols-[8.25rem_minmax(0,1fr)]">
              <div className="border-b border-line bg-surface-2 p-3 @[40rem]:border-r @[40rem]:border-b-0">
                <h2 className="mb-2 px-1 text-xs font-semibold text-ink-2">{t({ zh: '表达式类型', en: 'Scheduler' })}</h2>
                <div className="grid grid-cols-2 gap-1 sm:grid-cols-4 @[40rem]:grid-cols-1" role="group"
                  aria-label={t({ zh: '表达式类型', en: 'Scheduler' })}>
                  {DIALECTS.map((id) => (
                    <Button key={id} variant="ghost" size="sm" aria-pressed={dialect === id}
                      className={cn('justify-start px-2.5', SELECTED)}
                      onClick={() => { setDialect(id); setInputError(null); }}>
                      {CRON_DIALECTS[id].name}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="min-w-0">
                <div className="border-b border-line px-3 py-4 sm:px-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="cron-expression" className="text-sm font-semibold text-ink">Cron {t({ zh: '表达式', en: 'expression' })}</label>
                    {config.counts.length === 2 && (
                      <div className="flex gap-1" role="group" aria-label={t({ zh: '字段数量', en: 'Field count' })}>
                        {config.counts.map((count) => (
                          <Button key={count} size="sm" variant="ghost" aria-pressed={fields.length === count}
                            className={SELECTED}
                            onClick={() => updateCount(count)}>
                            {t({ zh: `${count} 字段`, en: `${count} fields` })}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                  <form className="mt-2 flex flex-wrap items-center gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      try {
                        parseCronSchedule(draft, dialect, timeZone);
                        apply(draft.trim());
                      } catch (error) {
                        setInputError(toToolError(error));
                      }
                    }}>
                    <div className="relative min-w-0 flex-1">
                      <Input id="cron-expression" className="pr-10" mono value={draft} maxLength={1200}
                        autoComplete="off" spellCheck={false} aria-invalid={Boolean(inputError)}
                        onChange={(event) => { setDrafts({ ...drafts, [dialect]: event.target.value }); setInputError(null); }} />
                      <div className="absolute right-1 top-1">
                        <CopyIconButton text={draft} label={{ zh: '复制表达式', en: 'Copy expression' }} />
                      </div>
                    </div>
                    <Button variant="primary" type="submit">{t({ zh: '解析', en: 'Parse' })}</Button>
                  </form>
                  <p className="mt-2 text-xs leading-relaxed text-ink-2">{t(config.rule)}</p>
                </div>

                <div className="px-3 pt-3 sm:px-4">
                  <h2 className="mb-2 text-xs font-semibold text-ink-2">{t({ zh: '表达式字段', en: 'Expression fields' })}</h2>
                  <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${keys.length}, minmax(0, 1fr))` }}
                    role="group" aria-label={t({ zh: '选择字段', en: 'Select a field' })}>
                    {keys.map((key, index) => (
                      <button key={key} type="button" aria-pressed={field === key}
                        aria-label={`${t(CRON_FIELDS[key].label)} ${fields[index]}`}
                        className={cn('min-w-0 rounded-md border border-line px-1 py-1.5 text-center hover:border-accent/50',
                          field === key ? 'border-accent/35 bg-accent-soft text-accent-strong' : 'bg-surface-2')}
                        onClick={() => setActive(key)}>
                        <span className="block truncate text-[11px] font-medium">{locale === 'zh' ? CRON_FIELDS[key].label.zh : SHORT_LABELS[key]}</span>
                        <code title={fields[index]} className="mt-0.5 block truncate text-sm font-semibold">{fields[index]}</code>
                      </button>
                    ))}
                  </div>
                </div>
                <FieldEditor key={`${dialect}-${field}-${editorVersion}`} field={field} dialect={dialect}
                  value={fields[fieldIndex]} onChange={updateField} />
              </div>
            </div>
            {displayedError && (
              <div className="border-t border-line px-3 py-3 sm:px-4">
                <ToolAlert tone="error" title={displayedError.localized} hint={displayedError.hint} />
              </div>
            )}
          </section>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">{t({ zh: '常用定时', en: 'Common schedules' })}</h2>
              <Button size="sm" variant="ghost" onClick={() => apply(cronPreset(START, dialect, DEFAULT_COUNTS[dialect]))}>
                <RotateCcw className="size-3.5" aria-hidden="true" />
                {t({ zh: '重置', en: 'Reset' })}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map(({ label, value }) => {
                const preset = cronPreset(value, dialect, keys.length);
                return <Button key={value} size="sm" aria-pressed={!pending && preset === expression} title={preset}
                  className={SELECTED}
                  onClick={() => apply(preset)}>{t(label)}</Button>;
              })}
            </div>
          </div>

          <details className="border-t border-line pt-3 text-xs text-ink-2">
            <summary className="cursor-pointer font-medium text-ink">{t({ zh: '为什么要选表达式类型？', en: 'Why choose a scheduler?' })}</summary>
            <p className="mt-2 max-w-[70ch] leading-relaxed">
              {t({ zh: '各调度器在 Cron 基础上增加了不同的字段和规则。比如星期字段的 1，Spring 表示周一，Quartz 表示周日。用 MON 等名称可减少歧义。', en: 'Schedulers extend Cron with different fields and matching rules. For example, weekday 1 is Monday in Spring and Sunday in Quartz. Names such as MON are unambiguous.' })}
            </p>
            <a href={config.docs} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-accent-strong hover:underline">
              {config.name} {t({ zh: '语法文档', en: 'syntax reference' })} <ArrowUpRight aria-hidden="true" className="size-3" />
            </a>
          </details>
        </div>

        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="border-b border-line bg-surface-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <CalendarClock aria-hidden="true" className="size-4 shrink-0 text-accent" />
                {t({ zh: '未来 5 次运行', en: 'Next 5 runs' })}
              </h2>
              <CopyIconButton text={nextRunsText} label={{ zh: '复制运行时间', en: 'Copy run times' }} />
            </div>
            <label className="mt-3 block text-xs font-medium text-ink-2">
              {zoneLabel}
              <select value={zone} onChange={(event) => setZone(event.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink">
                <option value="">{t({ zh: '浏览器本地时区', en: 'Browser time zone' })} · {localZone}</option>
                {TIME_ZONES.map(({ value, label }) => <option key={value} value={value}>{t(label)}{value !== 'UTC' && ` · ${value}`}</option>)}
                {ALL_TIME_ZONES.filter((value) => !TIME_ZONES.some((item) => item.value === value))
                  .map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
          </div>
          <div aria-live="polite">
            {visibleRuns.length ? (
              <>
                <ol className="divide-y divide-line px-4">
                  {visibleRuns.map((run) => (
                    <li key={run.iso} className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 py-3 text-xs">
                      <time dateTime={run.iso} title={run.offset} className="font-mono tabular-nums text-ink">
                        {run.day} <span className="font-semibold text-accent-strong">{run.time}</span>
                      </time>
                      <span className="ml-auto text-ink-2">{run.weekday}{hasOffsetChange && ` · ${run.offset}`}</span>
                    </li>
                  ))}
                </ol>
                {visibleRuns.length < 5 && <p className="border-t border-line px-4 py-3 text-xs text-ink-2">
                  {t({ zh: '该表达式剩余的运行次数少于 5 次。', en: 'This schedule has fewer than five remaining runs.' })}
                </p>}
              </>
            ) : (
              <p className="px-4 py-5 text-sm leading-relaxed text-ink-2">
                {inputError || parsed.error
                  ? t({ zh: '修正表达式后可查看运行时间。', en: 'Correct the expression to preview run times.' })
                  : pending
                    ? t({ zh: '点击「解析」预览刚输入的表达式。', en: 'Select Parse to preview your changes.' })
                    : t({ zh: '没有找到未来的匹配时间。', en: 'No future run times match this expression.' })}
              </p>
            )}
            {!pending && !inputError && (scheduleSummary || preview?.eitherDay) && (
              <div className="border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-2">
                {scheduleSummary}
                {preview?.eitherDay && ` ${t({ zh: '日期或星期满足其一即可。', en: 'Either day field can match.' })}`}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
