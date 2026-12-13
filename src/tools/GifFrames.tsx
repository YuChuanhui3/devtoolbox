import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { frames, extract } from '@/lib/animation';
import { surface } from '@/lib/ico';
import { downloadBlob } from '@/lib/download';
import { useI18n } from '@/i18n/I18nProvider';
export default function GifFrames({
  file,
  delays,
  change,
}: {
  file: File;
  delays: number[];
  change: (d: number[]) => void;
}) {
  const { t } = useI18n();
  const [list, set] = useState<{ url: string; delay: number }[]>([]),
    [error, fail] = useState('');
  async function run(save: boolean) {
    try {
      fail('');
      if (save) return downloadBlob(file.name + '.zip', await extract(file));
      const small = surface(80);
      set(
        frames(await file.arrayBuffer()).map(({ w, h, data, delay }) => {
          const ctx = surface(w, h);
          ctx.putImageData(new ImageData(data, w), 0, 0);
          small.clearRect(0, 0, 80, 80);
          small.drawImage(ctx.canvas, 0, 0, 80, 80);
          return { url: small.canvas.toDataURL(), delay };
        }),
      );
    } catch (e) {
      fail(String(e));
    }
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="break-all">{file.name}</span>
        <Button onClick={() => run(false)}>{t({ zh: '编辑帧延时', en: 'Edit frame delays' })}</Button>
        <Button onClick={() => run(true)}>PNG ZIP</Button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-3 overflow-x-auto">
        {list.map((f, i) => (
          <label key={i}>
            <img src={f.url} width={80} alt={'#' + (i + 1)} />
            <input
              type="number"
              className="w-20 border"
              min={0}
              max={655350}
              step={10}
              value={delays[i] ?? f.delay}
              onChange={(e) => {
                const next = delays.slice();
                next[i] = Math.min(655350, Math.max(0, Math.round(+e.target.value / 10) * 10));
                change(next);
              }}
            />{' '}
            ms
          </label>
        ))}
      </div>
    </div>
  );
}
