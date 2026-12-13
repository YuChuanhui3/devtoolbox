import { useState } from 'react';
import { Color } from './DesignControls';
import { useI18n } from '@/i18n/I18nProvider';
import { CopyButton } from '@/components/tool/ToolActions';
import { Select } from '@/components/ui/Select';
import { harmony, shades, exportsFor, type Scheme } from '@/lib/color-harmony';
import colors from '@/data/chinese-colors.json';
export default function PalettePanel() {
  const { t } = useI18n(),
    [base, set] = useState('#4753b8'),
    [scheme, choose] = useState<Scheme>('analogous');
  const palette = harmony(base, scheme);
  const swatches = (items: string[]) => (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
      {items.map((hex, i) => (
        <button key={i} onClick={() => set(hex)} className="text-xs">
          <span className="block h-16 rounded-lg" style={{ background: hex }} />
          {hex}
        </button>
      ))}
    </div>
  );
  return (
    <section className="space-y-4 text-sm">
      <Color label={t({ zh: '基色', en: 'Base' })} value={base} onChange={set} />
      <Select value={scheme} onChange={(e) => choose(e.target.value as Scheme)}>
        {Object.entries({
          complementary: '互补色',
          analogous: '类似色',
          triadic: '三角色',
          tetradic: '四角色',
          splitComplementary: '分裂互补色',
          monochromatic: '单色',
        }).map(([en, zh]) => (
          <option key={en} value={en}>
            {t({ zh, en })}
          </option>
        ))}
      </Select>
      {swatches(palette)}
      <div className="flex flex-wrap gap-2">
        {Object.entries(exportsFor(palette)).map(([label, text]) => (
          <CopyButton key={label} text={text} label={{ zh: '复制 ' + label, en: 'Copy ' + label }} />
        ))}
      </div>
      <h3>{t({ zh: '明暗阶梯', en: 'Tints and shades' })}</h3>
      {swatches(shades(base))}
      <details>
        <summary>
          {t({ zh: '中国传统色', en: 'Traditional Chinese colors' })} · {colors.length}
        </summary>
        <div className="grid max-h-96 grid-cols-3 gap-3 overflow-auto sm:grid-cols-6">
          {colors.map((c) => (
            <button key={c.id} title={t({ zh: c.intro || c.name, en: c.nameEn })} onClick={() => set(c.hex)}>
              <span className="block h-12 rounded" style={{ background: c.hex }} />
              {t({ zh: c.name, en: c.nameEn })}
              <br />
              {c.hex}
            </button>
          ))}
        </div>
      </details>
    </section>
  );
}
