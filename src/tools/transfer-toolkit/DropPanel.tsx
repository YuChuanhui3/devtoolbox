import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FolderSync, FolderUp, UploadCloud, ScanLine, Send } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Panel } from '@/components/ui/Panel';
import { Textarea } from '@/components/ui/Textarea';
import { ToolAlert } from '@/components/tool/ToolAlert';
import { useI18n } from '@/i18n/I18nProvider';
import { shouldWarnHuge } from '@/lib/filedrop';
import { flattenDirectory, pickDirectory, readDataTransfer } from '@/lib/fsaccess';
import { formatBytes } from '@/lib/number';
import { DQX_PREFIX } from '@/lib/qr-transfer';
import type { DqxSession } from '@/hooks/useDqxSession';
import { useDropConnection } from './useDropConnection';
import { EndSessionButton, PairingFlow } from './PairingFlow';
import { ScanInbox } from './ScanInbox';
import { Scanner } from './Scanner';
import { TextQrBoard } from './TextQrBoard';
import { Timeline } from './Timeline';
import { DqxResult, SessionProgress } from './DqxResult';

interface DropPanelProps {
  active: boolean;
  session: DqxSession;
}

export default function DropPanel({ active, session }: DropPanelProps) {
  const { t } = useI18n();
  const conn = useDropConnection();
  const [searchParams, setSearchParams] = useSearchParams();
  const pairCode = searchParams.get('pair');
  const attemptedPairRef = useRef('');
  const [pendingHuge, setPendingHuge] = useState<{ label: string; run: () => void } | null>(null);
  const [composer, setComposer] = useState('');
  const [scanMode, setScanMode] = useState(false);
  const [manualScan, setManualScan] = useState('');
  const [mismatch, setMismatch] = useState<{ sid: string; crc: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const fedRef = useRef<Set<string>>(new Set());

  // FastSend 式「先选后发」：选好内容还没连接时，顺手生成取件码等待对方
  const maybePair = () => {
    if (conn.phase === 'idle' || conn.phase === 'closed') void conn.startAsInitiator();
  };

  const sendFilesGuarded = (label: string, files: File[]) => {
    const total = files.reduce((sum, f) => sum + f.size, 0);
    const run = () => {
      conn.sendFiles(files);
      maybePair();
    };
    if (shouldWarnHuge(total)) {
      setPendingHuge({ label, run });
      return;
    }
    run();
  };

  const onFilesPicked = (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    sendFilesGuarded(list.length === 1 ? list[0].name : t({ zh: `${list.length} 个文件`, en: `${list.length} files` }), list);
  };

  const onFolderPicked = (files: FileList) => {
    const list = Array.from(files);
    const entries = list.map((file) => {
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
      return { file, path: rel ? rel.split('/') : [file.name] };
    });
    if (entries.length === 0) return;
    conn.sendItems(entries, 'dir');
    maybePair();
  };

  const [syncBusy, setSyncBusy] = useState(false);
  const sendSyncDir = async () => {
    const dir = await pickDirectory();
    if (!dir) return;
    setSyncBusy(true);
    try {
      const flat = await flattenDirectory(dir);
      const payload: { file: File; path: string[] }[] = [];
      for (const [key, entry] of Object.entries(flat)) {
        payload.push({ file: await entry.getFile(), path: [dir.name, ...key.split('/')] });
      }
      conn.sendItems(payload, 'syncDir');
      maybePair();
    } finally {
      setSyncBusy(false);
    }
  };

  const handleDrop = async (event: React.DragEvent) => {
    event.preventDefault();
    const entries = await readDataTransfer(event.dataTransfer);
    if (entries.length === 0) return;
    const flatOnly = entries.every((entry) => entry.path.length === 1);
    if (flatOnly) {
      sendFilesGuarded(
        entries.length === 1 ? entries[0].file.name : t({ zh: `${entries.length} 个文件`, en: `${entries.length} files` }),
        entries.map((entry) => entry.file),
      );
    } else {
      conn.sendItems(entries, 'dir');
      maybePair();
    }
  };

  const connected = conn.phase === 'connected';
  const joinViaLink = conn.joinViaLink;
  const joinByCode = conn.joinByCode;

  // 手机扫配对二维码后带着一次性房间号打开本页，自动完成 answer，无需电脑再扫回执。
  const passParam = searchParams.get('pp');
  const sigParam = searchParams.get('sig');
  useEffect(() => {
    if (!pairCode || attemptedPairRef.current === pairCode) return;
    attemptedPairRef.current = pairCode;
    void joinViaLink(pairCode, passParam ?? undefined, sigParam ?? undefined);
  }, [pairCode, passParam, sigParam, joinViaLink]);

  // ?code=123456&pp=AB23 深链：把取件码+口令直接分享给对方，打开即入房。
  const codeParam = searchParams.get('code');
  useEffect(() => {
    if (!codeParam || attemptedPairRef.current === codeParam) return;
    attemptedPairRef.current = codeParam;
    void joinByCode(codeParam, passParam ?? '');
  }, [codeParam, passParam, joinByCode]);

  useEffect(() => {
    if (!connected) return;
    const next = new URLSearchParams(searchParams);
    if (!next.has('pair') && !next.has('code')) return;
    next.delete('pair');
    next.delete('code');
    next.delete('pp');
    next.delete('sig');
    setSearchParams(next, { replace: true });
  }, [connected, searchParams, setSearchParams]);

  // 双方都把 DQX 帧喂给共享收集器：手机扫码的一端也能直接看到还原原文，对端则同步重组。
  const acceptRef = useRef(session.accept);
  acceptRef.current = session.accept;
  useEffect(() => {
    for (const item of conn.items) {
      if (item.kind !== 'scan' || fedRef.current.has(item.id)) continue;
      const body = item.body.trim();
      if (!body.startsWith(DQX_PREFIX)) continue;
      fedRef.current.add(item.id);
      acceptRef.current(body);
    }
  }, [conn.items]);

  const lastEvent = session.event;
  useEffect(() => {
    if (lastEvent?.kind === 'mismatch') setMismatch({ sid: lastEvent.session.sid, crc: lastEvent.crcActual });
    if (lastEvent?.kind === 'complete') setMismatch(null);
  }, [lastEvent]);

  const sessions = session.sessions;
  const { complete } = session;

  const composerPanel = (
    <Panel title={t({ zh: connected ? '发送内容' : '发送文件', en: connected ? 'Send content' : 'Send files' })} bodyClassName="space-y-3">
      {pendingHuge ? (
        <ToolAlert
          tone="warning"
          title={t({ zh: `「${pendingHuge.label}」合计超过 1GB`, en: `"${pendingHuge.label}" totals over 1GB` })}
          hint={{
            zh: '手机端内存有限，超大文件可能传输失败。确认仍要发送？',
            en: 'Phones have limited memory; very large files may fail. Send anyway?',
          }}
        >
          <div className="mt-2 flex gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                pendingHuge.run();
                setPendingHuge(null);
              }}
            >
              {t({ zh: '仍要发送', en: 'Send anyway' })}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setPendingHuge(null)}>
              {t({ zh: '取消', en: 'Cancel' })}
            </Button>
          </div>
        </ToolAlert>
      ) : null}
      {!connected && conn.pendingBatch ? (
        <ToolAlert
          tone="info"
          title={t({
            zh: `已暂存 ${conn.pendingBatch.count} 项 · ${formatBytes(conn.pendingBatch.totalSize)}`,
            en: `Staged ${conn.pendingBatch.count} item(s) · ${formatBytes(conn.pendingBatch.totalSize)}`,
          })}
          hint={{
            zh: '对方输入取件码或扫码接入后，这份清单会自动送达。想换内容可取消暂存重新选择。',
            en: 'The manifest ships automatically once the peer joins with your pickup code. Clear it to pick different content.',
          }}
        >
          <div className="mt-2">
            <Button variant="ghost" size="sm" onClick={conn.clearPendingBatch}>
              {t({ zh: '取消暂存', en: 'Clear staged batch' })}
            </Button>
          </div>
        </ToolAlert>
      ) : null}
      <div
        className="space-y-3 rounded-card border border-dashed border-line bg-surface-2/50 p-4 transition-colors hover:border-ink-3"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => void handleDrop(event)}
      >
        {connected ? (
          <Textarea
            value={composer}
            onChange={(event) => setComposer(event.target.value)}
            onPaste={(event) => {
              const files = Array.from(event.clipboardData.files).filter((f) => f.size > 0);
              if (files.length) {
                event.preventDefault();
                onFilesPicked(files);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing && !event.shiftKey) {
                event.preventDefault();
                if (composer.trim()) {
                  conn.sendText(composer);
                  setComposer('');
                }
              }
            }}
            rows={3}
            placeholder={t({
              zh: '输入文本直接发送；粘贴截图或选择文件后由对方确认接收（Enter 发送，Shift+Enter 换行）',
              en: 'Type text to send; paste a screenshot or pick files for the peer to confirm (Enter sends, Shift+Enter for a new line)',
            })}
            className="text-sm"
            aria-label={t({ zh: '发送内容', en: 'Send content' })}
          />
        ) : (
          <button type="button" className="flex w-full flex-col items-center gap-2 py-4" onClick={() => fileInputRef.current?.click()}>
            <UploadCloud className="h-10 w-10 text-ink-2" strokeWidth={1.4} />
            <span className="font-semibold">{t({ zh: '点击选择或拖入文件', en: 'Choose or drop files' })}</span>
            <span className="text-xs text-ink-3">
              {t({ zh: '自动生成取件码，等待对方确认接收', en: 'Creates a pickup code for the recipient' })}
            </span>
          </button>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(event) => {
              if (event.target.files) onFilesPicked(event.target.files);
              event.target.value = '';
            }}
          />
          {connected && (
            <>
              <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                {t({ zh: '选择文件', en: 'Choose files' })}
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="ml-auto"
                onClick={() => {
                  conn.sendText(composer);
                  setComposer('');
                }}
                disabled={!connected || !composer.trim()}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {t({ zh: '发送', en: 'Send' })}
              </Button>
            </>
          )}
        </div>
        <div className="flex flex-wrap justify-center items-center gap-2">
          <input
            ref={folderInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(event) => {
              if (event.target.files) onFolderPicked(event.target.files);
              event.target.value = '';
            }}
            {...{ webkitdirectory: '', directory: '' }}
          />
          <Button variant="secondary" size="sm" onClick={() => folderInputRef.current?.click()}>
            <FolderUp className="h-3.5 w-3.5" aria-hidden="true" />
            {t({ zh: '选择文件夹', en: 'Choose folder' })}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void sendSyncDir()}
            disabled={!conn.fsWritable || syncBusy}
            title={
              conn.fsWritable
                ? t({ zh: '选取本机文件夹，比对差异后增量同步', en: 'Pick a local folder and sync only the differences' })
                : t({ zh: '需要 HTTPS 且浏览器支持目录读写', en: 'Requires HTTPS and browser directory access' })
            }
          >
            <FolderSync className="h-3.5 w-3.5" aria-hidden="true" />
            {syncBusy ? t({ zh: '读取目录…', en: 'Reading folder…' }) : t({ zh: '发送并同步文件夹', en: 'Sync folder' })}
          </Button>
        </div>
      </div>
      {conn.phase === 'idle' && (
        <Button className="w-full" variant="secondary" onClick={() => void conn.startAsInitiator()}>
          <ScanLine className="h-4 w-4" />
          {t({ zh: '生成取件码 · 手机扫码连接', en: 'Pair via pickup code or QR' })}
        </Button>
      )}
      {connected ? (
        <div className="space-y-3 border-t border-dashed border-line pt-3">
          <Checkbox
            checked={scanMode}
            onChange={setScanMode}
            label={t({ zh: '本机充当对方的扫码器', en: "Use this device as the peer's scanner" })}
            description={t({
              zh: '开启摄像头后，扫码结果会实时发送给对方。',
              en: 'When ticked the camera scans continuously and forwards every result to the peer; DQX protocol frames are reassembled and inflated automatically. On a computer with no camera, turn it off and paste instead.',
            })}
            className="text-xs"
          />
          {scanMode ? <Scanner active={active} mode="any" onResult={(text) => conn.sendScan(text)} /> : null}
          <div className="flex flex-wrap items-center gap-2">
            <Textarea
              value={manualScan}
              onChange={(event) => setManualScan(event.target.value)}
              rows={2}
              mono
              className="min-w-0 flex-1 text-[11px]"
              placeholder={t({
                zh: '摄像头扫不到时，把二维码内容粘贴到这里再回传',
                en: "Camera can't read it? Paste the QR content here and forward it",
              })}
              aria-label={t({ zh: '手动回传扫码内容', en: 'Forward scanned content manually' })}
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={!manualScan.trim()}
              onClick={() => {
                conn.sendScan(manualScan);
                setManualScan('');
              }}
            >
              <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
              {t({ zh: '回传给对方', en: 'Forward to peer' })}
            </Button>
          </div>
        </div>
      ) : null}
    </Panel>
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-2">
          <span className={connected ? 'h-2 w-2 rounded-full bg-ok' : 'h-2 w-2 rounded-full bg-ink-3'} />
          {connected
            ? t({ zh: '已连接', en: 'Connected' }) + ' · ' + (conn.peerLabel || 'WebRTC')
            : t({ zh: '两台设备连接同一 Wi-Fi，文件点对点直传', en: 'Use the same Wi-Fi for direct transfers' })}
        </span>
        {connected && <EndSessionButton onClick={conn.cancelPairing} />}
      </div>
      {connected ? composerPanel : <PairingFlow conn={conn}>{composerPanel}</PairingFlow>}
      {connected ? <ScanInbox items={conn.items} /> : null}

      {sessions.length > 0 ? (
        <Panel
          title={t({ zh: 'DQX 接收与原文还原', en: 'DQX receiving & restored content' })}
          subtitle={t({
            zh: '协议帧自动重组、校验并解压；完成后下方直接显示原始文本或文件',
            en: 'Protocol frames are reassembled, verified and inflated automatically; the original text or file appears below',
          })}
          actions={
            <Button variant="ghost" size="sm" onClick={session.reset}>
              {t({ zh: '清空重来', en: 'Reset' })}
            </Button>
          }
          bodyClassName="p-4"
        >
          <div className="space-y-3">
            {sessions.map((view) => (
              <SessionProgress key={view.sid} view={view} mismatch={mismatch?.sid === view.sid ? mismatch.crc : undefined} />
            ))}
            {complete ? <DqxResult view={complete.view} payload={complete.payload} /> : null}
          </div>
        </Panel>
      ) : null}

      {conn.items.length > 0 && conn.phase !== 'idle' ? (
        <Panel
          title={t({ zh: '传输会话', en: 'Transfer session' })}
          subtitle={
            conn.peerLabel
              ? t({ zh: `已连接：${conn.peerLabel}`, en: `Connected: ${conn.peerLabel}` })
              : t({ zh: '等待连接…', en: 'Waiting for connection…' })
          }
        >
          <Timeline items={conn.items} conn={conn} />
        </Panel>
      ) : null}

      {connected && (
        <details>
          <summary className="cursor-pointer text-sm text-ink-2">{t({ zh: '展示文本二维码', en: 'Show text QR codes' })}</summary>
          <TextQrBoard />
        </details>
      )}
    </div>
  );
}
