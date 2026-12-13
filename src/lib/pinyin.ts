import { pinyin, polyphonic } from 'pinyin-pro';
const names: Record<string, string> = { 单: 'shàn', 仇: 'qiú', 解: 'xiè', 曾: 'zēng', 查: 'zhā' };
export function readings(text: string, surname = false) {
  const normal = pinyin(text, { type: 'array', nonZh: 'spaced' }),
    options = polyphonic(text, { type: 'array', nonZh: 'spaced' });
  return Array.from(text, (char, i) => {
    const value = (surname && i === 0 && names[char]) || normal[i] || char;
    return { char, value, options: [...new Set([value, ...(options[i] || [])])] };
  });
}
export const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300\u0301\u0304\u030c]/g, '')
    .normalize('NFC');
