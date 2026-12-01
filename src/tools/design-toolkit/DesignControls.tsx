import { useId, useState, type ReactNode } from 'react';
import { useHref, useSearchParams } from 'react-router-dom';
import { Link2, RotateCcw } from 'lucide-react';
import { CopyButton, DownloadButton } from '@/components/tool/ToolActions';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { copyText } from '@/lib/clipboard';

export const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));
export const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
export const controlClass = 'w-full accent-accent';
export const canvasClass = 'relative flex min-h-68 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-2 p-7';

export function useDesignSettings<T>(initial: T, validate: (value: unknown) => value is T) {
  const [params] = useSearchParams();
  return useState(() => {
    try {
      const raw = params.get('settings');
      if (raw && raw.length < 6000) {
        const value: unknown = JSON.parse(raw);
        const restored = isRecord(value) ? { ...initial, ...value } : value;
        if (validate(restored)) return restored;
      }
    } catch {
      // Invalid shared settings fall back to the tool defaults.
    }
    return initial;
  });
}

export function Range({ label, value, onChange, min = 0, max = 100, unit = '' }: {
  label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; unit?: string;
}) {
  const { t } = useI18n();
  const id = useId();
  return <div className="space-y-1">
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={id} className="text-xs font-medium text-ink-2">{label}</label>
      <div className="flex items-center gap-1.5">
        <Input key={value} size="sm" mono type="number" min={min} max={max} defaultValue={value}
          className="w-20 text-right" aria-label={t({ zh: `${label}数值`, en: `${label} value` })}
          onBlur={(event) => {
            const input = event.currentTarget;
            const next = Number.isFinite(input.valueAsNumber) ? clamp(Math.round(input.valueAsNumber), min, max) : value;
            input.value = String(next);
            if (next !== value) onChange(next);
          }}
          onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
        {unit && <span aria-hidden="true" className="min-w-4 font-mono text-xs text-ink-3">{unit}</span>}
      </div>
    </div>
    <input id={id} className={controlClass} type="range" min={min} max={max} value={value}
      aria-valuetext={`${value}${unit}`} onChange={(event) => onChange(event.target.valueAsNumber)} />
  </div>;
}

export function Choice<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly [T, string][]; value: T; onChange: (value: T) => void;
}) {
  const id = useId();
  return <div className="space-y-1">
    <label className="block text-xs font-medium text-ink-2" htmlFor={id}>{label}</label>
    <Select size="sm" id={id} wrapperClassName="w-full" value={value} onChange={(event) => onChange(event.target.value as T)}>
      {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </Select>
  </div>;
}

export function Color({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const { t } = useI18n();
  const id = useId();
  return <div className="space-y-1">
    <label htmlFor={id} className="block text-xs font-medium text-ink-2">{label}</label>
    <div className="flex items-center gap-2">
      <input type="color" className="h-8 w-11 shrink-0 cursor-pointer rounded-md border border-line bg-surface p-0.5"
        aria-label={t({ zh: `选择${label}`, en: `Pick ${label}` })} value={value}
        onChange={(event) => onChange(event.target.value)} />
      <Input key={value} id={id} size="sm" mono defaultValue={value} className="min-w-0"
        onBlur={(event) => {
          const text = event.target.value.trim();
          const hex = text.startsWith('#') ? text : `#${text}`;
          const normalized = /^#[\da-f]{3}$/i.test(hex) ? '#' + Array.from(hex.slice(1), (char) => char.repeat(2)).join('') : hex;
          const next = isColor(normalized) ? normalized.toLowerCase() : value;
          event.target.value = next;
          if (next !== value) onChange(next);
        }}
        onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
    </div>
  </div>;
}

export function useCopyResult() {
  const { t } = useI18n();
  const toast = useToast();
  return async (value: string) => {
    if (await copyText(value)) toast.success(t({ zh: '已复制', en: 'Copied' }));
    else toast.error(t({ zh: '复制失败', en: 'Could not copy' }));
  };
}

export function DesignResult({ code, format = 'CSS', settings, mode, children, controls, actions, onReset }: {
  code: string; format?: string; settings: object; mode: string;
  children: ReactNode; controls: ReactNode; actions?: ReactNode; onReset: () => void;
}) {
  const { t } = useI18n();
  const copy = useCopyResult();
  const [params, setParams] = useSearchParams();
  const href = useHref({ search: new URLSearchParams({ mode, settings: JSON.stringify(settings) }).toString() });
  return <div className="grid items-start gap-4 lg:grid-cols-[minmax(260px,330px)_minmax(0,1fr)]">
    <Panel title={t({ zh: '参数', en: 'Settings' })} className="order-2 lg:order-1" bodyClassName="space-y-4"
      actions={<IconButton size="sm" label={t({ zh: '恢复默认参数', en: 'Reset settings' })} onClick={() => {
        onReset();
        if (params.has('settings')) {
          const search = new URLSearchParams(params);
          search.delete('settings');
          setParams(search, { replace: true });
        }
      }}>
        <RotateCcw className="size-3.5" aria-hidden="true" />
      </IconButton>}>{controls}</Panel>
    <Panel title={t({ zh: '预览与输出', en: 'Preview and output' })} className="order-1 lg:sticky lg:top-20 lg:order-2" noPadding
      actions={<IconButton size="sm" label={t({ zh: '复制配置链接', en: 'Copy settings link' })}
        onClick={() => void copy(new URL(href, window.location.href).href)}>
        <Link2 className="size-4" aria-hidden="true" />
      </IconButton>}>
      <div className="p-4">{children}</div>
      <div className="border-t border-line">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <span className="text-xs font-semibold text-ink-2">{format}</span>
          <div className="flex flex-wrap gap-1.5">
            <CopyButton text={code} label={{ zh: `复制 ${format}`, en: `Copy ${format}` }} />
            {format === 'CSS' && <DownloadButton filename={`${mode}.css`} content={`.shape {\n${code}\n}\n`}
              mime="text/css" label={{ zh: '下载 CSS', en: 'Download CSS' }} />}
            {actions}
          </div>
        </div>
        <pre className="code-scroll max-h-32 overflow-auto sm:max-h-56 border-t border-line bg-surface-2/60 p-4 font-mono text-xs leading-5 text-ink">{code}</pre>
      </div>
    </Panel>
  </div>;
}

export type Point = [number, number];

export function Handle({ label, point, onChange, axis, offset }: {
  label: string; point: Point; onChange: (point: Point) => void; axis?: 'x' | 'y'; offset?: Point;
}) {
  const move = (event: React.PointerEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget.parentElement!.getBoundingClientRect();
    const x = Math.round(clamp((event.clientX - bounds.left - (offset?.[0] ?? 0)) / bounds.width * 100));
    const y = Math.round(clamp((event.clientY - bounds.top - (offset?.[1] ?? 0)) / bounds.height * 100));
    onChange([axis === 'y' ? point[0] : x, axis === 'x' ? point[1] : y]);
  };
  return <button type="button" aria-label={label} title={label}
    className="absolute z-10 size-5 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-white bg-accent shadow outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
    style={{ left: `${point[0]}%`, top: `${point[1]}%`, marginLeft: offset?.[0], marginTop: offset?.[1], cursor: axis === 'x' ? 'ew-resize' : axis === 'y' ? 'ns-resize' : 'grab' }}
    onPointerDown={(event) => {
      if (event.button === 0) event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={(event) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
    }}
    onKeyDown={(event) => {
      const delta: Partial<Record<string, Point>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const step = delta[event.key];
      if (!step) return;
      event.preventDefault();
      const size = event.shiftKey ? 5 : 1;
      onChange([axis === 'y' ? point[0] : clamp(point[0] + step[0] * size), axis === 'x' ? point[1] : clamp(point[1] + step[1] * size)]);
    }} />;
}

export const isPercent = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 100;
export const isPoint = (value: unknown): value is Point => Array.isArray(value) && value.length === 2 && value.every(isPercent);
export const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export const isNumberIn = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && value >= min && value <= max;
