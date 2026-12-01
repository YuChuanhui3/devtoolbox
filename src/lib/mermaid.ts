import DOMPurify from 'dompurify';

const MAX_SOURCE = 50_000;
let sequence = 0;
let engine: Promise<typeof import('mermaid').default> | undefined;

let renderQueue = Promise.resolve();

export interface MermaidAppearance {
  theme: 'default' | 'dark' | 'forest' | 'neutral' | 'base';
  fontSize: number;
  background: string | null;
  palette?: { primaryColor: string; primaryBorderColor: string; primaryTextColor: string; lineColor: string };
}

function renderSvg(source: string, appearance?: MermaidAppearance) {
  const task = renderQueue.then(async () => {
    engine ??= import('mermaid').then(({ default: mermaid }) => mermaid);
    const mermaid = await engine;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      htmlLabels: false,
      suppressErrorRendering: true,
      maxTextSize: MAX_SOURCE,
      maxEdges: 500,
      theme: appearance?.theme ?? 'default',
      ...(appearance && { themeVariables: { fontSize: `${appearance.fontSize}px`, ...appearance.palette } }),
      secure: ['secure', 'securityLevel', 'startOnLoad', 'maxTextSize', 'maxEdges', 'suppressErrorRendering',
        'htmlLabels', 'flowchart', 'themeCSS', 'themeVariables', 'fontFamily', 'altFontFamily',
        ...(appearance ? ['theme'] : [])],
    });
    const id = `devtoolbox-mermaid-${++sequence}`;
    return mermaid.render(id, source);
  });
  // Mermaid config is shared by all diagrams in this document.
  renderQueue = task.then(() => undefined, () => undefined);
  return task;
}

export interface MermaidDiagram {
  svg: string;
  width: number;
  height: number;
}

export async function renderMermaid(source: string, appearance?: MermaidAppearance): Promise<MermaidDiagram> {
  if (source.length > MAX_SOURCE) throw new Error('Mermaid source exceeds 50,000 characters.');
  const { svg } = await renderSvg(source, appearance);
  const clean = DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['script', 'foreignObject', 'image', 'a'],
    FORBID_ATTR: ['href', 'xlink:href'],
    KEEP_CONTENT: true,
  });
  const document = new DOMParser().parseFromString(clean, 'image/svg+xml');
  const root = document.documentElement;
  const viewBox = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (root.localName !== 'svg' || !viewBox || !viewBox[2] || !viewBox[3] || !viewBox.every(Number.isFinite)) {
    throw new Error('Mermaid did not produce a valid SVG.');
  }
  const width = Math.ceil(viewBox[2]);
  const height = Math.ceil(viewBox[3]);
  root.setAttribute('width', String(width));
  root.setAttribute('height', String(height));
  root.removeAttribute('style');
  if (appearance?.background) {
    const background = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    background.setAttribute('x', String(viewBox[0]));
    background.setAttribute('y', String(viewBox[1]));
    background.setAttribute('width', String(viewBox[2]));
    background.setAttribute('height', String(viewBox[3]));
    background.setAttribute('fill', appearance.background);
    root.prepend(background);
  }
  return { svg: new XMLSerializer().serializeToString(root), width, height };
}

export function svgImageUrl(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function mermaidPng({ svg, width, height }: MermaidDiagram, pixelRatio = 2): Promise<Blob> {
  const image = new Image();
  image.src = svgImageUrl(svg);
  await image.decode();
  const scale = Math.min(pixelRatio, 4096 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width * scale));
  canvas.height = Math.max(1, Math.ceil(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => {
    if (blob) resolve(blob);
    else reject(new Error('PNG export failed.'));
  }, 'image/png'));
}

export function findMermaidCodeBlocks(root: ParentNode) {
  return Array.from(root.querySelectorAll('pre > code[class*="language-"]'))
    .filter((block) => Array.from(block.classList).some((name) => name.toLowerCase() === 'language-mermaid'));
}

/** Replace rendered Markdown fences with static image data so exported HTML works offline. */
export async function embedMermaidDiagrams(html: string): Promise<string> {
  if (!/language-mermaid/i.test(html)) return html;
  const template = document.createElement('template');
  template.innerHTML = html;
  for (const block of findMermaidCodeBlocks(template.content)) {
    try {
      const diagram = await renderMermaid(block.textContent ?? '');
      const image = document.createElement('img');
      image.src = svgImageUrl(diagram.svg);
      image.alt = 'Mermaid';
      image.style.maxWidth = '100%';
      image.style.height = 'auto';
      block.parentElement?.replaceWith(image);
    } catch {
      // Keep the source visible when a diagram cannot be rendered.
    }
  }
  return template.innerHTML;
}
