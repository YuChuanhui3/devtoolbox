import { useId, useRef, useState, type RefObject } from 'react';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/cn';
import { commands, maxSourceLength } from './source';

const colors = ['text-accent-strong', 'text-ink-3', 'text-warn'] as const;
function highlight(source: string) {
  return source.split(/(\\(?:[A-Za-z]+|[^\n])|%[^\n]*|[{}_[\]^&])/).map((part, index) => {
    if (index % 2 === 0) return part;
    const color = part.startsWith('\\') ? colors[0] : part.startsWith('%') ? colors[1] : colors[2];
    return <span key={index} className={color}>{part}</span>;
  });
}

export default function SourceEditor({ input, source, onChange, wrap, syntax, autocomplete, fontSize }: {
  input: RefObject<HTMLTextAreaElement | null>;
  source: string;
  onChange: (source: string) => void;
  wrap: boolean;
  syntax: boolean;
  autocomplete: boolean;
  fontSize: number;
}) {
  const { t } = useI18n();
  const suggestionsId = useId();
  const overlay = useRef<HTMLPreElement>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const match = autocomplete && cursor !== null ? source.slice(0, cursor).match(/\\[a-zA-Z]+$/)?.[0] : '';
  const suggestions = match ? commands.filter((command) => command.startsWith(match) && command !== match).slice(0, 5) : [];
  const styles = { fontSize: `${fontSize}px`, lineHeight: 1.65 };

  const complete = (command: string) => {
    if (!input.current || !match || cursor === null) return;
    const before = source.slice(0, cursor - match.length);
    const next = before + command + ' ' + source.slice(cursor);
    if (next.length > maxSourceLength) return;
    onChange(next);
    setCursor(null);
    requestAnimationFrame(() => {
      const caret = before.length + command.length + 1;
      input.current?.focus();
      input.current?.setSelectionRange(caret, caret);
    });
  };

  const textClass = cn('m-0 min-h-46 w-full border border-transparent p-3 font-mono [tab-size:2]',
    wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre');

  return <div className="space-y-2">
    <div className="relative rounded-md border border-line bg-surface focus-within:border-accent">
      {syntax && <pre ref={overlay} aria-hidden="true" style={styles}
        className={cn(textClass, 'pointer-events-none absolute inset-0 overflow-hidden text-ink forced-colors:hidden')}>
        {highlight(source)}{'\n'}
      </pre>}
      <textarea ref={input} value={source} onChange={(event) => {
        onChange(event.target.value);
        setCursor(event.target.selectionStart);
      }} onSelect={(event) => setCursor(event.currentTarget.selectionStart === event.currentTarget.selectionEnd ? event.currentTarget.selectionStart : null)}
        onScroll={(event) => {
          if (!overlay.current) return;
          overlay.current.scrollTop = event.currentTarget.scrollTop;
          overlay.current.scrollLeft = event.currentTarget.scrollLeft;
        }} onKeyDown={(event) => {
          if (event.key === 'Escape') setCursor(null);
        }}
        spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap={wrap ? 'soft' : 'off'}
        maxLength={maxSourceLength} style={styles} aria-label={t({ zh: 'LaTeX 源码', en: 'LaTeX source' })}
        aria-controls={suggestions.length ? suggestionsId : undefined}
        className={cn(textClass, 'code-scroll relative block h-46 resize-y bg-transparent outline-none caret-ink',
          syntax ? 'text-transparent selection:bg-accent/25 forced-colors:text-ink' : 'text-ink')} />
    </div>
    {suggestions.length > 0 && <div id={suggestionsId} role="group" aria-label={t({ zh: '命令建议', en: 'Command suggestions' })} className="flex flex-wrap gap-1">
      {suggestions.map((command) => <Button key={command} size="sm" onClick={() => complete(command)} className="font-mono">{command}</Button>)}
    </div>}
  </div>;
}
