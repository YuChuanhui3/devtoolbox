import { useEffect, useRef } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { createMathfield, type MathfieldElement } from './mathfield';

export default function VisualEditor({ source, onChange, fieldRef, fontSize }: {
  source: string;
  fontSize: number;
  onChange: (source: string) => boolean;
  fieldRef: { current: MathfieldElement | null };
}) {
  const { t } = useI18n();
  const host = useRef<HTMLDivElement>(null);
  const currentSource = useRef(source);
  const change = useRef(onChange);
  currentSource.current = source;
  change.current = onChange;
  const label = t({ zh: '可视化公式编辑区', en: 'Visual formula editor' });

  useEffect(() => {
    const field = createMathfield(currentSource.current, label);
    field.className = 'block min-h-45 w-full rounded-md border border-line bg-surface p-2 text-ink focus-within:border-accent';
    const input = () => {
      const value = field.getValue('latex-without-placeholders');
      if (change.current(value)) currentSource.current = value;
      else field.value = currentSource.current;
    };
    field.addEventListener('input', input);
    host.current?.append(field);
    fieldRef.current = field;
    return () => {
      field.removeEventListener('input', input);
      field.remove();
      fieldRef.current = null;
    };
  }, [fieldRef, label]);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    field.style.fontSize = `${fontSize * 1.4}px`;
    if (field.getValue('latex-without-placeholders') !== source) field.value = source;
  }, [fieldRef, fontSize, source]);

  return <div ref={host} />;
}
