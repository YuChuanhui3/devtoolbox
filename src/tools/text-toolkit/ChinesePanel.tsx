import { SendToTool } from '@/components/tool/SendToTool';
import { useMemo, useState } from 'react';
import { convert, type Region } from '@/lib/chinese';
import { readings, plain } from '@/lib/pinyin';
import { useI18n } from '@/i18n/I18nProvider';
import { CopyButton } from '@/components/tool/ToolActions';
import { Select } from '@/components/ui/Select';
export default function ChinesePanel({
  value,
  onValueChange,
  roman,
}: {
  value: string;
  onValueChange: (v: string) => void;
  roman: boolean;
}) {
  const { t } = useI18n(),
    [dict, edit] = useState(''),
    [mode, set] = useState<Region>('tw'),
    [surname, toggle] = useState(false),
    [choices, choose] = useState<Record<number, string>>({});
  const rows = useMemo(() => (roman ? readings(value.slice(0, 5000), surname) : []), [roman, value, surname]);
  const words = rows.map((r, i) => (r.options.includes(choices[i]) ? choices[i] : r.value));
  const output = roman
    ? [words.join(' '), words.map(plain).join(' '), words.map((w) => plain(w)[0]).join('')].join('\n')
    : convert(value, mode, dict);
  const cls = 'w-full rounded-lg border border-line bg-transparent p-3';
  return (
    <section className="space-y-3 text-sm">
      {roman ? (
        <>
          <p>
            {t({
              zh: '用于 slug、排序和搜索索引。处理前 5000 个字符。',
              en: 'For slugs, sorting and search indexes. First 5000 characters.',
            })}
          </p>
          <label>
            <input
              type="checkbox"
              checked={surname}
              onChange={(e) => {
                toggle(e.target.checked);
                choose({});
              }}
            />{' '}
            {t({ zh: '姓氏优先', en: 'Surname first' })}
          </label>
        </>
      ) : (
        <>
          <Select value={mode} onChange={(e) => set(e.target.value as Region)}>
            {Object.entries({
              tw: '简 → 台繁',
              twp: '简 → 台繁（词组）',
              hk: '简 → 港繁',
              cn: '台繁 → 简',
            }).map(([k, zh], i) => (
              <option key={k} value={k}>
                {t({ zh, en: ['CN → TW', 'CN → TW (phrases)', 'CN → HK', 'TW → CN'][i] })}
              </option>
            ))}
          </Select>
          <textarea
            className={cls}
            placeholder={t({
              zh: '用户词典，每行 原词=替换词',
              en: 'Custom dictionary, one source=replacement per line',
            })}
            value={dict}
            onChange={(e) => edit(e.target.value)}
          />
        </>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <textarea
          rows={7}
          className={cls}
          aria-label={t({ zh: '输入', en: 'Input' })}
          value={value}
          onChange={(e) => {
            onValueChange(e.target.value);
            choose({});
          }}
        />
        <textarea
          className={cls}
          rows={7}
          aria-label={t({ zh: '输出', en: 'Output' })}
          readOnly
          value={output}
        />
      </div>
      <SendToTool text={output} />
      <CopyButton text={output} />
      <div className="flex max-h-64 flex-wrap gap-3 overflow-auto">
        {rows.map((r, i) => (
          <label className="grid text-center" key={i}>
            {r.char}
            {r.options.length === 1 ? (
              r.value.padStart(r.value.length + 1, ' ')
            ) : (
              <select
                className="border border-line"
                value={words[i]}
                onChange={(e) => choose({ ...choices, [i]: e.target.value })}
              >
                {r.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            )}
          </label>
        ))}
      </div>
    </section>
  );
}
