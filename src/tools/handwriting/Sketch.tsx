import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Download, Eraser, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ToolAlert } from '@/components/tool/ToolAlert';
import { useI18n } from '@/i18n/I18nProvider';
import { downloadBlob } from '@/lib/download';
import { FileField } from './Settings';
import { drawImageCover, encodeCanvas, getContext, loadImage, type Diagram } from './render';

export default function Sketch({ ink, diagram, onChange }: {
  ink: string;
  diagram: Diagram | null;
  onChange: (diagram: Diagram | null) => void;
}) {
  const { t } = useI18n();
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const [initialDiagram] = useState(diagram);
  const [hasInk, setHasInk] = useState(Boolean(diagram));
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const target = canvas.current;
    if (target && initialDiagram) getContext(target).drawImage(initialDiagram.image, 0, 0);
  }, [initialDiagram]);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      id: event.pointerId,
      x: (event.clientX - rect.left) * event.currentTarget.width / rect.width,
      y: (event.clientY - rect.top) * event.currentTarget.height / rect.height,
    };
  }

  function stroke(event: PointerEvent<HTMLCanvasElement>, start: ReturnType<typeof point>) {
    const end = point(event);
    const context = getContext(event.currentTarget);
    context.strokeStyle = ink;
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(start.x, start.y);
    const isDot = start.x === end.x && start.y === end.y;
    context.lineTo(end.x + (isDot ? 0.01 : 0), end.y);
    context.stroke();
    pointer.current = end;
  }

  async function importImage(file: File) {
    setLoading(true);
    setError(false);
    try {
      const image = await loadImage(file);
      const target = canvas.current;
      if (!target) return;
      const context = getContext(target);
      context.clearRect(0, 0, target.width, target.height);
      drawImageCover(context, image, target.width, target.height);
      setHasInk(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return <div className="space-y-3 border-t border-line pt-3">
    <canvas ref={canvas} width={640} height={280} className="block w-full touch-none rounded-md border border-line bg-white"
      aria-label={t({ zh: '绘图画布，使用鼠标或触屏绘制', en: 'Sketch canvas, draw with a mouse or touch' })}
      onPointerDown={(event) => {
        if (loading || pointer.current || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        const start = point(event);
        stroke(event, start);
        setHasInk(true);
      }}
      onPointerMove={(event) => {
        if (pointer.current?.id === event.pointerId) stroke(event, pointer.current);
      }}
      onLostPointerCapture={(event) => {
        if (pointer.current?.id === event.pointerId) pointer.current = null;
      }} />
    <FileField label={{ zh: '导入绘图底图', en: 'Import a sketch background' }} accept="image/png,image/jpeg,image/webp"
      onFile={(file) => { if (!loading) void importImage(file); }} />
    <div className="flex flex-wrap gap-2">
      <Button size="sm" disabled={!hasInk || loading} onClick={() => {
        if (!canvas.current) return;
        const image = document.createElement('canvas');
        image.width = canvas.current.width;
        image.height = canvas.current.height;
        getContext(image).drawImage(canvas.current, 0, 0);
        onChange({ image });
      }}><Plus size={14} aria-hidden="true" />{t({ zh: '附在正文末尾', en: 'Attach to document' })}</Button>
      <Button size="sm" disabled={!hasInk || loading} onClick={async () => {
        if (!canvas.current) return;
        try {
          downloadBlob('sketch.png', await encodeCanvas(canvas.current));
        } catch {
          setError(true);
        }
      }}><Download size={14} aria-hidden="true" />{t({ zh: '下载绘图', en: 'Download sketch' })}</Button>
      <Button size="sm" variant="ghost" disabled={!hasInk || loading} onClick={() => {
        const target = canvas.current;
        if (!target) return;
        getContext(target).clearRect(0, 0, target.width, target.height);
        setHasInk(false);
      }}><Eraser size={14} aria-hidden="true" />{t({ zh: '清空画布', en: 'Clear canvas' })}</Button>
      {diagram && <Button size="sm" variant="ghost" onClick={() => onChange(null)}>
        {t({ zh: '从文稿移除', en: 'Remove attachment' })}
      </Button>}
    </div>
    {diagram && <p className="text-xs text-ink-3" role="status">{t({ zh: '绘图已添加到文稿末尾。', en: 'Sketch attached to the end of the document.' })}</p>}
    {error && <ToolAlert tone="error" title={{ zh: '处理绘图图片失败。', en: 'Could not process the sketch image.' }} />}
  </div>;
}
