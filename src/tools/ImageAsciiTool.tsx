import { useEffect, useMemo, useRef, useState } from 'react';
import { ImageDropzone } from '@/components/tool/ImageDropzone';
import { CopyButton, DownloadButton, SampleButton } from '@/components/tool/ToolActions';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { useI18n } from '@/i18n/I18nProvider';
import { loadImage, MAX_DECODED_PIXELS, validateImageFile } from '@/lib/image';
import { Choice, Color, Range } from './design-toolkit/DesignControls';

const shades = '@%#*+=-:. ';
const escapeHtml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
type Order = 'sequence' | 'random';
type Mode = 'ascii' | 'color';
const fonts = ['monospace', 'Courier New', 'Menlo'] as const;
type Font = typeof fonts[number];
const appearance = { foreground: '#0f172a', background: '#ffffff', fontSize: 12, spacing: 100, ratio: 50, font: 'monospace' as Font };
type Source = ImageBitmap | HTMLImageElement | HTMLCanvasElement;

function createArt(source: Source, columns: number, color: boolean, invert: boolean, letters: string, order: Order, ramp: string, ratio: number, background: string) {
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = Math.min(200, Math.max(1, Math.round(source.height / source.width * columns * ratio / 100)));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '';
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const glyphs = Array.from(letters.replace(/[\u0000-\u001f\u007f]/g, ''));
  if (!glyphs.length) glyphs.push('X');
  const density = Array.from(ramp.replace(/[\u0000-\u001f\u007f]/g, '') || shades);
  return Array.from({ length: canvas.height }, (_, row) => {
    const line: string[] = [];
    for (let column = 0; column < columns; column += 1) {
      const index = row * columns + column;
      const offset = index * 4;
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      if (color) {
        // A deterministic shuffle keeps the preview and export identical.
        const mixed = Math.imul(index + 1, 2654435761);
        const glyph = glyphs[(order === 'random' ? ((mixed ^ (mixed >>> 16)) >>> 0) : index) % glyphs.length];
        line.push(`<span style="color:rgb(${invert ? 255 - r : r} ${invert ? 255 - g : g} ${invert ? 255 - b : b})">${escapeHtml(glyph)}</span>`);
      } else {
        const light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        line.push(density[Math.round((invert ? 1 - light : light) * (density.length - 1))]);
      }
    }
    return line.join('');
  }).join('\n');
}

function makeSample() {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 180;
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, '#586fce');
  sky.addColorStop(1, '#ffd39c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 320, 180);
  ctx.fillStyle = '#ffecaa';
  ctx.beginPath();
  ctx.arc(232, 53, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#193b62';
  ctx.beginPath();
  ctx.moveTo(0, 156);
  ctx.lineTo(85, 53);
  ctx.lineTo(154, 129);
  ctx.lineTo(195, 96);
  ctx.lineTo(320, 171);
  ctx.lineTo(320, 180);
  ctx.lineTo(0, 180);
  ctx.fill();
  return canvas;
}

export default function ImageAsciiTool() {
  const { t } = useI18n();
  const [source, setSource] = useState<Source>();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [mode, setMode] = useState<Mode>('ascii');
  const [order, setOrder] = useState<Order>('sequence');
  const [letters, setLetters] = useState('DEVTOOLBOX');
  const [style, setStyle] = useState(appearance);
  const [ramp, setRamp] = useState(shades);
  const [filename, setFilename] = useState('image-art');
  const [invert, setInvert] = useState(false);
  const [width, setWidth] = useState(72);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ticket = useRef(0);
  useEffect(() => () => { ticket.current += 1; }, []);
  useEffect(() => () => {
    if (source && 'close' in source) source.close();
  }, [source]);

  const importImage = async (read: () => Promise<Source>, label: string, remote = false) => {
    const current = ++ticket.current;
    setBusy(true);
    setError('');
    try {
      const next = await read();
      if (current !== ticket.current) {
        if ('close' in next) next.close();
        return;
      }
      setSource(next);
      setName(label);
    } catch {
      if (current === ticket.current) setError(remote
        ? t({ zh: '无法读取图片链接。请检查地址和跨域权限，或下载图片后导入。', en: 'Could not read this image URL. Check the address and CORS permissions, or download and import the image.' })
        : t({ zh: '无法打开图片。', en: 'Could not open the image.' }));
    } finally {
      if (current === ticket.current) setBusy(false);
    }
  };

  const fromFiles = (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      ticket.current += 1;
      setBusy(false);
      setError(t(invalid.localized));
      return;
    }
    void importImage(() => loadImage(file), file.name);
  };

  const fromUrl = () => {
    void importImage(() => new Promise<HTMLImageElement>((resolve, reject) => {
      const address = new URL(url.trim());
      if (!['http:', 'https:'].includes(address.protocol) || address.username || address.password) {
        reject(new Error('Invalid image URL'));
        return;
      }
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.referrerPolicy = 'no-referrer';
      image.onload = () => {
        if (image.naturalWidth * image.naturalHeight > MAX_DECODED_PIXELS) reject(new Error('Image exceeds 50MP.'));
        else resolve(image);
      };
      image.onerror = reject;
      image.src = address.href;
    }), url.trim(), true);
  };

  const color = mode === 'color';
  const art = useMemo(() => source ? createArt(source, width, color, invert, letters, order, ramp, style.ratio, style.background) : '',
    [source, width, color, invert, letters, order, ramp, style.ratio, style.background]);
  const fontFamily = style.font === 'monospace' ? 'ui-monospace,monospace' : `"${style.font}",monospace`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ASCII Art</title><style>body{margin:0;padding:16px;background:${style.background}}pre{margin:0;font:${style.fontSize}px/${style.spacing / 100} ${fontFamily};white-space:pre}</style></head><body><pre>${art}</pre></body></html>`;
  const result = color ? html : art;
  return <div className="grid gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
    <Panel title={t({ zh: '输入与参数', en: 'Input and settings' })} className="self-start" bodyClassName="space-y-4">
      <ImageDropzone multiple={false} title={{ zh: '拖入或选择图片', en: 'Drop or choose an image' }} onFiles={fromFiles} />
      <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); fromUrl(); }}>
        <label className="block space-y-1 text-sm">
          <span>{t({ zh: '图片链接', en: 'Image URL' })}</span>
          <Input type="url" value={url} placeholder="https://" onChange={(event) => setUrl(event.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" type="submit" disabled={!url.trim()}>{t({ zh: '读取链接', en: 'Load URL' })}</Button>
          <SampleButton label={{ zh: '试用示例', en: 'Try an example' }} onClick={() => void importImage(async () => makeSample(), t({ zh: '山景示例', en: 'Mountain scene' }))} />
        </div>
      </form>
      {busy && <p role="status" className="text-sm text-ink-3">{t({ zh: '正在读取图片…', en: 'Loading image…' })}</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Choice label={t({ zh: '输出模式', en: 'Output mode' })} value={mode} options={[['ascii', t({ zh: '黑白 ASCII', en: 'Monochrome ASCII' })], ['color', t({ zh: '彩色 HTML', en: 'Color HTML' })]]} onChange={setMode} />
      <Range label={t({ zh: '字符宽度', en: 'Character width' })} value={width} min={16} max={160} onChange={setWidth} />
      <Range label={t({ zh: '字符纵横比校正', en: 'Character aspect correction' })} value={style.ratio} min={25} max={100} unit="%"
        onChange={(ratio) => setStyle((current) => ({ ...current, ratio }))} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-accent" checked={invert} onChange={(event) => setInvert(event.target.checked)} />
        {t({ zh: '反相', en: 'Invert' })}
      </label>
      {color ? <>
        <label className="block space-y-1 text-sm">
          <span>{t({ zh: '填充字符', en: 'Fill characters' })}</span>
          <Input mono value={letters} maxLength={60} onChange={(event) => setLetters(event.target.value)} />
        </label>
        <Choice label={t({ zh: '字符排列', en: 'Character order' })} value={order} options={[
          ['sequence', t({ zh: '按顺序', en: 'In order' })], ['random', t({ zh: '随机', en: 'Random' })],
        ]} onChange={setOrder} />
      </> : <label className="block space-y-1 text-xs font-medium text-ink-2">
        <span>{t({ zh: '灰阶字符（从深到浅）', en: 'Character ramp (dark to light)' })}</span>
        <Input mono size="sm" value={ramp} maxLength={60} onChange={(event) => setRamp(event.target.value)} />
      </label>}
      <details className="space-y-3 border-t border-line pt-3">
        <summary className="cursor-pointer text-xs font-medium text-ink-2">{t({ zh: '外观与导出', en: 'Appearance and export' })}</summary>
        {!color && <Color label={t({ zh: '文字颜色', en: 'Text color' })} value={style.foreground} onChange={(foreground) => setStyle({ ...style, foreground })} />}
        <Color label={t({ zh: '背景颜色', en: 'Background color' })} value={style.background} onChange={(background) => setStyle({ ...style, background })} />
        <Choice label={t({ zh: '字体', en: 'Font' })} value={style.font} options={fonts.map((font) => [font, font])}
          onChange={(font) => setStyle({ ...style, font })} />
        {([
          ['fontSize', '字号', 'Font size', 8, 30, 'px'],
          ['spacing', '行高', 'Line height', 80, 200, '%'],
        ] as const).map(([key, zh, en, min, max, unit]) =>
          <Range key={key} label={t({ zh, en })} value={style[key]} min={min} max={max} unit={unit}
            onChange={(value) => setStyle({ ...style, [key]: value })} />)}
        <label className="block space-y-1 text-xs font-medium text-ink-2">
          <span>{t({ zh: '文件名', en: 'Filename' })}</span>
          <Input mono size="sm" value={filename} maxLength={80} onChange={(event) => setFilename(event.target.value)} />
        </label>
      </details>
    </Panel>
    <Panel title={t({ zh: '字符画预览', en: 'Character art preview' })} className="self-start" bodyClassName="space-y-3"
      footer={art && <div className="flex flex-wrap gap-2">
        <CopyButton text={result} label={color ? { zh: '复制 HTML', en: 'Copy HTML' } : { zh: '复制 ASCII', en: 'Copy ASCII' }} />
        <DownloadButton filename={`${filename.trim() || 'image-art'}.${color ? 'html' : 'txt'}`} content={result}
          mime={color ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8'}
          label={color ? { zh: '下载 HTML', en: 'Download HTML' } : { zh: '下载 TXT', en: 'Download TXT' }} />
      </div>}>
      {art ? <>
        <p className="break-all font-mono text-xs text-ink-3">{name} · {width} × {art.split('\n').length}</p>
        {color ? <iframe sandbox="" title={t({ zh: '彩色字符画', en: 'Color character art' })} srcDoc={html}
          className="h-96 w-full rounded-lg border border-line" /> :
          <pre className="code-scroll max-h-96 overflow-auto rounded-lg border border-line p-4"
            style={{ backgroundColor: style.background, color: style.foreground, fontFamily, fontSize: style.fontSize, lineHeight: style.spacing / 100 }}>{art}</pre>}
      </> : <div className="grid min-h-68 place-items-center rounded-lg border border-dashed border-line bg-surface-2 p-4 text-center text-sm text-ink-3">
        {t({ zh: '导入图片后在此预览字符画。', en: 'Import an image to preview the character art here.' })}
      </div>}
    </Panel>
  </div>;
}
