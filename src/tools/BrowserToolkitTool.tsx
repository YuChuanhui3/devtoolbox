import { lazy, Suspense } from 'react';
import { Cookie, Library, MonitorSmartphone, ScanSearch, ShieldCheck, Shuffle } from 'lucide-react';
import { ToolkitTabs } from '@/components/tool/ToolkitTabs';
import { useI18n } from '@/i18n/I18nProvider';
import { useToolkitMode } from '@/hooks/useToolkitMode';
import { LazyPanel } from '@/components/tool/LazyPanel';
import { BrowserInfoPanel } from './browser-toolkit/BrowserInfoPanel';
import { CookiePanel } from './browser-toolkit/CookiePanel';

const RandomUaPanel = lazy(() => import('./browser-toolkit/RandomUaPanel').then(({ RandomUaPanel }) => ({ default: RandomUaPanel })));
const UaCollectionPanel = lazy(() => import('./browser-toolkit/UaCollectionPanel').then(({ UaCollectionPanel }) => ({ default: UaCollectionPanel })));
const UaParserPanel = lazy(() => import('./browser-toolkit/UaParserPanel'));

const RiskPanel = lazy(() => import('./browser-toolkit/RiskPanel'));

const tabs = [
  { value: 'info', label: { zh: '浏览器信息', en: 'Browser Info' }, icon: MonitorSmartphone, Panel: BrowserInfoPanel },
  { value: 'cookie', label: 'Cookie', icon: Cookie, Panel: CookiePanel },
  { value: 'random', label: { zh: '随机 UA', en: 'Random UA' }, icon: Shuffle, Panel: RandomUaPanel },
  { value: 'collection', label: { zh: 'UA 大全', en: 'UA Library' }, icon: Library, Panel: UaCollectionPanel },
  { value: 'parser', label: { zh: 'UA 解析', en: 'UA Parser' }, icon: ScanSearch, Panel: UaParserPanel },
  { value: 'risk', label: { zh: '环境自检', en: 'Risk Score' }, icon: ShieldCheck, Panel: RiskPanel },
] as const;

const modes = tabs.map(({ value }) => value);

export default function BrowserToolkitTool() {
  const { t } = useI18n();
  const [mode, setMode] = useToolkitMode(modes, 'info');

  return (
    <div className="space-y-4">
      <ToolkitTabs
        value={mode}
        onChange={setMode}
        ariaLabel={t({ zh: '浏览器检测类型', en: 'Browser inspection type' })}
        options={tabs.map(({ value, label, icon: Icon }) => ({
          value,
          label: t(label),
          icon: <Icon className="size-3.5" aria-hidden="true" />,
        }))}
      />

      <Suspense fallback={<p role="status">{t({ zh: '正在加载浏览器工具…', en: 'Loading browser tool…' })}</p>}>
        {tabs.map(({ value, Panel }) => (
          <LazyPanel key={value} active={mode === value}>
            <Panel active={mode === value} />
          </LazyPanel>
        ))}
      </Suspense>
    </div>
  );
}
