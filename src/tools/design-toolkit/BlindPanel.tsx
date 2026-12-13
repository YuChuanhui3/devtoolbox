import { useState } from 'react';
import { Color } from './DesignControls';
import { useI18n } from '@/i18n/I18nProvider';
import { simulate } from '@/lib/color-blind';
export default function BlindPanel() {
  const { t } = useI18n(),
    [base, set] = useState('#ff0000');
  return (
    <section className="space-y-4">
      <Color label={t({ zh: '原色', en: 'Original' })} value={base} onChange={set} />
      <div className="grid grid-cols-2 gap-4">
        {simulate(base).map((hex, i) => (
          <div key={i}>
            <div className="h-32 rounded-xl" style={{ background: hex }} />
            {t({
              zh: ['红色盲', '绿色盲', '蓝色盲', '全色盲'][i],
              en: ['Protanopia', 'Deuteranopia', 'Tritanopia', 'Achromatopsia'][i],
            })}{' '}
            · {hex}
          </div>
        ))}
      </div>
    </section>
  );
}
