import { describe, expect, it } from 'vitest';
import { documentTex, formulaOmml, mathmlWithPrefix } from './export';
import { renderFormula } from './render';
import { examples, normalizeLatex, sharedFormulaUrl } from './source';

describe('LaTeX formula editor', () => {
  it('renders the examples into standalone vector images and MathML', () => {
    for (const { source } of examples) {
      const result = renderFormula(source);
      expect(result.width).toBeGreaterThan(0);
      expect(result.height).toBeGreaterThan(0);
      expect(result.svg).toMatch(/^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
      expect(result.mathml).toContain('http://www.w3.org/1998/Math/MathML');
    }
  });

  it('keeps macros and errors isolated to the current formula', () => {
    const source = String.raw`\newcommand{\localmacro}{x^2}\localmacro`;
    expect(renderFormula(source).mathml).toContain('<msup>');
    expect(() => renderFormula(String.raw`\localmacro`)).toThrow(/Undefined control sequence/);
  });

  it('honors noerrors and chemistry extension settings', () => {
    expect(renderFormula(String.raw`\unknown`, { packages: ['noerrors'] }).mathml).toContain('<merror');
    expect(() => renderFormula(String.raw`\ce{H2O}`, { packages: [] })).toThrow(/Undefined control sequence/);
  });

  it('keeps fractions editable when converting to an Office equation', () => {
    const formula = renderFormula(String.raw`\frac{a}{b}`);
    expect(formulaOmml(formula)).toContain('<m:f>');
    const namespaced = mathmlWithPrefix(formula.mathml, 'mml');
    expect(namespaced).toContain('xmlns:mml="http://www.w3.org/1998/Math/MathML"');
    expect(namespaced).toContain('<mml:mfrac>');
  });

  it('preserves math and escapes text from document recognition', () => {
    const result = documentTex(String.raw`# A & B ($3)

Use $x^2$ and
$$\frac{y}{2}$$
`);
    expect(result).toContain(String.raw`A \& B (\$3)`);
    expect(result).toContain(String.raw`\(x^2\)`);
    expect(result).toContain(String.raw`\frac{y}{2}`);
  });

  it('stores shared equations in fragments for both build entry points', () => {
    const latex = String.raw`\text{中文} \& x + \frac{1}{2}`;
    const online = new URL(sharedFormulaUrl('https://example.com/devtoolbox/tools/latex-editor/?sub=pdf', latex));
    expect(online.search).toBe('');
    expect(new URLSearchParams(online.hash.slice(1)).get('formula')).toBe(latex);
    const offline = new URL(sharedFormulaUrl('file:///tmp/DevToolbox.html#/tools/latex-editor', latex));
    expect(offline.hash).toMatch(/^#\/tools\/latex-editor\?/);
    expect(new URLSearchParams(offline.hash.split('?')[1]).get('formula')).toBe(latex);
    expect(normalizeLatex(`$$ ${latex} $$`)).toBe(latex);
  });
});
