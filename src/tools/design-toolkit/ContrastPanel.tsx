import { useState } from 'react';
import { Color } from './DesignControls';
import { useI18n } from '@/i18n/I18nProvider';
import { Button } from '@/components/ui/Button';
import { fixContrast, ratio } from '@/lib/contrast';
export default function ContrastPanel() {
  const { t } = useI18n(),
    [fg, set] = useState('#888888'),
    [bg, background] = useState('#ffffff');
  const score = ratio(fg, bg);
  return (
    <section className="space-y-4">
      <Color label={t({ zh: '前景', en: 'Foreground' })} value={fg} onChange={set} />
      <Color label={t({ zh: '背景', en: 'Background' })} value={bg} onChange={background} />
      <div className="rounded-xl p-8" style={{ background: bg, color: fg }}>
        <strong className="text-3xl">{score.toFixed(2)} : 1</strong>
        <p>{t({ zh: '清晰易读的正文示例', en: 'Sample body text for readability' })}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {[4.5, 3, 7, 4.5].map((goal, i) => (
          <span
            key={i}
            className={'rounded-lg p-2 text-sm ' + (score >= goal ? 'bg-green-500/15' : 'bg-red-500/15')}
          >
            {i < 2 ? 'AA' : 'AAA'} {i % 2 ? t({ zh: '大字', en: 'Large' }) : t({ zh: '正文', en: 'Body' })} ≥{' '}
            {goal} {score >= goal ? '✓' : '✗'}
          </span>
        ))}
      </div>
      <Button disabled={score >= 4.5} onClick={() => set(fixContrast(fg, bg))}>
        {t({ zh: '自动修复至 AA 正文', en: 'Fix for AA body text' })}
      </Button>
    </section>
  );
}
