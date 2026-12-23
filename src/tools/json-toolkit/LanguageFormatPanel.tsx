import { useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { detectLanguage } from './detectLanguage';
import { TransformTool } from '@/components/tool/TransformTool';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/i18n/I18nProvider';
import { FormatPanel } from './FormatPanel';

const samples = {
  Java: ['java', 'class Main{public static void main(String[] args){System.out.println("Hello");}}'],
  Python: ['py', 'def add(a,b):\n    return a+b\n\nprint(add(1,2))'],
  Rust: ['rs', 'fn main(){let numbers=vec![1,2,3];println!("{:?}",numbers);}'],
  C: ['c', '#include <stdio.h>\nint main(void){puts("Hello");return 0;}'],
  'C++': ['cpp', '#include <iostream>\nint main(){std::cout<<"Hello"<<std::endl;}'],
  Go: ['go', 'package main\nimport "fmt"\nfunc main(){fmt.Println("Hello")}'],
} as const;
type Language = keyof typeof samples;

async function formatCode(lang: Language, source: string) {
  if (lang === 'Rust') return (await import('./rustFormat')).formatRust(source);
  if (lang === 'Python') {
    const ruff = await import('@wasm-fmt/ruff_fmt/vite');
    await ruff.default();
    return ruff.format(source);
  }
  if (lang === 'Go') {
    const go = await import('@wasm-fmt/gofmt/vite');
    await go.default();
    return go.format(source);
  }
  const clang = await import('@wasm-fmt/clang-format/vite');
  await clang.default();
  return clang.format(source, 'Main.' + samples[lang][0], 'Google');
}

export function LanguageFormatPanel(props: ComponentProps<typeof FormatPanel>) {
  const { t } = useI18n();
  const [choice, setChoice] = useState<Language | 'JSON' | 'auto'>('auto');
  const detected = useMemo(() => choice === 'auto' ? detectLanguage(props.input) : null, [choice, props.input]);
  const lang = detected ?? (choice === 'auto' ? 'JSON' : choice);
  const root = useRef<HTMLDivElement>(null);
  const caret = useRef<[number, number] | null>(null);
  // Switching editors during typing replaces the textarea. Preserve its selection.
  useLayoutEffect(() => {
    const selection = caret.current;
    caret.current = null;
    if (!selection || !props.active || document.activeElement !== document.body) return;
    const field = root.current?.querySelector('textarea');
    field?.focus({ preventScroll: true });
    field?.setSelectionRange(...selection);
  });
  const auto = t({ zh: '自动检测', en: 'Auto' });
  const label = t({ zh: '格式化语言', en: 'Language' });
  return (
    <div className="space-y-3" ref={root} onChangeCapture={event => {
      const field = event.target;
      if (field instanceof HTMLTextAreaElement) caret.current = [field.selectionStart, field.selectionEnd];
    }}>
      <div className="flex items-center justify-center gap-3 text-sm font-medium text-ink-2">
        {label}
        <Select aria-label={label} value={choice} wrapperClassName="w-48"
          onChange={e => setChoice(e.target.value as typeof choice)}>
          <option value="auto">{detected ? auto + ' · ' + detected : auto}</option>
          <option value="JSON">JSON</option>
          {Object.keys(samples).map(name => <option key={name} value={name}>{name}</option>)}
        </Select>
      </div>
      {lang === 'JSON' ? <FormatPanel {...props} /> : (
        <TransformTool key={lang} active={props.active} value={props.input} onValueChange={props.setInput}
          transform={source => formatCode(lang, source)} showSwap={false}
          actionLabel={{ zh: '格式化', en: 'Format' }}
          sample={samples[lang][1]} autoRunSample
          inputLabel={{ zh: lang + ' 源码', en: lang + ' source' }}
          outputLabel={{ zh: '格式化结果', en: 'Formatted code' }}
          outputEmptyText={{ zh: '点击「格式化」或按 Ctrl / ⌘ + Enter', en: 'Click Format or press Ctrl / ⌘ + Enter' }}
          successMessage={{ zh: '格式化完成', en: 'Formatted' }}
          outputFilename={'formatted.' + samples[lang][0]} />
      )}
    </div>
  );
}
