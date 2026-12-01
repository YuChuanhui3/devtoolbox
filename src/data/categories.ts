import type { CategoryId, CategoryMeta } from '@/types/tool';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'encode',
    name: { zh: '编码加密', en: 'Encoding & Crypto' },
    shortName: { zh: '编码加密', en: 'Encoding' },
    description: {
      zh: 'Base64、URL、Unicode、Hash、JWT 与 AES 等编码、摘要和加解密工具。',
      en: 'Encoding, digest and encryption tools such as Base64, URL, Unicode, hash, JWT and AES.',
    },
    icon: 'ShieldCheck',
  },
  {
    id: 'dev',
    name: { zh: '开发调试', en: 'Developer Utilities' },
    shortName: { zh: '开发调试', en: 'Developer' },
    description: {
      zh: '时间戳、UUID、正则、进制、HTTP 参考、Cron 与文本对比和 CSS / SVG 生成等开发辅助能力。',
      en: 'Helpers for daily development: timestamps, UUID, regex, radix, HTTP references, cron, text diff, and CSS / SVG generators.',
    },
    icon: 'Terminal',
  },
  {
    id: 'data',
    name: { zh: '数据格式', en: 'Data Formats' },
    shortName: { zh: '数据格式', en: 'Data' },
    description: {
      zh: 'JSON、YAML、XML、CSV、Query 等常见数据格式的格式化、校验与互相转换。',
      en: 'Format, validate and convert common data formats: JSON, YAML, XML, CSV and query strings.',
    },
    icon: 'Database',
  },
  {
    id: 'image',
    name: { zh: '图像处理', en: 'Image Tools' },
    shortName: { zh: '图像处理', en: 'Image' },
    description: {
      zh: '浏览器本地完成图片压缩与 JPG / PNG / WebP 格式转换及字符画生成，文件不上传。',
      en: 'Compress and convert JPG / PNG / WebP entirely in the browser — files never leave your device. Also includes an ASCII art generator.',
    },
    icon: 'Image',
  },
  {
    id: 'network',
    name: { zh: '网络工具', en: 'Network Tools' },
    shortName: { zh: '网络工具', en: 'Network' },
    description: {
      zh: 'IP、子网、DNS、HTTP / WebSocket 调试与 UA、MAC、robots.txt 等网络类生成查询工具。',
      en: 'IP, subnet, DNS, HTTP / WebSocket debugging, plus generators for UA, MAC addresses and robots.txt.',
    },
    icon: 'Network',
  },
  {
    id: 'text',
    name: { zh: '文本与 Markdown', en: 'Text & Markdown' },
    shortName: { zh: '文本与 Markdown', en: 'Text & MD' },
    description: {
      zh: '去重、排序、大小写、字数统计、多行编辑与 HTML 清理，以及 Markdown 实时渲染导出与 Mermaid 图表编辑。',
      en: 'Dedupe, sort, change case, count words, edit multiline text, clean HTML, and render / export Markdown live, and edit Mermaid diagrams.',
    },
    icon: 'Type',
  },];

export const CATEGORY_MAP = new Map<CategoryId, CategoryMeta>(
  CATEGORIES.map((category) => [category.id, category]),
);

export const getCategory = (id: string): CategoryMeta | undefined =>
  CATEGORY_MAP.get(id as CategoryId);
