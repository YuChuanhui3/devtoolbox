import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { LiteElement } from 'mathjax-full/js/adaptors/lite/Element.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { SerializedMmlVisitor } from 'mathjax-full/js/core/MmlTree/SerializedMmlVisitor.js';
import { STATE } from 'mathjax-full/js/core/MathItem.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import { normalizeLatex, type Numbering } from './source';

export const optionalPackages = ['physics', 'mhchem', 'cancel', 'ams', 'amscd', 'unicode', 'bbox', 'noerrors', 'newcommand'] as const;
export type LatexPackage = typeof optionalPackages[number];
export const defaultPackages: LatexPackage[] = ['ams', 'cancel', 'newcommand', 'mhchem'];

const excludedPackages = new Set<string>([...optionalPackages, 'html', 'action', 'noundefined', 'tagformat']);
const basePackages = AllPackages.filter((name) => !excludedPackages.has(name));
const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const visitor = new SerializedMmlVisitor();

export interface Formula {
  latex: string;
  svg: string;
  width: number;
  height: number;
  mathml: string;
}

export function renderFormula(source: string, options: {
  numbering?: Numbering;
  packages?: LatexPackage[];
  display?: boolean;
} = {}): Formula {
  const latex = normalizeLatex(source);
  const display = options.display ?? true;
  const packages = options.packages ?? defaultPackages;
  const input = new TeX({
    packages: [...basePackages, ...packages],
    tags: options.numbering ?? 'none',
    maxBuffer: 18000,
    ...(!packages.includes('noerrors') && {
      formatError: (_jax: unknown, error: Error) => { throw error; },
    }),
  });
  const document = mathjax.document('', {
    InputJax: input,
    OutputJax: new SVG({ fontCache: 'none' }),
    compileError: (_document: unknown, _item: unknown, error: Error) => { throw error; },
  });
  const item = new document.options.MathItem(latex, input, display);
  item.setMetrics(16, 8, 640, 1000000, 1);
  item.convert(document, STATE.TYPESET);
  const node = adaptor.firstChild(item.typesetRoot);
  if (!(node instanceof LiteElement)) throw new Error('MathJax did not produce an SVG');
  const [, , w, h] = adaptor.getAttribute(node, 'viewBox').split(/\s+/).map(Number);
  const width = Math.max(1, Math.ceil(w * 0.024));
  const height = Math.max(1, Math.ceil(h * 0.024));
  adaptor.setAttribute(node, 'width', String(width));
  adaptor.setAttribute(node, 'height', String(height));
  adaptor.setAttribute(node, 'color', '#16181d');
  return { latex, width, height, svg: adaptor.outerHTML(node), mathml: visitor.visitTree(item.root) };
}
