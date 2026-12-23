import { Input } from '@/components/ui/Input';
import { compareRtc } from '@/lib/rtc-risk';
import { useEffect, useState } from 'react';
import { ChevronRight, Download, RotateCw } from 'lucide-react';
import { Panel } from '@/components/ui/Panel';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/tool/ToolActions';
import { useI18n } from '@/i18n/I18nProvider';
import { downloadText } from '@/lib/download';
import { collectEnvironment, checkDns, localCandidates } from '@/lib/env-collect';

const labels = {
  timezone: [
    '时区',
    'Time zone',
    '匹配上海、重庆、哈尔滨或乌鲁木齐时区。',
    'Matches Shanghai, Chongqing, Harbin or Urumqi time zones.',
  ],
  language: [
    '首选语言',
    'Languages',
    '浏览器语言列表包含 zh、zh-CN 或 zh-Hans。',
    'Looks for zh, zh-CN or zh-Hans in preferred languages.',
  ],
  cjkFont: [
    '中文字体',
    'Chinese fonts',
    '通过 Canvas 字宽估算字体可用性。未检出时无法区分字体缺失和访问限制。',
    'Canvas estimates font availability. No matches may mean missing fonts or restricted access.',
  ],
  vendorFont: [
    '厂商字体',
    'Vendor fonts',
    '检查微软雅黑、宋体、黑体、苹方和冬青黑体，可能与上一项重叠。',
    'Checks YaHei, SimSun, SimHei, PingFang SC and Hiragino Sans GB. May overlap with Chinese fonts.',
  ],
  browserUA: [
    '浏览器标识',
    'Browser UA',
    '匹配 QQ、UC、小米、华为、360SE 或傲游浏览器标识。',
    'Checks for QQ, UC, Miui, Huawei, 360SE or Maxthon browser identifiers.',
  ],
  deviceBrand: [
    '设备品牌',
    'Device brand',
    '在平台及 UA 中查找小米、华为、OPPO 或 vivo 标识。浏览器可能省略品牌。',
    'Looks for Xiaomi, Huawei, OPPO or vivo in platform and UA strings. Brands may be omitted.',
  ],
  intlLocale: [
    '数字区域格式',
    'Number locale',
    '检查 Intl 数字格式是否包含 zh-CN。',
    'Checks whether the number formatting locale includes zh-CN.',
  ],
  utcOffset: [
    'UTC 偏移',
    'UTC offset',
    '当前时间比 UTC 快 480 分钟，多个地区共用此偏移。',
    'UTC+8 is shared by multiple regions.',
  ],
  emojiProxy: [
    '表情宽度 · 仅供参考',
    'Emoji · estimate',
    '😀 与 🀄 在 72px 下宽度差超过 0.5px 时计分。仅反映字体差异。',
    'Counts a width difference above 0.5px between 😀 and 🀄 at 72px. Reflects font variation only.',
  ],
};
const levels = {
  low: ['低', 'Low', 'success', 'text-ok'],
  medium: ['中', 'Medium', 'warning', 'text-warn'],
  high: ['高', 'High', 'danger', 'text-danger'],
} as const;

export default function RiskPanel({ active }: { active: boolean }) {
  const { t } = useI18n();
  const tr = (zh: string, en: string) => t({ zh, en });
  const [report, setReport] = useState(collectEnvironment);
  const [rtc, setRtc] = useState<string[] | null>();
  const [egress, setEgress] = useState('');
  const comparison = compareRtc(rtc ?? [], egress);
  const [dns, setDns] = useState<string>();
  const [request, setRequest] = useState(false);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    setRtc(undefined);
    localCandidates(controller.signal).then((result) => {
      if (!controller.signal.aborted) setRtc(result);
    });
    return () => controller.abort();
  }, [active, report]);
  useEffect(() => {
    if (!active || !request) return;
    const controller = new AbortController();
    let disposed = false;
    const timer = setTimeout(() => controller.abort(), 8000);
    checkDns(controller.signal)
      .catch(() => 'error')
      .then((value) => {
        clearTimeout(timer);
        if (!disposed) {
          setDns(value);
          setRequest(false);
        }
      });
    return () => {
      disposed = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [request, active]);
  useEffect(() => {
    if (!active) setRequest(false);
  }, [active]);

  const [zh, en, tone, color] = levels[report.level];
  const missing = tr('不可用', 'Unavailable');
  const pending = tr('检测中…', 'Checking…');
  const json = JSON.stringify({ ...report, webRTC: rtc, rtcComparison: { egress, ...comparison }, dns }, null, 2);
  return (
    <div className="space-y-4">
      <Panel bodyClassName="flex flex-wrap items-center gap-5">
        <div className={'relative size-32 shrink-0 ' + color}>
          <svg className="size-full -rotate-90" viewBox="0 0 120 120" aria-hidden>
            <circle cx="60" cy="60" r="53" fill="none" strokeWidth="9" className="stroke-line" />
            <circle
              cx="60"
              cy="60"
              r="53"
              pathLength="100"
              strokeDasharray={report.total + ' 100'}
              stroke="currentColor"
              fill="none"
              strokeWidth="9"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <strong className="text-4xl tabular-nums">{report.total}</strong>
            <span className="text-xs text-ink-3">/ 100</span>
          </div>
        </div>
        <div className="min-w-0 flex-1 basis-64 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <strong>{tr('环境信号匹配度', 'Environment signal match')}</strong>
            <Badge tone={tone}>{tr(zh, en)}</Badge>
            <span className="text-xs text-ink-3">
              {report.signals.filter((s) => s.available).length}/9 {tr('项可用', 'available')}
            </span>
          </div>
          <p className="max-w-3xl text-sm text-ink-2">
            {tr(
              '分数反映当前浏览器与预设中文环境特征的匹配程度，不代表任何平台的账号判定或封禁结论。默认检测在本地完成，不上传报告。',
              'The score measures similarity to predefined Chinese locale settings. It cannot predict account decisions or bans. Default checks run locally and never upload the report.',
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setReport(collectEnvironment());
                setRequest(false);
                setDns(undefined);
              }}
            >
              <RotateCw size={14} />
              {tr('重新检测', 'Recheck')}
            </Button>
            <CopyButton text={json} label={tr('复制 JSON 报告', 'Copy JSON report')} />
            <Button size="sm" onClick={() => downloadText('environment.json', json, 'application/json')}>
              <Download size={14} />
              {tr('下载 JSON', 'Download JSON')}
            </Button>
          </div>
        </div>
      </Panel>
      <Panel
        title={tr('信号明细', 'Signal breakdown')}
        subtitle={tr(
          '展开查看规则。得分 / 权重，不可用项计 0 分。',
          'Expand for rules. Points / weight. Unavailable signals score zero.',
        )}
        noPadding
      >
        {report.signals.map((s) => {
          const [name, title, hint, description] = labels[s.key];
          return (
            <details key={s.key} className="group border-b border-line last:border-0">
              <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-sm hover:bg-surface-2 md:grid-cols-[13rem_4rem_7rem_1fr]">
                <span className="flex items-center gap-1">
                  <ChevronRight size={15} className="shrink-0 group-open:rotate-90" />
                  {tr(name, title)}
                </span>
                <span className="font-mono text-xs">
                  {s.score} / {s.weight}
                </span>
                <Badge className="justify-self-start" tone={s.hit ? 'accent' : 'neutral'}>
                  {!s.available ? missing : s.hit ? tr('命中', 'Match') : tr('未命中', 'No match')}
                </Badge>
                <span className="col-span-full truncate font-mono text-xs text-ink-2 md:col-span-1">
                  {s.detail || '—'}
                </span>
              </summary>
              <div className="space-y-1 px-9 pb-3 text-sm text-ink-2">
                <p>{tr(hint, description)}</p>
                <p className="break-all font-mono text-xs">{s.detail}</p>
              </div>
            </details>
          );
        })}
      </Panel>
      <Panel
        title={tr('附加检查 · 不计分', 'Additional checks · unscored')}
        bodyClassName="space-y-4 text-sm"
      >
        <div>
          <strong>WebRTC</strong>
          <p className="break-all" role="status">
            {rtc === undefined
              ? pending
              : rtc === null
                ? missing
                : rtc.join(', ') || tr('未获得候选地址', 'No candidates returned')}
          </p>
          <p className="text-xs text-ink-3">
            {tr(
              '只读取本地候选地址。mDNS 表示地址被隐藏。可从 IP 工具箱复制出口 IP，在下方进行同协议地址比较；这里不发起额外请求。',
              'Local candidates only; mDNS masks addresses. Paste your egress IP from the IP toolkit to compare the same IP family. No extra requests are made here.',
            )}
          </p>
          <label className="mt-3 block space-y-1">
            <span>{tr('已知出口 IP（可选）', 'Known egress IP (optional)')}</span>
            <Input value={egress} onChange={(e) => setEgress(e.target.value)} placeholder="IPv4 / IPv6" />
          </label>
          {egress.trim() && <p role="status" className={comparison.state === 'mismatch' ? 'text-danger' : 'text-ink-2'}>
            {comparison.state === 'mismatch'
              ? tr('疑似地址泄露：发现与出口不同的公网候选地址。多网卡也可能导致差异。', 'Possible address leak: a public candidate differs from the egress IP. Multiple interfaces can also cause this.') + ' ' + comparison.exposed.join(', ')
              : comparison.state === 'match'
                ? tr('已观察到的同协议公网地址与出口一致。', 'Observed public addresses in the same IP family match the egress.')
                : tr('证据不足：没有同协议公网候选地址，或输入不是有效 IP。', 'Inconclusive: no public candidate in the same IP family, or an invalid input IP.')}
          </p>}
        </div>
        <div>
          <strong>{tr('自动化相关特征', 'Automation indicators')}</strong>
          <p>{report.automation.join(', ') || tr('未发现', 'None detected')}</p>
          <p className="text-xs text-ink-3">
            {tr(
              '隐私设置也可能导致插件列表为空。',
              'Privacy settings can also produce an empty plugin list.',
            )}
          </p>
        </div>
        <div className="space-y-2">
          <strong>{tr('DNS 连通性', 'DNS connectivity')}</strong>
          <p className="text-xs text-ink-3">
            {tr(
              '点击后向 Cloudflare 发送 example.com 的 A 记录查询。耗时包含 HTTPS 请求，不反映系统 DNS 或泄露情况。',
              'Click to query Cloudflare for example.com A records. Timing includes HTTPS. This cannot identify system DNS or detect leaks.',
            )}
          </p>
          <Button size="sm" disabled={request} onClick={() => setRequest(true)}>
            {request ? pending : tr('测试 DNS', 'Test DNS')}
          </Button>
          <p role="status">
            {!request &&
              (dns === 'error'
                ? tr('查询失败或超时，请检查网络。', 'Query failed or timed out. Check your connection.')
                : dns)}
          </p>
        </div>
      </Panel>
    </div>
  );
}
