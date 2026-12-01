import { lazy, Suspense } from 'react';
import { ArrowLeftRight, FileCode2, ImageDown, Type } from 'lucide-react';
import { ToolkitTabs } from '@/components/tool/ToolkitTabs';
import { LazyPanel } from '@/components/tool/LazyPanel';
import { useToolkitMode } from '@/hooks/useToolkitMode';
import { useI18n } from '@/i18n/I18nProvider';

const Compress = lazy(() => import('./ImageCompressTool'));
const Convert = lazy(() => import('./ImageConvertTool'));
const Base64 = lazy(() => import('./ImageBase64Tool'));
const Ascii = lazy(() => import('./ImageAsciiTool'));
type Mode = 'compress' | 'convert' | 'base64' | 'ascii';

export default function ImageToolkitTool() {
  const { t } = useI18n();
  const [mode, setMode] = useToolkitMode<Mode>(['compress', 'convert', 'base64', 'ascii'], 'compress');
  return (
    <div className="space-y-4">
      <ToolkitTabs<Mode>
        value={mode}
        onChange={setMode}
        ariaLabel={t({ zh: '图片工作台模式', en: 'Image workbench mode' })}
        options={[
          { value: 'compress', label: t({ zh: '压缩与缩放', en: 'Compress & resize' }), icon: <ImageDown className="h-3.5 w-3.5" aria-hidden="true" /> },
          { value: 'convert', label: t({ zh: '格式转换', en: 'Convert' }), icon: <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" /> },
          { value: 'base64', label: t({ zh: 'Base64 互转', en: 'Base64' }), icon: <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" /> },
          { value: 'ascii', label: t({ zh: '图片转字符画', en: 'Image to ASCII' }), icon: <Type className="size-3.5" aria-hidden="true" /> },
        ]}
      />
      <p className="text-xs text-ink-3">{t({ zh: '图片在浏览器处理。各页签独立保留文件、参数和结果。', en: 'Images are processed in your browser. Each tab retains its own files, settings, and results.' })}</p>
      <Suspense fallback={<p role="status">{t({ zh: '正在加载图片工具…', en: 'Loading image tool…' })}</p>}>
        <LazyPanel active={mode === 'compress'}><Compress /></LazyPanel>
        <LazyPanel active={mode === 'convert'}><Convert /></LazyPanel>
        <LazyPanel active={mode === 'base64'}><Base64 active={mode === 'base64'} /></LazyPanel>
        <LazyPanel active={mode === 'ascii'}><Ascii /></LazyPanel>
      </Suspense>
    </div>
  );
}
