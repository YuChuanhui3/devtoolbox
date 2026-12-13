export const weights = {
  timezone: 26,
  language: 20,
  cjkFont: 16,
  vendorFont: 10,
  browserUA: 8,
  deviceBrand: 6,
  intlLocale: 6,
  utcOffset: 4,
  emojiProxy: 4,
} as const;

export interface RiskSignal {
  key: keyof typeof weights;
  weight: number;
  hit: boolean;
  score: number;
  detail: string;
  available: boolean;
}
export interface RiskReport {
  total: number;
  level: 'low' | 'medium' | 'high';
  signals: RiskSignal[];
}
export interface Environment {
  timezone?: string;
  languages?: readonly string[];
  fonts?: string[];
  ua?: string;
  platform?: string;
  locale?: string;
  offset?: number;
  emoji?: [number, number];
}

export const vendorFonts = ['Microsoft YaHei', 'SimSun', 'SimHei', 'PingFang SC', 'Hiragino Sans GB'];
export const cjkFonts = [
  ...vendorFonts.slice(0, 4),
  'KaiTi',
  'FangSong',
  'STHeiti',
  'STSong',
  'Noto Sans CJK SC',
  'Source Han Sans SC',
  'WenQuanYi Micro Hei',
];

export function riskLevel(total: number): RiskReport['level'] {
  return total <= 30 ? 'low' : total <= 60 ? 'medium' : 'high';
}

export function scoreEnvironment(e: Environment): RiskReport {
  const signals: RiskSignal[] = [];
  function add(key: RiskSignal['key'], detail: string | undefined, match: boolean) {
    const weight = weights[key];
    const available = !!detail;
    const hit = available && match;
    signals.push({ key, detail: detail ?? '', available, hit, weight, score: hit ? weight : 0 });
  }
  add('timezone', e.timezone, /^Asia\/(Shanghai|Chongqing|Harbin|Urumqi)$/.test(e.timezone ?? ''));
  add('language', e.languages?.join(', '), !!e.languages?.some((l) => /^zh(-CN|-Hans)?$/i.test(l)));
  for (const [key, list] of [
    ['cjkFont', cjkFonts],
    ['vendorFont', vendorFonts],
  ] as const) {
    const found = e.fonts?.filter((font) => list.includes(font));
    add(key, found?.join(', ') || (found ? '0' : undefined), !!found?.length);
  }
  add('browserUA', e.ua, /QQBrowser|UCBrowser|MiuiBrowser|HuaweiBrowser|360SE|Maxthon/i.test(e.ua ?? ''));
  const device = [e.platform, e.ua].filter(Boolean).join(' · ');
  const brand = device.match(/XiaoMI|HUAWEI|OPPO|vivo/i);
  add('deviceBrand', brand?.[0] || device, !!brand);
  add('intlLocale', e.locale, /(^|-)zh-CN($|-)/i.test(e.locale ?? ''));
  add('utcOffset', e.offset === undefined ? undefined : String(-e.offset) + ' min', e.offset === -480);
  add('emojiProxy', e.emoji?.join(' / '), !!e.emoji && Math.abs(e.emoji[0] - e.emoji[1]) > 0.5);
  const total = signals.reduce((sum, signal) => sum + signal.score, 0);
  return { total, level: riskLevel(total), signals };
}
