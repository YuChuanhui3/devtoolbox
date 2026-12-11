import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/cn';
import { effectGroups, textureOptions, type EffectGroup } from './effects';
import type { HandwritingSettings } from './render';

const groups = Object.keys(effectGroups) as EffectGroup[];

export default function EffectPicker({ value, onChange }: {
  value: HandwritingSettings['specialEffect'];
  onChange: (value: HandwritingSettings['specialEffect']) => void;
}) {
  const { t } = useI18n();
  const [group, setGroup] = useState<EffectGroup>('light');
  const active = value ? t(textureOptions[value.group][value.variant].label) : '';
  return <div className="space-y-3">
    <Segmented<EffectGroup> size="sm" value={group} onChange={setGroup}
      ariaLabel={t({ zh: '特殊效果类别', en: 'Special effect category' })}
      options={groups.map((id) => ({ value: id, label: t(effectGroups[id]) }))} />
    <div className="grid grid-cols-6 gap-2" role="group" aria-label={t(effectGroups[group])}>
      {textureOptions[group].map((photo, variant) => {
        const selected = value?.group === group && value.variant === variant;
        const label = t(photo.label);
        return <button key={`${group}-${variant}`} type="button" aria-label={label} aria-pressed={selected} title={label}
          className={cn('min-w-0 overflow-hidden rounded-md border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
            selected ? 'border-accent ring-2 ring-accent' : 'border-line hover:border-accent')}
          onClick={() => onChange(selected ? null : { group, variant })}>
          <span className="block bg-[#faf5e9]">
            <img src={photo.url} alt="" className="block aspect-[90/104] w-full" style={{ transform: `scale(${photo.x}, ${photo.y})` }} />
          </span>
        </button>;
      })}
    </div>
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <span className="text-xs text-ink-3" aria-live="polite">{value
        ? t({ zh: `已应用 ${active}`, en: `Applied ${active}` })
        : t({ zh: '无特殊效果', en: 'No special effect' })}</span>
      {value && <Button size="sm" variant="ghost" onClick={() => onChange(null)}>
        {t({ zh: '清除效果', en: 'Clear effect' })}
      </Button>}
    </div>
  </div>;
}
