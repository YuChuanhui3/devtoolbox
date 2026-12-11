import { mml2omml } from 'mathml2omml';
import { createZip, xml } from '@/native-workspaces/whiteboard/zip.js';
import { renderFormula, type Formula } from './render';

const wordNamespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const mathNamespace = 'http://schemas.openxmlformats.org/officeDocument/2006/math';

export function formulaOmml(formula: Formula): string {
  return mml2omml(formula.mathml);
}

export function mathmlWithPrefix(mathml: string, prefix: string): string {
  return mathml.replace('xmlns=', `xmlns:${prefix}=`).replace(/<(\/?)([a-z][\w-]*)\b/g, `<$1${prefix}:$2`);
}

export function svgUrl(svg: string): string {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export async function rasterFormula(formula: Formula, format: 'png' | 'jpg', scale: number): Promise<Blob> {
  const image = new Image();
  image.src = svgUrl(formula.svg);
  await image.decode();

  const padding = 12;
  const width = formula.width + padding * 2;
  const height = formula.height + padding * 2;
  const ratio = Math.min(scale, 8192 / Math.max(width, height), Math.sqrt(16777216 / (width * height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width * ratio));
  canvas.height = Math.max(1, Math.floor(height * ratio));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable');
  ctx.scale(canvas.width / width, canvas.height / height);
  if (format === 'jpg') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(image, padding, padding, formula.width, formula.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Image encoding failed')),
      format === 'jpg' ? 'image/jpeg' : 'image/png', 0.95);
  });
}

function paragraph(content: string): string {
  return `<w:p>${content}</w:p>`;
}

function textRun(text: string): string {
  return text ? `<w:r><w:t xml:space="preserve">${xml(text)}</w:t></w:r>` : '';
}

function wordDocument(body: string): Blob {
  const data = createZip([
    {
      name: '[Content_Types].xml',
      data: '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    },
    {
      name: '_rels/.rels',
      data: '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    },
    {
      name: 'word/document.xml',
      data: `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="${wordNamespace}" xmlns:m="${mathNamespace}"><w:body>${body}</w:body></w:document>`,
    },
  ]);
  return new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

export function formulaWord(formula: Formula): Blob {
  return wordDocument(paragraph(formulaOmml(formula)));
}

// Mistral returns Markdown with dollar-delimited math. Preserve escaped dollars in prose.
function documentParts(markdown: string) {
  const parts: { text: string; kind: 'text' | 'display' | 'inline' }[] = [];
  const pattern = /\\\$|\$\$([\s\S]+?)\$\$|\$((?:\\[^\n]|[^$\\\n])+?)\$/g;
  let previous = 0;
  for (const match of markdown.matchAll(pattern)) {
    if (match[0] === '\\$') continue;
    parts.push({ text: markdown.slice(previous, match.index), kind: 'text' });
    parts.push({ text: match[1] ?? match[2], kind: match[1] ? 'display' : 'inline' });
    previous = match.index + match[0].length;
  }
  parts.push({ text: markdown.slice(previous), kind: 'text' });
  return parts;
}

function stripMarkdown(text: string): string {
  return text.replace(/^ {0,3}#{1,6}\s+/gm, '').replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\\\$/g, '$');
}

export function documentWord(markdown: string): Blob {
  const paragraphs: string[] = [];
  let current = '';
  for (const part of documentParts(markdown)) {
    if (part.kind === 'text') {
      const [first, ...rest] = stripMarkdown(part.text).split('\n');
      current += textRun(first);
      for (const line of rest) {
        paragraphs.push(paragraph(current));
        current = textRun(line);
      }
      continue;
    }
    let math: string;
    try {
      math = formulaOmml(renderFormula(part.text, { display: part.kind === 'display' }));
    } catch {
      math = textRun(part.text);
    }
    if (part.kind === 'display') {
      if (current) paragraphs.push(paragraph(current));
      paragraphs.push(paragraph(math));
      current = '';
    } else {
      current += math;
    }
  }
  if (current) paragraphs.push(paragraph(current));
  return wordDocument(paragraphs.join(''));
}

const latexEscapes: Record<string, string> = {
  '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', '%': '\\%', '$': '\\$', '#': '\\#',
  '&': '\\&', '_': '\\_', '^': '\\textasciicircum{}', '~': '\\textasciitilde{}',
};

export function documentTex(markdown: string): string {
  const content = documentParts(markdown).map(({ text, kind }) => {
    if (kind === 'display') return `\\[\n${text.trim()}\n\\]`;
    if (kind === 'inline') return `\\(${text}\\)`;
    return stripMarkdown(text).replace(/[\\{}%$#&_^~]/g, (char) => latexEscapes[char]);
  }).join('');
  return [
    '% Compile with XeLaTeX.',
    '\\documentclass{article}',
    '\\usepackage{fontspec,amsmath,amssymb}',
    '\\begin{document}',
    content,
    '\\end{document}',
    '',
  ].join('\n');
}
