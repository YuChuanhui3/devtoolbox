import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { findMermaidCodeBlocks, renderMermaid, svgImageUrl, type MermaidAppearance, type MermaidDiagram } from '@/lib/mermaid';

type Result = { source: string; appearance?: MermaidAppearance; diagram: MermaidDiagram; error?: never } | { source: string; appearance?: MermaidAppearance; diagram?: never; error: string };

export function useMermaidPreview(source: string, appearance?: MermaidAppearance) {
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    if (!source.trim()) return;
    let active = true;
    void renderMermaid(source, appearance).then(
      (diagram) => { if (active) setResult({ source, appearance, diagram }); },
      (error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : String(error);
        setResult({ source, appearance, error: message.slice(0, 1200) });
      },
    );
    return () => { active = false; };
  }, [source, appearance]);
  return { result: result?.source === source && result.appearance === appearance ? result : undefined, empty: !source.trim() };
}

export function MermaidFigure({ state, zoom = 100, paper = true }: { state: ReturnType<typeof useMermaidPreview>; zoom?: number; paper?: boolean }) {
  const { t } = useI18n();
  const { result, empty } = state;
  if (empty) return <p className="text-sm text-ink-3">{t({ zh: '输入 Mermaid 源码后在此预览。', en: 'Enter Mermaid source to preview a diagram.' })}</p>;
  if (!result) return <p role="status" className="text-sm text-ink-3">{t({ zh: '正在渲染图表…', en: 'Rendering diagram…' })}</p>;
  if (result.error !== undefined) {
    return <div role="alert" className="w-full min-w-0 rounded-md border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
      <p className="font-medium">{t({ zh: 'Mermaid 渲染失败', en: 'Mermaid could not render the diagram' })}</p>
      <pre className="mt-2 whitespace-pre-wrap wrap-anywhere font-mono text-xs">{result.error}</pre>
    </div>;
  }
  return <img src={svgImageUrl(result.diagram.svg)} alt={t({ zh: 'Mermaid 图表', en: 'Mermaid diagram' })}
    className={`h-auto shrink-0 rounded ${paper ? 'bg-white p-2' : ''}`} style={{ width: `${result.diagram.width * zoom / 100}px`, maxWidth: zoom <= 100 ? `${zoom}%` : 'none' }} />;
}

export function MermaidBlock({ source }: { source: string }) {
  const state = useMermaidPreview(source);
  return <div className="my-3 min-w-0 overflow-auto rounded-lg border border-line bg-white p-3">
    <MermaidFigure state={state} />
  </div>;
}

export function MarkdownHtmlSegment({ html }: { html: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [blocks, setBlocks] = useState<{ html: string; items: { target: HTMLElement; source: string }[] }>();
  useEffect(() => {
    if (!container.current) return;
    if (!/language-mermaid/i.test(html)) return;
    container.current.innerHTML = html;
    const items = findMermaidCodeBlocks(container.current).map((block) => {
      const target = document.createElement('div');
      block.parentElement?.replaceWith(target);
      return { target, source: block.textContent ?? '' };
    });
    setBlocks({ html, items });
  }, [html]);
  if (!/language-mermaid/i.test(html)) return <div className="md-segment" dangerouslySetInnerHTML={{ __html: html }} />;
  return <>
    <div ref={container} className="md-segment" />
    {blocks?.html === html && blocks.items.map(({ target, source }, index) => createPortal(<MermaidBlock source={source} />, target, String(index)))}
  </>;
}
