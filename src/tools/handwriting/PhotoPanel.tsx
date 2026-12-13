import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { downloadBlob } from '@/lib/download';
import { surface } from '@/lib/ico';
import type { RecognizedLine } from '@/native-workspaces/pdf/ocr-engine';
import { paintSheet, loadImage, inkColor, encodeCanvas, type Manuscript } from './render';

export default function PhotoPanel({
  manuscript,
  page,
  replace,
}: {
  manuscript: Manuscript | null;
  page: number;
  replace: boolean;
}) {
  const { t } = useI18n(),
    [photo, set] = useState<HTMLImageElement>(),
    [lines, edit] = useState<RecognizedLine[]>([]),
    [tilt, rotate] = useState(10),
    [margin, inset] = useState(5),
    [error, fail] = useState(false),
    [busy, work] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null),
    job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);
  useEffect(() => {
    const canvas = ref.current;
    if (!photo || !canvas || !manuscript) return;
    const scale = Math.min(1, 3200 / Math.max(photo.width, photo.height)),
      w = (canvas.width = Math.round(photo.width * scale)),
      h = (canvas.height = Math.round(photo.height * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(photo, 0, 0, w, h);
    const { settings, font } = manuscript;
    if (replace) {
      ctx.textBaseline = 'middle';
      for (const {
        bbox: { x0, x1, y0, y1 },
        text,
      } of lines) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.font = y1 - y0 + 'px ' + font;
        ctx.fillStyle = inkColor(settings);
        ctx.fillText(text, x0, (y1 + y0) / 2, x1 - x0);
      }
      return;
    }
    const source = surface(1).canvas;
    paintSheet(
      source,
      {
        ...manuscript,
        background: null,
        texture: null,
        settings: { ...settings, paper: 'transparent', hideRules: true, marginLine: false, effect: 'none' },
      },
      Math.min(page, manuscript.sheets.length - 1),
      2,
    );
    // Inverse perspective along the vertical axis, with a centered vanishing point.
    const ink = surface(w, h),
      height = Math.round(h * (1 - margin / 50)),
      k = 1 + tilt / 100;
    for (let y = 0; y < height; y++) {
      const v = y / height,
        f = (u: number) => (u * k) / (1 + (k - 1) * u);
      const width = (w * (1 - margin / 50) * (1 + (k - 1) * v)) / Math.max(1, k);
      ink.drawImage(
        source,
        0,
        f(v) * source.height,
        source.width,
        (f((y + 1) / height) - f(v)) * source.height,
        (w - width) / 2,
        y + Math.floor((h - height) / 2),
        width,
        1,
      );
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.filter = 'blur(0.55px)';
    ctx.drawImage(ink.canvas, 0, 0);
  }, [photo, manuscript, replace, lines, page, margin, tilt]);
  async function recognize() {
    if (!photo || !ref.current) return;
    const input = surface(ref.current.width, ref.current.height);
    input.drawImage(photo, 0, 0, input.canvas.width, input.canvas.height);
    const abort = new AbortController();
    job.current = abort;
    work(true);
    fail(false);
    try {
      const { createOcrEngine } = await import('@/native-workspaces/pdf/ocr-engine');
      const engine = createOcrEngine();
      try {
        const { lines } = await engine.recognize(input.canvas, { signal: abort.signal });
        if (!lines.length) fail(true);
        edit(lines);
      } finally {
        await engine.terminate();
      }
    } catch {
      fail(true);
    } finally {
      work(false);
    }
  }
  return (
    <Panel
      title={t({ zh: replace ? '字体替换' : '照片叠加', en: replace ? 'Replace lettering' : 'Photo overlay' })}
      bodyClassName="space-y-3 p-4"
    >
      <p className="text-sm">
        {replace
          ? t({
              zh: '仅在线构建支持本地英文 OCR。适合白底文档，可逐行校对。',
              en: 'Local English OCR in the web build. Use white paper and review each line.',
            })
          : t({
              zh: '叠加当前预览页。下方可修改文稿和字体。',
              en: 'Uses the current preview page. Edit text and font below.',
            })}
      </p>
      <input
        type="file"
        className="max-w-full"
        accept="image/png,image/jpeg,image/webp"
        disabled={busy}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) {
            fail(false);
            edit([]);
            try {
              set(await loadImage(f));
            } catch {
              fail(true);
            }
          }
        }}
      />
      {replace ? (
        <Button
          disabled={!photo || busy || !manuscript || import.meta.env.BASE_URL === './'}
          onClick={recognize}
        >
          {busy ? '…' : 'OCR'}
        </Button>
      ) : (
        <div className="flex flex-wrap gap-4">
          <label>
            {t({ zh: '透视', en: 'Perspective' })}
            <input type="range" min={-45} max={65} value={tilt} onChange={(e) => rotate(+e.target.value)} />
          </label>
          <label>
            {t({ zh: '边距', en: 'Margin' })}
            <input type="range" max={40} value={margin} onChange={(e) => inset(+e.target.value)} />
          </label>
        </div>
      )}
      {error && (
        <p role="alert">
          {t({ zh: '图片处理失败或未识别到文字', en: 'Image processing failed or no text found' })}
        </p>
      )}
      <div className="max-h-52 overflow-y-auto">
        {lines.map((line, i) => (
          <input
            className="block w-full border-b border-line p-2"
            aria-label={'#' + (i + 1)}
            key={i}
            value={line.text}
            onChange={(e) => edit(lines.map((l, j) => (i === j ? { ...l, text: e.target.value } : l)))}
          />
        ))}
      </div>
      <canvas ref={ref} hidden={!photo} className="mx-auto max-h-96 max-w-full" />
      <Button
        disabled={!photo || !manuscript || busy || (replace && !lines.length)}
        onClick={() =>
          encodeCanvas(ref.current!)
            .then((b) => downloadBlob('handwriting.png', b))
            .catch(() => fail(true))
        }
      >
        {t({ zh: '下载合成 PNG', en: 'Download composite PNG' })}
      </Button>
    </Panel>
  );
}
