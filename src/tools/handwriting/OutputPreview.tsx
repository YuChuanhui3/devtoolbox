import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Segmented } from '@/components/ui/Segmented';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/cn';
import { downloadBlob } from '@/lib/download';
import { encodeCanvas, getContext } from './render';

export interface OutputPage {
  id: number;
  thumbnail: string;
  png: Blob;
  width: number;
  height: number;
  size: readonly [number, number];
}

export default function OutputPreview({ page, number, onClose }: {
  page: OutputPage;
  number: number;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [url, setUrl] = useState('');
  const [zoom, setZoom] = useState<'fit' | 'pixels'>('fit');
  const [savingJpeg, setSavingJpeg] = useState(false);

  useEffect(() => {
    const imageUrl = URL.createObjectURL(page.png);
    setUrl(imageUrl);
    return () => URL.revokeObjectURL(imageUrl);
  }, [page.png]);

  async function downloadJpeg() {
    setSavingJpeg(true);
    const canvas = document.createElement('canvas');
    try {
      const bitmap = await createImageBitmap(page.png);
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      try {
        const context = getContext(canvas);
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0);
      } finally {
        bitmap.close();
      }
      downloadBlob(`handwriting-${number}.jpg`, await encodeCanvas(canvas, 'image/jpeg', 0.98));
    } catch {
      toast.error(t({ zh: '导出 JPG 失败。', en: 'Could not export the JPG.' }));
    } finally {
      canvas.width = canvas.height = 0;
      setSavingJpeg(false);
    }
  }

  return <Modal open onClose={onClose} maxWidth={960}
    title={t({ zh: `第 ${number} 页原图`, en: `Page ${number} original` })}
    description={`${page.width} × ${page.height} px`}>
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented size="sm" value={zoom} onChange={setZoom}
          ariaLabel={t({ zh: '图片缩放', en: 'Image zoom' })}
          options={[
            { value: 'fit', label: t({ zh: '适应宽度', en: 'Fit width' }) },
            { value: 'pixels', label: t({ zh: '原始尺寸', en: 'Actual size' }) },
          ]} />
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => downloadBlob(`handwriting-${number}.png`, page.png)}>
            <Download size={14} aria-hidden="true" />{t({ zh: '下载 PNG', en: 'Download PNG' })}
          </Button>
          <Button size="sm" onClick={downloadJpeg} disabled={savingJpeg}>
            <Download size={14} aria-hidden="true" />{t({ zh: '下载 JPG', en: 'Download JPG' })}
          </Button>
        </div>
      </div>
      <div role="region" tabIndex={0} aria-label={t({ zh: '原图，可滚动查看', en: 'Original image, scroll to inspect' })}
        className="max-h-[58dvh] overflow-auto rounded-md border border-line bg-[repeating-conic-gradient(var(--surface-2)_0%_25%,var(--surface)_0%_50%)] bg-[length:16px_16px]">
        {url && <img src={url} alt={t({ zh: `文稿第 ${number} 页`, en: `Document page ${number}` })}
          width={page.width} height={page.height}
          className={cn('block h-auto', zoom === 'fit' ? 'mx-auto max-w-full' : 'max-w-none')} />}
      </div>
    </div>
  </Modal>;
}
