export type Numbering = 'none' | 'ams' | 'all';
export const maxSourceLength = 12000;

export function normalizeLatex(source: string): string {
  const value = source.trim();
  const delimiters = [['$$', '$$'], ['\\[', '\\]'], ['\\(', '\\)'], ['$', '$']];
  for (const [open, close] of delimiters) {
    if (value.length >= open.length + close.length && value.startsWith(open) && value.endsWith(close)) {
      return value.slice(open.length, -close.length).trim();
    }
  }
  return value;
}

export function sharedFormulaUrl(current: string, source: string): string {
  const url = new URL(current);
  const params = new URLSearchParams({ formula: source }).toString();
  if (url.protocol === 'file:') {
    url.hash = '/tools/latex-editor?' + params;
  } else {
    url.search = '';
    url.hash = params;
  }
  return url.href;
}

export function responseFormula(result: string): string {
  const fenced = result.match(/^\s*```(?:latex|tex)?\s*([\s\S]*?)\s*```\s*$/i);
  return normalizeLatex(fenced?.[1] ?? result);
}

export const examples = [
  { zh: '高斯积分', en: 'Gaussian integral', source: String.raw`\int_{-\infty}^{\infty} e^{-x^2}\,\mathrm{d}x = \sqrt{\pi}` },
  { zh: '二次方程', en: 'Quadratic formula', source: String.raw`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}` },
  { zh: '泰勒展开', en: 'Taylor series', source: String.raw`e^x = \sum_{n=0}^{\infty} \frac{x^n}{n!}` },
  { zh: '旋转矩阵', en: 'Rotation matrix', source: String.raw`R(\theta) = \begin{pmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{pmatrix}` },
  { zh: '分段函数', en: 'Piecewise function', source: String.raw`|x| = \begin{cases} x, & x \ge 0 \\ -x, & x < 0 \end{cases}` },
  { zh: '化学方程', en: 'Chemical equation', source: String.raw`\ce{2H2 + O2 -> 2H2O}` },
];

export const palette = [
  { zh: '常用', en: 'Common', symbols: [
    ['±', '\\pm'], ['×', '\\times'], ['÷', '\\div'], ['≠', '\\ne'], ['≤', '\\leq'], ['≥', '\\geq'],
    ['≈', '\\approx'], ['∞', '\\infty'], ['→', '\\to'], ['⇔', '\\iff'], ['∈', '\\in'], ['⊂', '\\subset'], ['∪', '\\cup'], ['∩', '\\cap'],
  ] },
  { zh: '希腊字母', en: 'Greek', symbols: [
    ['α', '\\alpha'], ['β', '\\beta'], ['γ', '\\gamma'], ['δ', '\\delta'], ['ε', '\\epsilon'], ['θ', '\\theta'],
    ['λ', '\\lambda'], ['μ', '\\mu'], ['π', '\\pi'], ['ρ', '\\rho'], ['σ', '\\sigma'], ['φ', '\\phi'],
    ['ω', '\\omega'], ['Γ', '\\Gamma'], ['Δ', '\\Delta'], ['Σ', '\\Sigma'], ['Ω', '\\Omega'],
  ] },
  { zh: '分式与根式', en: 'Fractions & roots', symbols: [
    ['a⁄b', '\\frac{│}{}'], ['√x', '\\sqrt{│}'], ['ⁿ√x', '\\sqrt[│]{}'], ['xⁿ', '^{│}'], ['xₙ', '_{│}'],
    ['|x|', '\\left|│\\right|'], ['⌊x⌋', '\\left\\lfloor│\\right\\rfloor'], ['(x)', '\\left(│\\right)'],
  ] },
  { zh: '函数', en: 'Functions', symbols: [
    ['sin', '\\sin{│}'], ['cos', '\\cos{│}'], ['tan', '\\tan{│}'], ['log', '\\log_{│}{}'], ['ln', '\\ln{│}'],
    ['lim', '\\lim_{│ \\to \\infty}'], ['d/dx', '\\frac{\\mathrm{d}}{\\mathrm{d}│}'],
    ['∂/∂x', '\\frac{\\partial}{\\partial │}'],
  ] },
  { zh: '积分与求和', en: 'Integrals & sums', symbols: [
    ['∫', '\\int_{│}^{}'], ['∬', '\\iint_{│}^{}'], ['∮', '\\oint_{│}'], ['∑', '\\sum_{│}^{}'],
    ['∏', '\\prod_{│}^{}'], ['⋃', '\\bigcup_{│}^{}'], ['⋂', '\\bigcap_{│}^{}'],
  ] },
  { zh: '矩阵与对齐', en: 'Matrices & alignment', symbols: [
    ['(⋱)', '\\begin{pmatrix}│ & b \\\\ c & d\\end{pmatrix}'],
    ['[⋱]', '\\begin{bmatrix}│ & b \\\\ c & d\\end{bmatrix}'],
    ['|⋱|', '\\begin{vmatrix}│ & b \\\\ c & d\\end{vmatrix}'],
    ['{…', '\\begin{cases}│ & x > 0 \\\\ 0 & x \\le 0\\end{cases}'],
    ['⋮ =', '\\begin{aligned}│ &= b \\\\ c &= d\\end{aligned}'],
  ] },
];

export const commands = [...new Set([
  ...palette.flatMap((group) => group.symbols.flatMap(([, tex]) => tex.match(/\\[a-zA-Z]+/g) ?? [])),
  '\\mathbf', '\\mathbb', '\\overline', '\\underbrace', '\\text', '\\color', '\\ce', '\\vec',
])].sort();
