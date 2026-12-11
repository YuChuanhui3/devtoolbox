import figlet, { type FontName } from 'figlet/browser';

const sources = import.meta.glob<string>('/node_modules/figlet/fonts/*.flf', { query: '?raw', import: 'default' });
const loaders = new Map(Object.entries(sources).map(([path, load]) => [path.split('/').pop()!.slice(0, -4), load]));
export const fontNames = [...loaders.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

export const layouts = ['full', 'fitted', 'controlled smushing', 'universal smushing', 'default'] as const;
export type Layout = typeof layouts[number];

export async function renderFont(font: string, text: string, options: {
  horizontalLayout: Layout;
  verticalLayout: Layout;
  width: number;
  whitespaceBreak: boolean;
}) {
  const name = font as FontName;
  if (!figlet.loadedFonts().includes(name)) {
    const load = loaders.get(font);
    if (!load) throw new Error('Unknown FIGlet font');
    const data = await load();
    if (!figlet.loadedFonts().includes(name)) figlet.parseFont(name, data);
  }
  const [, comment] = await figlet.metadata(name) ?? [];
  return { text: figlet.textSync(text, { font: name, ...options }), comment: comment?.trim() ?? '' };
}
