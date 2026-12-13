import { useState } from 'react';
import { chinaSample } from '@/lib/china-test';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/tool/ToolActions';
import { useI18n } from '@/i18n/I18nProvider';
export default function ChinaPanel() {
  const { t } = useI18n(),
    [value, set] = useState(chinaSample);
  return (
    <div className="space-y-4">
      <p>
        {t({
          zh: '姓名、手机号、统一社会信用代码和段落仅供测试。号码可能与真人重合，请勿联系。',
          en: 'Name, phone, credit code and paragraph for tests only. Numbers may exist. Do not contact.',
        })}
      </p>
      <pre className="whitespace-pre-wrap rounded-lg border border-line p-4">{value}</pre>
      <Button onClick={() => set(chinaSample())}>{t({ zh: '重新生成', en: 'Regenerate' })}</Button>{' '}
      <CopyButton text={value} />
    </div>
  );
}
