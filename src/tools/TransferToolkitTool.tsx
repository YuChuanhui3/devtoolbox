import { QrCode, SendHorizontal } from 'lucide-react';
import { ToolkitTabs } from '@/components/tool/ToolkitTabs';
import { useI18n } from '@/i18n/I18nProvider';
import { useToolkitMode } from '@/hooks/useToolkitMode';
import { LazyPanel } from '@/components/tool/LazyPanel';
import { useDqxSession } from '@/hooks/useDqxSession';
import DropPanel from './transfer-toolkit/DropPanel';
import { QrTransferPanel } from './transfer-toolkit/QrTransferPanel';

type TransferMode = 'drop' | 'qr' | 'send' | 'receive';

export default function TransferToolkitTool() {
  const { t } = useI18n();
  const [routeMode, setMode] = useToolkitMode<TransferMode>(['drop', 'qr', 'send', 'receive'], 'drop');
  const session = useDqxSession();
  // 旧 ?mode=send/receive 链接继续可用，并定位到合并页签里的对应方向。
  const mode = routeMode === 'send' || routeMode === 'receive' ? 'qr' : routeMode;
  const initialDirection = routeMode === 'send' || routeMode === 'receive' ? routeMode : undefined;

  return (
    <div className="space-y-4">
      <ToolkitTabs<TransferMode>
        value={mode}
        onChange={setMode}
        ariaLabel={t({ zh: '文件传输方式', en: 'Transfer mode' })}
        options={[
          {
            value: 'drop',
            label: t({ zh: '局域网互传 / 手机扫码', en: 'LAN Drop / Scan' }),
            icon: <SendHorizontal className="h-3.5 w-3.5" aria-hidden="true" />,
          },
          { value: 'qr', label: t({ zh: '二维码传输', en: 'QR Transfer' }), icon: <QrCode className="h-3.5 w-3.5" aria-hidden="true" /> },
        ]}
      />

      <LazyPanel active={mode === 'drop'}>
        <DropPanel active={mode === 'drop'} session={session} />
      </LazyPanel>
      <LazyPanel active={mode === 'qr'}>
        <QrTransferPanel active={mode === 'qr'} initialDirection={initialDirection} session={session} />
      </LazyPanel>
    </div>
  );
}
