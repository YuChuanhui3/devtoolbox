import { useState, useEffect } from 'react';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { ToolkitTabs } from '@/components/tool/ToolkitTabs';
import { useI18n } from '@/i18n/I18nProvider';
import { surface } from '@/lib/ico';
import { downloadBlob } from '@/lib/download';
import { faviconZip } from '@/lib/favicon';
import icons from '@/data/feather.json';
import { Color, Range } from './design-toolkit/DesignControls';
export default function FaviconTool() {
  const { t } = useI18n(),
    [mode, set] = useState('text'),
    [bg, background] = useState('#4655bb'),
    [fg, foreground] = useState('#ffffff'),
    [clear, toggle] = useState(false),
    [radius, round] = useState(24),
    [pad, inset] = useState(16),
    [value, edit] = useState('D'),
    [icon, pick] = useState(icons.star),
    [file, upload] = useState<File>(),
    [image, show] = useState<HTMLCanvasElement>(),
    [error, fail] = useState(false);
  useEffect(() => {
    let live = true,
      url = '';
    fail(false);
    show(undefined);
    const ctx = surface(512),
      side = 512 * (1 - pad / 50);
    if (!clear) {
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(0, 0, 512, 512, (512 * radius) / 100);
      ctx.fill();
    }
    if (mode === 'text') {
      if (!value.trim()) return;
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold ' + side + 'px system-ui';
      ctx.fillText(value, 256, 245, side);
      show(ctx.canvas);
      return;
    }
    if (mode === 'upload' && !file) return;
    const source =
      mode === 'upload' ? file! : new Blob([icon.replace('currentColor', fg)], { type: 'image/svg+xml' });
    const img = new Image();
    img.onload = () => {
      if (!live) return;
      const scale = side / Math.max(img.naturalWidth, img.naturalHeight),
        w = img.naturalWidth * scale,
        h = img.naturalHeight * scale;
      ctx.drawImage(img, (512 - w) / 2, (512 - h) / 2, w, h);
      show(ctx.canvas);
    };
    img.onerror = () => live && fail(true);
    img.src = url = URL.createObjectURL(source);
    return () => {
      live = false;
      URL.revokeObjectURL(url);
    };
  }, [mode, bg, fg, clear, radius, pad, value, icon, file]);
  const src = image?.toDataURL();
  return (
    <div className="space-y-4">
      <ToolkitTabs
        value={mode}
        onChange={set}
        ariaLabel="Favicon"
        options={[
          { value: 'text', label: t({ zh: '字符', en: 'Text' }) },
          { value: 'icon', label: t({ zh: '图标', en: 'Icons' }) },
          { value: 'upload', label: 'PNG / SVG' },
        ]}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title={t({ zh: '样式', en: 'Style' })} bodyClassName="space-y-4 p-4">
          {mode === 'text' ? (
            <input
              className="rounded border border-line p-2"
              aria-label="Favicon"
              value={value}
              onChange={(e) => edit(Array.from(e.target.value).slice(0, 2).join(''))}
            />
          ) : mode === 'icon' ? (
            <div className="flex flex-wrap gap-2">
              {Object.entries(icons).map(([k, v]) => (
                <button
                  className="rounded bg-white p-2"
                  key={k}
                  aria-pressed={v === icon}
                  onClick={() => pick(v)}
                >
                  <img alt={k} src={'data:image/svg+xml,' + encodeURIComponent(v)} />
                </button>
              ))}
            </div>
          ) : (
            <input
              className="max-w-full"
              type="file"
              accept="image/png,image/svg+xml"
              onChange={(e) => upload(e.target.files?.[0])}
            />
          )}
          {mode !== 'upload' && (
            <Color label={t({ zh: '前景色', en: 'Foreground' })} value={fg} onChange={foreground} />
          )}
          <label>
            <input type="checkbox" checked={clear} onChange={(e) => toggle(e.target.checked)} />{' '}
            {t({ zh: '透明背景', en: 'Transparent' })}
          </label>
          {!clear && (
            <>
              <Color label={t({ zh: '背景色', en: 'Background' })} value={bg} onChange={background} />
              <Range
                label={t({ zh: '圆角', en: 'Radius' })}
                value={radius}
                max={50}
                unit="%"
                onChange={round}
              />
            </>
          )}
          <Range label={t({ zh: '内边距', en: 'Padding' })} value={pad} max={45} unit="%" onChange={inset} />
        </Panel>
        <Panel title={t({ zh: '预览', en: 'Preview' })} bodyClassName="space-y-5 p-4">
          {src &&
            [16, 16, 60].map((size, i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg border border-line p-3">
                <img alt="" src={src} width={size} height={size} />
                {t({
                  zh: ['浏览器标签页', '书签栏', 'iOS 主屏'][i],
                  en: ['Browser tab', 'Bookmarks', 'iOS Home Screen'][i],
                })}
              </div>
            ))}
          {error && <p role="alert">{t({ zh: '图片处理失败', en: 'Image processing failed' })}</p>}
          <Button
            disabled={!image}
            onClick={() =>
              image &&
              faviconZip(image)
                .then((b) => downloadBlob('favicon.zip', b))
                .catch(() => fail(true))
            }
          >
            {t({ zh: '下载 ZIP', en: 'Download ZIP' })}
          </Button>
        </Panel>
      </div>
    </div>
  );
}
