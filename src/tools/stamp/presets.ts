import type { L10n, Locale } from '@/i18n/locale';
import { layer, type LayerId, type Stamp, type TextLayer } from './render';

interface Preset {
  id: string;
  name: L10n;
  create: (locale: Locale) => Stamp;
  fields?: Partial<Record<LayerId, L10n>>;
  date?: LayerId;
}

type PresetOptions = Partial<Stamp> | ((locale: Locale) => Partial<Stamp>);

function preset(
  id: string, zh: string, en: string, shape: Stamp['shape'], layout: Stamp['layout'],
  main: L10n, bottom: L10n = label('', ''), settings: PresetOptions = {},
  fields?: Preset['fields'], date?: LayerId,
): Preset {
  return {
    id, name: label(zh, en), fields, date,
    create: (locale) => ({
      shape, layout, color: '#b92c2b', outer: 3.5, inner: 0, filled: false, aging: 0,
      main: layer(main[locale], layout === 'arc' || layout === 'rows' ? 23 : 32, { spacing: layout === 'arc' || layout === 'rows' ? 3 : 0 }),
      secondary: layer('', 12, { font: 'sans', bold: false, spacing: 1 }),
      center: layer(layout === 'arc' ? '★' : '', 51),
      bottom: layer(bottom[locale], 18),
      code: layer('', 9, { font: 'sans', spacing: 1 }),
      ...(typeof settings === 'function' ? settings(locale) : settings),
    }),
  };
}

const label = (zh: string, en: string): L10n => ({ zh, en });
const letters = (locale: Locale, zh: string, en: string, size: number, options?: Partial<TextLayer>) =>
  layer(label(zh, en)[locale], size, options);
const sample = label('示例设计工作室', 'EXAMPLE STUDIO');
const sampleDate = '2030-01-01';
const blue = '#235993';
const upper = label('上文字', 'Upper text');
const middle = label('中文字', 'Middle text');
const lower = label('下文字', 'Lower text');
const dateLabel = label('日期', 'Date');
const fieldsForBands = { main: upper, center: middle, bottom: lower };
const fieldsForRows = {
  main: label('外圈主文字', 'Outer ring text'), secondary: label('中心第二行', 'Center line 2'),
  center: label('中心第一行', 'Center line 1'), bottom: label('底部内容', 'Bottom text'),
  code: label('中心第三行', 'Center line 3'),
};
const fieldsForScript = (language: L10n): Preset['fields'] => ({
  main: language, secondary: label('中文副文字', 'Secondary Chinese text'),
  bottom: label('中文底文字', 'Chinese bottom text'), code: label('第二行底文字', 'Second bottom line'),
});

export const presets = [
  preset('round', '圆形印章', 'Round seal', 'round', 'arc', sample),
  preset('official', '公章印章', 'Company seal', 'round', 'arc', sample, undefined,
    { outer: 4, code: layer('0000000000000', 9, { font: 'sans', spacing: 1 }) }),
  preset('branch', '分公司公章', 'Branch company seal', 'round', 'arc', sample,
    label('示例分公司', 'EXAMPLE BRANCH'), { outer: 4.5 }),
  preset('contract', '合同专用章', 'Contract seal', 'round', 'arc', sample,
    label('合同专用章', 'CONTRACT'), { center: layer('', 40), outer: 4.5 }),
  preset('business', '业务专用章', 'Business seal', 'round', 'arc', sample,
    label('业务专用章', 'BUSINESS'), { center: layer('(8)', 27, { font: 'sans' }), outer: 4.5 }),

  preset('oval', '椭圆印章', 'Oval seal', 'oval', 'arc', sample, label('椭圆专用章', 'OVAL SEAL'),
    { center: layer('', 24) }),
  preset('invoice', '发票专用章', 'Invoice seal', 'oval', 'arc', sample, label('发票专用章', 'INVOICE'),
    { center: layer('000000000000000', 17, { font: 'sans', spacing: 1.2 }), outer: 4.5 },
    { center: label('发票编号', 'Invoice number') }),
  preset('customs', '报关专用章', 'Customs declaration seal', 'oval', 'arc', sample, label('报关专用章', 'CUSTOMS'),
    { center: layer('', 20), outer: 4.5, inner: 1 }),
  preset('fee', '收费专用章', 'Fee collection seal', 'oval', 'arc', sample, label('收费专用章', 'FEES'),
    { center: layer('(8)', 27, { font: 'sans' }), outer: 4.5 }),
  preset('cash', '现金收讫', 'Cash received seal', 'oval', 'arc', sample, label('现金收讫', 'CASH RECEIVED'),
    { center: layer(sampleDate, 20, { font: 'sans' }), bands: 'box' }, { center: dateLabel }, 'center'),
  preset('finance', '财务章', 'Finance seal', 'oval', 'arc', sample, label('财务专用章', 'FINANCE'),
    (locale) => ({ center: letters(locale, '示例项目部', 'PROJECT OFFICE', 20), outer: 4.5 })),

  preset('name', '法人私章', 'Legal representative name seal', 'square', 'name-grid', label('示', 'S'), label('印', 'L'),
    (locale) => ({
      main: letters(locale, '示', 'S', 48, { font: 'brush' }),
      secondary: letters(locale, '例', 'E', 48, { font: 'brush' }),
      center: letters(locale, '之', 'A', 48, { font: 'brush' }),
      bottom: letters(locale, '印', 'L', 48, { font: 'brush' }),
      outer: 5,
    }), {
      main: label('左上文字', 'Top-left text'), secondary: label('右上文字', 'Top-right text'),
      center: label('左下文字', 'Bottom-left text'), bottom: label('右下文字', 'Bottom-right text'),
    }),
  preset('diamond', '菱形章', 'Diamond seal', 'diamond', 'stack', label('示例仓库', 'WAREHOUSE'), label('收货专用章', 'RECEIVING'),
    (locale) => ({ main: letters(locale, '示例仓库', 'WAREHOUSE', 16), center: layer('✓', 28),
      bottom: letters(locale, '收货专用章', 'RECEIVING', 14), code: layer('01', 10, { y: -15 }), outer: 4 })),
  preset('slim', '扁名章', 'Wide name seal', 'strip', 'stack', label('山川之印', 'SHAN CHUAN'),
    undefined, (locale) => ({ main: letters(locale, '山川之印', 'SHAN CHUAN', 38, { font: 'brush', spacing: 3 }), outer: 5 })),
  preset('practice', '执业章', 'Professional practice seal', 'oval', 'arc', label('示例工程执业印章', 'EXAMPLE PRACTICE'),
    sample, (locale) => ({
      center: letters(locale, '示例姓名 · 000000', 'SAMPLE NAME · 000000', 15, { y: -7 }),
      code: layer(sampleDate, 11, { font: 'sans' }), bands: 'box', outer: 4,
    }), { center: label('姓名与编号', 'Name and number'), code: dateLabel }, 'code'),
  preset('cost', '造价章', 'Cost consulting seal', 'rectangle', 'stack', label('工程造价咨询', 'COST CONSULTING'), sample,
    (locale) => ({
      main: letters(locale, '工程造价咨询', 'COST CONSULTING', 24),
      center: letters(locale, '编', 'ESTIMATE', 24),
      bottom: letters(locale, sample.zh, sample.en, 13),
      code: layer(sampleDate, 10, { y: 4 }), bands: 'box', outer: 4,
    }), { code: label('有效期至', 'Valid until') }, 'code'),
  preset('certification', '认证章', 'Certification seal', 'round', 'stack', label('检验认证', 'CERTIFICATION'),
    label('示例标志', 'SAMPLE MARK'), { mark: 'check', inner: 1.25, center: layer('', 44) }),
  preset('seam', '骑缝章', 'Seam seal', 'round', 'arc', sample, label('骑缝专用章', 'SEAM SEAL'),
    { outer: 4, seam: 'whole', code: layer('0000000000000', 9) }),
  preset('fingerprint', '指纹章', 'Fingerprint seal', 'round', 'arc', sample, label('指纹样章', 'FINGERPRINT'),
    { mark: 'fingerprint', center: layer('', 52), outer: 3, aging: 10 }),
  preset('english', '英文章', 'English seal', 'round', 'arc', label('EXAMPLE STUDIO', 'EXAMPLE STUDIO'),
    label('COMMON SEAL', 'COMMON SEAL'), { secondary: layer('DESIGN DEPARTMENT', 10), inner: 2.5, center: layer('★', 34) }),
  preset('tibetan', '藏文章', 'Tibetan seal', 'round', 'script', label('དཔེ་མཚོན།', 'དཔེ་མཚོན།'),
    label('印章样式', '印章样式'), {
      secondary: layer('示例设计工作室', 15, { spacing: 2 }),
      center: layer('★', 30), code: layer('དཔེ།', 13),
    }, fieldsForScript(label('藏文主文字', 'Tibetan title'))),
  preset('hong-kong', '香港章', 'Hong Kong seal', 'round', 'arc', label('EXAMPLE HONG KONG', 'EXAMPLE HONG KONG'),
    label('樣式章', '樣式章'), { secondary: layer('香港示例設計有限公司', 15, { spacing: 2 }),
      center: layer('示例', 24), inner: 2, outer: 5 }),
  preset('uyghur', '维文章', 'Uyghur seal', 'round', 'script', label('مىسال تامغا', 'مىسال تامغا'),
    label('印章样式', '印章样式'), {
      secondary: layer('示例设计工作室', 15, { spacing: 2 }),
      center: layer('★', 30), code: layer('مىسال', 13),
    }, fieldsForScript(label('维文主文字', 'Uyghur title'))),
  preset('linear', '条形章', 'Linear seal', 'strip', 'stack', sample, undefined,
    (locale) => ({
      main: letters(locale, sample.zh, sample.en, 23),
      secondary: layer('EXAMPLE STUDIO', 13, { font: 'sans', spacing: 1 }), outer: 4.5,
    })),

  preset('inspection', '质检小圆章', 'Small round inspection seal', 'round', 'stack', label('质量检验', 'QUALITY CHECK'),
    label('品质部', 'QC DEPARTMENT'), (locale) => ({
      center: letters(locale, '合格', 'PASS', 32),
      main: letters(locale, '质量检验', 'QUALITY CHECK', 17), bands: 'double', color: blue,
    }), fieldsForBands),
  preset('inspection-small-2', '质检小圆章2', 'Small round inspection seal 2', 'round', 'stack', label('检验合格', 'PASSED'),
    label('检验员 01', 'INSPECTOR 01'), { color: blue, outer: 5, inner: 2, bands: 'single' }, fieldsForBands),
  preset('inspection-large', '质检大圆章', 'Large round inspection seal', 'round', 'rows', label('示例质量检验专用章', 'QUALITY INSPECTION'),
    label('质量管理部', 'QUALITY CONTROL'), (locale) => ({
      center: letters(locale, '检验合格', 'PASSED', 22, { y: -14 }),
      secondary: letters(locale, '检验员 01', 'INSPECTOR 01', 13, { y: -5 }),
      code: layer(sampleDate, 12, { y: 12 }), inner: 1.3, color: blue,
    }), fieldsForRows),
  preset('inspection-square', '质检方形章', 'Square inspection seal', 'square', 'stack', label('质量检验', 'QUALITY CHECK'),
    label('检验员 01', 'INSPECTOR 01'), (locale) => ({
      main: letters(locale, '质量检验', 'QUALITY CHECK', 16),
      center: letters(locale, '合格', 'PASS', 36), bands: 'double', color: blue, inner: 1.5,
    }), fieldsForBands),
  preset('void-round', '作废小圆章', 'Small round void seal', 'round', 'stack', label('作废', 'VOID'),
    undefined, { outer: 5 }),
  preset('void', '作废方形章', 'Square void seal', 'square', 'stack', label('文件管理', 'DOCUMENT CONTROL'),
    label('停止使用', 'DO NOT USE'), (locale) => ({
      main: letters(locale, '文件管理', 'DOCUMENT CONTROL', 16),
      center: letters(locale, '作废', 'VOID', 33), bands: 'double',
    }), fieldsForBands),
  preset('shipping', '出货专用章', 'Shipping seal', 'rectangle', 'stack', label('示例仓库', 'SAMPLE WAREHOUSE'),
    label('出货核验', 'DISPATCH CHECK'), (locale) => ({
      main: letters(locale, '示例仓库', 'SAMPLE WAREHOUSE', 13),
      center: letters(locale, '出货专用', 'DISPATCH', 23),
      bottom: letters(locale, '出货核验', 'DISPATCH CHECK', 13), bands: 'double', color: blue,
    }), fieldsForBands),
  preset('controlled', '受控文件章', 'Controlled document seal', 'rectangle', 'stack', label('文件管理', 'DOCUMENT CONTROL'),
    label('仅供内部使用', 'INTERNAL USE'), (locale) => ({
      main: letters(locale, '文件管理', 'DOCUMENT CONTROL', 13),
      center: letters(locale, '受控文件', 'CONTROLLED', 23),
      bottom: letters(locale, '仅供内部使用', 'INTERNAL USE', 13), bands: 'double',
    }), fieldsForBands),
  preset('controlled-2', '受控文件章2', 'Controlled document seal 2', 'rectangle', 'stack', label('受控文件', 'CONTROLLED'),
    label('文件管理', 'DOCUMENT CONTROL'), {
      bands: 'box', inner: 1.2, center: layer('A-001', 17),
    }, { center: label('文件编号', 'Document number'), code: label('自定义文字', 'Custom text') }),
  preset('date', '日期圆章', 'Round date seal', 'round', 'stack', label('日期章', 'DATE SEAL'),
    label('示例工作室', 'EXAMPLE STUDIO'), (locale) => ({
      main: letters(locale, '日期章', 'DATE SEAL', 22),
      center: layer(sampleDate, 20, { font: 'sans' }), bands: 'double', inner: 1.5,
    }), { center: dateLabel, code: label('自定义文字', 'Custom text') }, 'center'),
  preset('prototype', '试制文件章', 'Prototype document seal', 'round', 'rows', label('试制文件专用章', 'PROTOTYPE DOCUMENT'),
    label('示例研发部', 'RESEARCH & DEVELOPMENT'), (locale) => ({
      center: letters(locale, '试制', 'DRAFT', 24, { y: -14 }),
      secondary: letters(locale, '版本 A', 'VERSION A', 13, { y: -5 }),
      code: layer('001', 12, { y: 12 }),
    }), fieldsForRows),
  preset('inspection-oval', '检验椭圆章', 'Oval inspection seal', 'oval', 'arc', label('质量检验部门', 'QUALITY INSPECTION'),
    label('检验合格', 'PASSED'), { center: layer('QC 01', 22, { font: 'sans' }), color: blue }),
];

const quickBase = presets[0].create('zh');

export const quickStyles: Array<{ name: L10n; style: Partial<Stamp> }> = [
  { name: label('朱文方印', 'Red square'), style: { shape: 'square', outer: 5, aging: 12 } },
  { name: label('白文方印', 'Carved square'), style: { shape: 'square', filled: true, aging: 14 } },
  { name: label('双框方印', 'Double square'), style: { shape: 'square', outer: 3, inner: 1.8 } },
  { name: label('古铜方印', 'Bronze square'), style: { shape: 'square', color: '#865533', outer: 6, aging: 35 } },
  { name: label('单线圆印', 'Round outline'), style: { shape: 'round', outer: 4 } },
  { name: label('青黛圆印', 'Indigo round'), style: { shape: 'round', color: '#2b546b', outer: 3, inner: 2 } },
  { name: label('白文圆印', 'Carved circle'), style: { shape: 'round', filled: true, color: '#8a292b', aging: 23 } },
  { name: label('墨色椭圆', 'Ink oval'), style: { shape: 'oval', color: '#343b37', outer: 5 } },
  { name: label('松绿椭圆', 'Pine oval'), style: { shape: 'oval', color: '#356658', filled: true } },
  { name: label('朱文长印', 'Wide outline'), style: { shape: 'rectangle', outer: 3, inner: 2 } },
  { name: label('白文长印', 'Carved wide seal'), style: { shape: 'rectangle', filled: true, aging: 22 } },
  { name: label('菱花印', 'Diamond'), style: { shape: 'diamond', outer: 3, inner: 1.4, color: '#8b3754' } },
];

export function quickStamp(text: string, style: Partial<Stamp>): Stamp {
  const wide = style.shape === 'rectangle' || style.shape === 'oval';
  const size = style.shape === 'diamond' ? 32 : wide ? 38 : 61;
  return {
    ...quickBase,
    center: layer('', 0),
    layout: wide ? 'stack' : 'grid',
    main: layer(text, size, { font: 'brush', spacing: wide ? 4 : 0 }),
    ...style,
  };
}
