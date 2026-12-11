export const filters = {
  none: ['无', 'None'],
  verticalFlip: ['垂直翻转', 'Flip vertically'],
  horizontalFlip: ['水平翻转', 'Flip horizontally'],
  flip: ['水平与垂直翻转', 'Flip both axes'],
  rainbow1: ['彩虹 · 按行', 'Rainbow · rows'],
  rainbow2: ['彩虹 · 按列', 'Rainbow · columns'],
  rainbow3: ['彩虹 · 对角线', 'Rainbow · diagonal'],
  chromostereopsis1: ['红蓝配色', 'Red and blue'],
  chromostereopsis2: ['蓝红配色', 'Blue and red'],
  sleek: ['渐变灰阶', 'Grayscale gradient'],
  bashComment: ['Bash 注释', 'Bash comment'],
  cComment: ['C 注释', 'C comment'],
  cppComment: ['C++ 注释', 'C++ comment'],
  fortranComment: ['Fortran 注释', 'Fortran comment'],
  latexComment: ['LaTeX 注释', 'LaTeX comment'],
  luaComment: ['Lua 注释', 'Lua comment'],
  mySqlComment: ['MySQL 注释', 'MySQL comment'],
  echoCommands: ['Shell echo 命令', 'Shell echo commands'],
  vbComment: ['Visual Basic 注释', 'Visual Basic comment'],
} as const;
export type Filter = keyof typeof filters;

export function filterArt(text: string, filter: Filter) {
  if (!text) return '';
  const rows = text.split('\n');
  const prefixes: Partial<Record<Filter, string>> = {
    bashComment: '# ', cppComment: '// ', fortranComment: '! ', latexComment: '% ',
    luaComment: '-- ', mySqlComment: '-- ', vbComment: "' ",
  };
  const prefix = prefixes[filter];
  if (prefix) return rows.map((row) => prefix + row).join('\n');
  if (filter === 'cComment') return ['/*', ...rows.map((row) => ' * ' + row.replaceAll('*/', '* /')), ' */'].join('\n');
  if (filter === 'echoCommands') return rows.map((row) => "echo '" + row.replaceAll("'", "'\\''") + "'").join('\n');
  if (filter === 'verticalFlip' || filter === 'flip') rows.reverse();
  if (filter === 'horizontalFlip' || filter === 'flip') {
    const width = Math.max(...rows.map((row) => Array.from(row).length));
    const mirror: Record<string, string> = { '/': '\\', '\\': '/', '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<' };
    return rows.map((row) => {
      const glyphs = Array.from(row);
      return ' '.repeat(width - glyphs.length) + glyphs.reverse().map((glyph) => mirror[glyph] ?? glyph).join('');
    }).join('\n');
  }
  return rows.join('\n');
}

export function artColor(filter: Filter, row: number, column: number) {
  const rainbow = ['#d22d32', '#b76000', '#967100', '#257745', '#047395', '#405ccb', '#9436b6'];
  switch (filter) {
    case 'rainbow1': return rainbow[row % rainbow.length];
    case 'rainbow2': return rainbow[column % rainbow.length];
    case 'rainbow3': return rainbow[(row + column) % rainbow.length];
    case 'chromostereopsis1': return row % 2 ? '#2468e5' : '#df3145';
    case 'chromostereopsis2': return row % 2 ? '#df3145' : '#2468e5';
    case 'sleek': return ['#172032', '#35455f', '#576983', '#70839a'][row % 4];
  }
  return undefined;
}
