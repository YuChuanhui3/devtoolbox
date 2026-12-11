import type { L10n, Locale } from '@/i18n/locale';
import { layer, type Stamp } from './render';

interface Preset {
  id: string;
  name: L10n;
  create: (locale: Locale) => Stamp;
}

function preset(id: string, zh: string, en: string, shape: Stamp['shape'], layout: Stamp['layout'],
  main: L10n, bottom: L10n = { zh: '', en: '' }, options: Partial<Stamp> = {}): Preset {
  return {
    id, name: { zh, en },
    create: (locale) => ({
      shape, layout, color: '#b92c2b', outer: 3.5, inner: 0, filled: false, aging: 0,
      main: layer(main[locale], layout === 'arc' ? 23 : 32, { spacing: layout === 'arc' ? 3 : 0 }),
      secondary: layer('', 12, { font: 'sans', bold: false, spacing: 1 }),
      center: layer(layout === 'arc' ? '★' : '', 51),
      bottom: layer(bottom[locale], 18),
      code: layer('', 9, { font: 'sans', spacing: 1 }),
      ...options,
    }),
  };
}

const sample = { zh: '示例设计工作室', en: 'EXAMPLE STUDIO' };
const label = (zh: string, en: string) => ({ zh, en });

export const presets = [
  preset('round', '圆形印章', 'Round seal', 'round', 'arc', sample),
  preset('branch', '分公司章', 'Branch seal', 'round', 'arc', label('示例设计工作室分部', 'EXAMPLE STUDIO BRANCH')),
  preset('contract', '合同专用章', 'Contract seal', 'round', 'arc', sample, label('合同专用章', 'CONTRACT')),
  preset('business', '业务专用章', 'Business seal', 'round', 'arc', sample, label('业务专用章', 'BUSINESS')),
  preset('oval', '椭圆印章', 'Oval seal', 'oval', 'arc', sample, undefined, { center: layer('★', 36) }),
  preset('invoice', '发票专用章', 'Invoice seal', 'oval', 'arc', sample, label('发票专用章', 'INVOICE'), { center: layer('', 23) }),
  preset('finance', '财务专用章', 'Finance seal', 'oval', 'arc', sample, label('财务专用章', 'FINANCE'), { center: layer('', 23) }),
  preset('name', '方形名章', 'Square name seal', 'square', 'stack', label('山川', 'SC'), undefined, { inner: 2 }),
  preset('diamond', '菱形章', 'Diamond seal', 'diamond', 'stack', label('合格', 'PASS'), undefined, { inner: 1.5 }),
  preset('slim', '扁名章', 'Wide name seal', 'rectangle', 'stack', label('设计样章', 'SAMPLE')),
  preset('bilingual', '双语印章', 'Bilingual seal', 'round', 'arc', sample, undefined, {
    secondary: layer('EXAMPLE STUDIO', 13, { spacing: 2 }), inner: 1.5,
  }),
  preset('inspection', '圆形质检章', 'Round inspection seal', 'round', 'stack', label('检验合格', 'INSPECTED'),
    label('质量检验', 'QUALITY CHECK'), { color: '#235993', inner: 1.5 }),
  preset('inspection-square', '方形质检章', 'Square inspection seal', 'square', 'stack', label('检查通过', 'PASSED'),
    label('质量检验', 'QUALITY CHECK'), { color: '#235993', inner: 1.5 }),
  preset('void', '作废章', 'Void seal', 'rectangle', 'stack', label('作废', 'VOID'), undefined, { inner: 2 }),
  preset('shipping', '出货章', 'Shipping seal', 'rectangle', 'stack', label('出货专用', 'DISPATCH')),
  preset('controlled', '受控文件章', 'Controlled document seal', 'rectangle', 'stack', label('受控文件', 'CONTROLLED'),
    label('文件管理', 'DOCUMENT')),
  preset('prototype', '试制文件章', 'Prototype seal', 'rectangle', 'stack', label('试制文件', 'PROTOTYPE')),
  preset('date', '日期章', 'Date seal', 'round', 'stack', label('日期', 'DATE'), undefined, { center: layer('2026-01-01', 23, { font: 'sans' }), inner: 1.5 }),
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
