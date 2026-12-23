import { useState, useEffect, useRef } from 'react';
import { BrowserQRCodeReader, type IScannerControls } from '@zxing/browser';
import { zipSync } from 'fflate';
import Papa from 'papaparse';
import { ToolkitTabs } from '@/components/tool/ToolkitTabs';
import { CopyButton } from '@/components/tool/ToolActions';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { useToolkitMode } from '@/hooks/useToolkitMode';
import { useI18n } from '@/i18n/I18nProvider';
import { downloadBlob } from '@/lib/download';
import { payload } from '@/lib/qr-payload';
import { createQrMatrix, renderQrToCanvas, canvasToPngBlob, QR_DEFAULT_STYLE } from '@/lib/qr';
import QrGeneratorTool from './QrGeneratorTool';
const modes = ['generate', 'decode', 'batch', 'templates'] as const;
const fields: Record<string, string[]> = {
  WiFi: ['SSID', 'Password'],
  vCard: ['Name', 'Phone', 'Email'],
  Email: ['Email', 'Subject', 'Body'],
  SMS: ['Phone', 'Body'],
  Geo: ['Latitude', 'Longitude'],
};
const labels: Record<string, string> = {
  SSID: '网络名称',
  Password: '密码',
  Name: '姓名',
  Phone: '电话',
  Email: '邮箱',
  Subject: '主题',
  Body: '内容',
  Latitude: '纬度',
  Longitude: '经度',
};
const cls = 'w-full rounded-lg border border-line bg-transparent p-3';
function Decode() {
  const { t } = useI18n(),
    [result, set] = useState(''),
    [running, run] = useState(false),
    [error, fail] = useState(false),
    video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!running) return;
    let closed = false,
      scanner: IScannerControls | undefined;
    new BrowserQRCodeReader()
      .decodeFromVideoDevice(undefined, video.current!, (r) => {
        if (r && !closed) {
          set(r.getText());
          run(false);
        }
      })
      .then((s) => {
        if (closed) s.stop();
        else scanner = s;
      })
      .catch(() => {
        if (!closed) {
          fail(true);
          run(false);
        }
      });
    return () => {
      closed = true;
      scanner?.stop();
    };
  }, [running]);
  async function read(f: File) {
    run(false);
    fail(false);
    set('');
    const img = new Image(),
      url = URL.createObjectURL(f);
    try {
      img.src = url;
      await img.decode();
      set((await new BrowserQRCodeReader().decodeFromImageElement(img)).getText());
    } catch {
      fail(true);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return (
    <div className="space-y-4">
      <input
        className="max-w-full"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void read(f);
        }}
      />
      <Button
        disabled={!window.isSecureContext || !navigator.mediaDevices}
        onClick={() => {
          fail(false);
          run(!running);
        }}
      >
        {running ? t({ zh: '停止', en: 'Stop' }) : t({ zh: '相机扫描', en: 'Scan with camera' })}
      </Button>
      <video className="max-w-full" hidden={!running} ref={video} muted playsInline />
      {error && (
        <p role="alert">
          {t({ zh: '未识别二维码或无法访问相机', en: 'QR code unreadable or camera unavailable' })}
        </p>
      )}
      <pre className="whitespace-pre-wrap break-all">{result}</pre>
      <CopyButton text={result} />
    </div>
  );
}
export default function QrToolkitTool() {
  const { t } = useI18n(),
    [mode, set] = useToolkitMode(modes, 'generate'),
    [kind, pick] = useState('WiFi'),
    [values, edit] = useState<string[]>([]),
    [lines, change] = useState(''),
    [busy, work] = useState(false),
    [status, report] = useState('');
  const content = payload(kind, values);
  async function batch() {
    work(true);
    try {
      const items = lines.split(/\r?\n/).filter((s) => s.trim()),
        files: Record<string, Uint8Array> = {};
      for (const [i, value] of items.entries()) {
        const canvas = renderQrToCanvas(createQrMatrix(value, 'M'), QR_DEFAULT_STYLE);
        files[String(i + 1).padStart(4, '0') + '.png'] = new Uint8Array(
          await (await canvasToPngBlob(canvas)).arrayBuffer(),
        );
        report(i + 1 + ' / ' + items.length);
        if (i % 5 === 4) await new Promise((r) => setTimeout(r, 0));
      }
      downloadBlob(
        'qr.zip',
        new Blob([new Uint8Array(zipSync(files, { level: 0 }))], { type: 'application/zip' }),
      );
    } catch {
      report(t({ zh: '生成失败，请检查每行长度', en: 'Generation failed. Check line length.' }));
    } finally {
      work(false);
    }
  }
  return (
    <div className="space-y-4">
      <ToolkitTabs
        value={mode}
        onChange={set}
        ariaLabel="QR"
        options={modes.map((value, i) => ({
          value,
          label: t({
            zh: ['生成', '解码', '批量', '模板'][i],
            en: ['Generate', 'Decode', 'Batch', 'Templates'][i],
          }),
        }))}
      />
      <div hidden={mode !== 'generate'}>
        <QrGeneratorTool />
      </div>
      {mode === 'decode' && <Decode />}
      {mode === 'batch' && (
        <>
          <p>{t({ zh: '每行一个二维码，CSV 读取第一列', en: 'One code per line, first column of CSV' })}</p>
          <input
            type="file"
            className="block w-full min-w-0 text-sm text-ink-2 file:mr-3 file:rounded-md file:border file:border-line file:bg-surface file:px-3 file:py-2 file:text-ink"
            accept=".csv,.txt"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                const raw = await f.text();
                change(
                  /\.csv$/i.test(f.name)
                    ? Papa.parse<string[]>(raw)
                        .data.map((row) => row[0])
                        .join('\n')
                    : raw,
                );
              }
            }}
          />
          <textarea rows={7} className={cls} value={lines} onChange={(e) => change(e.target.value)} />
          <Button disabled={busy || !lines.trim()} onClick={batch}>
            PNG ZIP
          </Button>{' '}
          <span role="status">{status}</span>
        </>
      )}
      {mode === 'templates' && (
        <>
          <Select
            value={kind}
            onChange={(e) => {
              pick(e.target.value);
              edit([]);
            }}
          >
            {Object.keys(fields).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </Select>
          {fields[kind].map((en, i) => (
            <label className="block" key={en}>
              {t({ zh: labels[en], en })}
              <input
                className={cls}
                value={values[i] ?? ''}
                onChange={(e) => {
                  const next = values.slice();
                  next[i] = e.target.value;
                  edit(next);
                }}
              />
            </label>
          ))}
          <CopyButton text={content} />
          {content && <QrGeneratorTool key={content} initial={content} />}
        </>
      )}
    </div>
  );
}
