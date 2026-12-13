import { useI18n } from '@/i18n/I18nProvider';
import { Button } from '@/components/ui/Button';
import type { HandwritingSettings } from './render';

const sliders = [
  ['correction', { zh: '随机勾画涂改概率', en: 'Random corrections' }, 3],
  ['jitter', { zh: '文字位置凌乱度', en: 'Position irregularity' }, 10],
  ['stroke', { zh: '字体笔画凌乱度', en: 'Stroke irregularity' }, 5],
] as const;

export default function Realism({ settings, update }: {
  settings: HandwritingSettings;
  update: (s: HandwritingSettings) => void;
}) {
  const { t } = useI18n();
  function adjust(change: Partial<HandwritingSettings>) {
    const next = { ...settings, ...change };
    next.variation = Boolean(next.correction || next.jitter || next.stroke || next.inkFade || next.rotation);
    update(next);
  }
  return <section className="space-y-4 border-t border-line py-4">
    <div className="flex flex-wrap items-center gap-2">
      <h3 className="mr-auto text-sm font-medium">{t({ zh: '手写拟真', en: 'Handwriting realism' })}</h3>
      <Button size="sm" variant="ghost" onClick={() => adjust({ correction: 3, jitter: 10, stroke: 5 })}>{t({ zh: '推荐值', en: 'Suggested' })}</Button>
      <Button size="sm" variant="ghost" onClick={() => adjust({ seed: settings.seed + 1 })}>{t({ zh: '换一组笔迹', en: 'Shuffle' })}</Button>
      <Button size="sm" variant="ghost" onClick={() => adjust({ correction: 0, jitter: 0, stroke: 0, rotation: 0, inkFade: 0 })}>{t({ zh: '归零', en: 'Zero' })}</Button>
    </div>
    {sliders.map(([key, label, suggested]) => <div key={key} className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span>{t(label)}</span><output className="font-mono text-accent">{settings[key]}%</output>
      </div>
      <input aria-label={t(label)} className="block w-full cursor-pointer accent-accent" type="range"
        min={0} max={100} value={settings[key]} onChange={e => adjust({ [key]: e.target.valueAsNumber })} />
      <div className="flex justify-between text-xs text-ink-3"><span>0%</span>
        <button type="button" className="cursor-pointer text-accent" onClick={() => adjust({ [key]: suggested })}>
          {t({ zh: '推荐', en: 'Suggested' })} {suggested}%
        </button><span>100%</span>
      </div>
    </div>)}
    <p className="text-xs leading-relaxed text-ink-3">{t({ zh: '涂改会划去误写的汉字，在右上方补写原字。正文保持不变。', en: 'Corrections cross out a mistaken Chinese character and add the original above it. Your text stays intact.' })}</p>
  </section>;
}
