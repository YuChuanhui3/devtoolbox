import ChinaPanel from './identity-toolkit/ChinaPanel'
import { CreditCard, MapPin } from 'lucide-react';
import { ToolkitTabs } from '@/components/tool/ToolkitTabs';
import { useI18n } from '@/i18n/I18nProvider';
import { useToolkitMode } from '@/hooks/useToolkitMode';
import { LazyPanel } from '@/components/tool/LazyPanel';
import { AddressPanel } from './identity-toolkit/AddressPanel';
import { CardPanel } from './identity-toolkit/CardPanel';

type IdentityToolkitMode = 'card' | 'address'|'china';

export default function IdentityToolkitTool() {
  const { t } = useI18n();
  const [mode, setMode] = useToolkitMode<IdentityToolkitMode>(['card', 'address','china'], 'card');

  return (
    <div className="space-y-4">
      <ToolkitTabs<IdentityToolkitMode>
          value={mode}
          onChange={setMode}
          ariaLabel={t({ zh: '虚拟身份类型', en: 'Virtual identity type' })}
          options={[
            {
              value: 'card',
              label: t({ zh: '虚拟银行卡', en: 'Bank Card' }),
              icon: <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />,
            },
            {
              value: 'address',
              label: t({ zh: '虚拟地址', en: 'Identity Profile' }),
              icon: <MapPin className="h-3.5 w-3.5" aria-hidden="true" />,
            },
          {value:'china',label:t({zh:'中文测试数据',en:'Chinese test data'}),icon:<MapPin size={14}/>},
          ]}
      />

      <LazyPanel active={mode === 'card'}>
        <CardPanel active={mode === 'card'} />
      </LazyPanel>
      <LazyPanel active={mode === 'address'}>
        <AddressPanel active={mode === 'address'} />
      </LazyPanel>

      <LazyPanel active={mode==='china'}><ChinaPanel/></LazyPanel>
      <p className="text-center text-[11px] leading-5 text-ink-3">
        {t({
          zh: '银行卡、多国身份与中文测试数据 · 切换模式不会丢失各自的生成结果',
          en: 'Bank cards, international profiles and Chinese test data · switching modes keeps each panel\'s generated results',
        })}
      </p>
    </div>
  );
}
