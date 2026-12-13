import { lazy, Suspense } from 'react';
import { Circle, Layers, Palette, Radius, Scissors, Waves } from 'lucide-react';
import { LazyPanel } from '@/components/tool/LazyPanel';
import { ToolkitTabs } from '@/components/tool/ToolkitTabs';
import { useI18n } from '@/i18n/I18nProvider';
import { useSearchParams } from 'react-router-dom';

const tabs = [
  { value: 'radius', zh: '异形圆角', en: 'Border radius', icon: Radius, Panel: lazy(() => import('./design-toolkit/RadiusPanel')) },
  { value: 'gradient', zh: 'CSS 渐变', en: 'CSS gradient', icon: Layers, Panel: lazy(() => import('./design-toolkit/GradientPanel')) },
  { value: 'clip', zh: 'CSS 裁剪', en: 'CSS clip path', icon: Scissors, Panel: lazy(() => import('./design-toolkit/ClipPanel')) },
  { value: 'divider', zh: 'SVG 分隔线', en: 'SVG divider', icon: Waves, Panel: lazy(() => import('./design-toolkit/DividerPanel')) },
  { value: 'neumorphism', zh: '新拟态', en: 'Neumorphism', icon: Circle, Panel: lazy(() => import('./design-toolkit/NeumorphismPanel')) },
  { value: 'color', zh: '颜色转换', en: 'Color Converter', icon: Palette, Panel: lazy(() => import('./design-toolkit/ColorPanel')) },
  { value: 'palette', zh: '调色板', en: 'Palette', icon: Palette, Panel: lazy(() => import('./design-toolkit/PalettePanel')) },
  { value: 'contrast', zh: '对比度', en: 'Contrast', icon: Palette, Panel: lazy(() => import('./design-toolkit/ContrastPanel')) },
  { value: 'blind', zh: '色盲模拟', en: 'Color blindness', icon: Palette, Panel: lazy(() => import('./design-toolkit/BlindPanel')) },
] as const;

export default function DesignToolkitTool() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const mode = tabs.find((tab) => tab.value === params.get('mode'))?.value ?? 'radius';
  const setMode = (next: typeof mode) => {
    if (next === mode) return;
    const search = new URLSearchParams(params);
    search.delete('settings');
    if (next === 'radius') search.delete('mode');
    else search.set('mode', next);
    setParams(search);
  };
  return <div className="space-y-4">
    <ToolkitTabs value={mode} onChange={setMode} ariaLabel={t({ zh: '前端设计工具', en: 'Frontend design tools' })}
      options={tabs.map(({ value, zh, en, icon: Icon }) => ({
        value, label: t({ zh, en }), icon: <Icon className="size-3.5" aria-hidden="true" />,
      }))} />
    <Suspense fallback={<p role="status">{t({ zh: '正在加载设计工具…', en: 'Loading design tool…' })}</p>}>
      {tabs.map(({ value, Panel }) => <LazyPanel key={value} active={value === mode}><Panel /></LazyPanel>)}
    </Suspense>
  </div>;
}
