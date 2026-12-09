import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import katex from 'katex';
import { MathBlock } from '../MathBlock';

afterEach(() => vi.restoreAllMocks());
describe('print-safe synchronous math', () => {
  it('contains rendered math, accessible MathML and original TeX without effects', () => {
    const latex = 'M=\\frac{wL^2}{8}';
    const html = renderToStaticMarkup(<MathBlock latex={latex} displayMode className="print:block" />);
    expect(html).toContain('katex-display');
    expect(html).toContain('katex-mathml');
    expect(html).toContain('encoding="application/x-tex"');
    expect(html).toContain(latex);
    expect(html).not.toContain('Loading');
  });
  it('preserves raw math as escaped synchronous text if KaTeX unexpectedly throws', () => {
    vi.spyOn(katex, 'renderToString').mockImplementation(() => { throw new Error('renderer failed'); });
    const html = renderToStaticMarkup(<MathBlock latex={'x < y <img src=x onerror=alert(1)>'} />);
    expect(html).toContain('x &lt; y &lt;img');
    expect(html).not.toContain('<img');
  });
});
