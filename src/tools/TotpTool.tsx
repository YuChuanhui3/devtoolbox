import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Copy, Eye, EyeOff, KeyRound, QrCode, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { copyText } from '@/lib/clipboard';
import { cn } from '@/lib/cn';
import { toToolError } from '@/lib/errors';
import { buildQrSvg, createQrMatrix, QR_DEFAULT_STYLE } from '@/lib/qr';
import { generateTotp, parseTotpInput, type TotpConfig } from '@/lib/totp';

export default function TotpTool() {
  const { t } = useI18n();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState('');
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<TotpConfig | null>(null);
  const [error, setError] = useState<ReturnType<typeof toToolError> | null>(null);
  const [qr, setQr] = useState('');
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    if (!config) return;
    const syncTime = () => setNow(Math.floor(Date.now() / 1000));
    const interval = window.setInterval(syncTime, 200);
    document.addEventListener('visibilitychange', syncTime);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', syncTime);
    };
  }, [config]);

  const period = config?.period ?? 30;
  const counter = Math.floor(now / period);
  const code = useMemo(() => config ? generateTotp(config, counter) : '', [config, counter]);
  const remaining = config ? period - (now % period) : 0;
  const expiring = Boolean(config && remaining <= 5 && remaining < period);

  function updateInput(value: string) {
    setInput(value);
    setConfig(null);
    setError(null);
    setQr('');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setConfig(parseTotpInput(input));
      setVisible(false);
      setNow(Math.floor(Date.now() / 1000));
      setError(null);
    } catch (err) {
      setError(toToolError(err));
      inputRef.current?.focus();
    }
  }

  async function copyCode() {
    if (!config) return;
    const seconds = Math.floor(Date.now() / 1000);
    setNow(seconds);
    const copied = await copyText(generateTotp(config, Math.floor(seconds / period)));
    if (copied) toast.success(t({ zh: '验证码已复制', en: 'Code copied' }));
    else toast.error(t({ zh: '复制失败，请手动复制验证码。', en: 'Copy failed. Select the code and copy it manually.' }));
  }

  function toggleQr() {
    if (qr) {
      setQr('');
      return;
    }
    if (!config) return;
    try {
      const matrix = createQrMatrix(config.uri, QR_DEFAULT_STYLE.ecc);
      const svg = buildQrSvg(matrix, QR_DEFAULT_STYLE);
      setQr('data:image/svg+xml,' + encodeURIComponent(svg));
    } catch {
      toast.error(t({ zh: '链接超出二维码容量。', en: 'The link exceeds the QR code capacity.' }));
    }
  }

  const secretLabel = t({ zh: '2FA 密钥或链接', en: '2FA key or link' });
  const revealLabel = visible
    ? t({ zh: '隐藏密钥', en: 'Hide key' })
    : t({ zh: '显示密钥', en: 'Show key' });

  return (
    <Panel
      noPadding
      footer={
        <p className="flex items-start gap-2 text-xs leading-5 text-ink-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-hidden="true" />
          {t({ zh: '密钥和验证码仅在当前页面处理，不上传、不保存。', en: 'Keys and codes stay on this page. They are never uploaded or saved.' })}
        </p>
      }
    >
      <div className="grid lg:grid-cols-2">
        <form onSubmit={submit} className="min-w-0 space-y-4 p-4 sm:p-6">
          <div className="space-y-2">
            <label htmlFor="totp-secret" className="text-sm font-semibold text-ink">{secretLabel}</label>
            <div className="relative mt-2">
              <Input
                ref={inputRef}
                id="totp-secret"
                type={visible ? 'text' : 'password'}
                value={input}
                onChange={(event) => updateInput(event.target.value)}
                placeholder={t({ zh: '粘贴 Base32 密钥或 otpauth 链接', en: 'Paste a Base32 key or otpauth link' })}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'totp-secret-error' : undefined}
                className="pr-11"
                mono
              />
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-1 right-1"
                aria-label={revealLabel}
                title={revealLabel}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </Button>
            </div>
            {error && (
              <p id="totp-secret-error" role="alert" className="text-xs leading-5 text-danger">
                {t(error.localized)}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="primary" disabled={!input.trim()}>
              <KeyRound size={15} aria-hidden="true" />
              {t({ zh: '生成验证码', en: 'Generate code' })}
            </Button>
            <Button
              variant="ghost"
              disabled={!input}
              onClick={() => {
                updateInput('');
                setVisible(false);
                inputRef.current?.focus();
              }}
            >
              {t({ zh: '清空', en: 'Clear' })}
            </Button>
          </div>
        </form>

        <section
          aria-labelledby="totp-current"
          className="min-w-0 space-y-3 border-t border-line bg-surface-2 p-4 sm:p-6 lg:border-t-0 lg:border-l"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="totp-current" className="text-sm font-semibold text-ink">
              {t({ zh: '当前验证码', en: 'Current code' })}
            </h2>
            <span className={cn('text-xs tabular-nums', expiring ? 'text-warn' : 'text-ink-2')}>
              {config
                ? t({ zh: `${remaining} 秒后刷新`, en: `Refreshes in ${remaining}s` })
                : t({ zh: '等待生成', en: 'Waiting for key' })}
            </span>
          </div>
          <div className={cn(
            'flex min-h-12 items-center font-mono text-[clamp(1.5rem,6vw,2.25rem)] leading-none font-semibold tabular-nums tracking-[0.09em]',
            code ? 'select-all text-ink' : 'text-ink-3',
          )}>
            {code ? (
              <span><span className="mr-[0.4em]">{code.slice(0, code.length / 2)}</span>{code.slice(code.length / 2)}</span>
            ) : <span aria-hidden="true">··· ···</span>}
          </div>
          <div
            role="progressbar"
            aria-label={t({ zh: '验证码剩余有效期', en: 'Time remaining for this code' })}
            aria-valuemin={0}
            aria-valuemax={period}
            aria-valuenow={remaining}
            className="h-1 overflow-hidden rounded-full bg-line"
          >
            <div
              className={cn('h-full origin-left rounded-full', expiring ? 'bg-warn' : 'bg-accent')}
              style={{ transform: `scaleX(${remaining / period})` }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={!code} onClick={copyCode}>
              <Copy size={14} aria-hidden="true" />
              {t({ zh: '复制验证码', en: 'Copy code' })}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={!config}
              onClick={toggleQr}
              aria-expanded={Boolean(qr)}
              aria-controls="totp-qr"
            >
              <QrCode size={14} aria-hidden="true" />
              {qr ? t({ zh: '收起二维码', en: 'Hide QR code' }) : t({ zh: '生成二维码', en: 'Generate QR code' })}
            </Button>
          </div>
        </section>
      </div>
      <div id="totp-qr" hidden={!qr}>
        {qr && (
          <div className="flex flex-col items-start gap-4 border-t border-line p-4 sm:flex-row sm:items-center sm:p-6">
            <img
              src={qr}
              alt={t({ zh: '身份验证器导入二维码', en: 'Authenticator setup QR code' })}
              width={224}
              height={224}
              className="h-auto max-w-full shrink-0 rounded-md border border-line"
            />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-ink">{t({ zh: '导入身份验证器', en: 'Import into an authenticator' })}</p>
              <p className="text-xs leading-5 text-ink-2">
                {t({ zh: '用身份验证器扫码添加。二维码含有密钥，请妥善保管。', en: 'Scan with your authenticator app. Keep this QR code private because it contains your key.' })}
              </p>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}
