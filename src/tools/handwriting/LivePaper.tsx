import { useEffect, useRef } from 'react';
import { inkColor, pageSizes, paintSheetBacking, type Manuscript } from './render';

export function LivePaper({ manuscript, index, label }: {
  manuscript: Manuscript;
  index: number;
  label: string;
}) {
  const backing = useRef<HTMLCanvasElement>(null);
  const { settings, font } = manuscript;
  const { width, height } = pageSizes[settings.size];

  useEffect(() => {
    if (backing.current) paintSheetBacking(backing.current, manuscript, index, 1.5);
  }, [manuscript, index]);

  return <div role="img" aria-label={label}
    className="relative isolate w-full max-w-130 overflow-hidden bg-white shadow-[0_3px_14px_#172b4426]"
    style={{ aspectRatio: `${width} / ${height}` }}>
    <canvas ref={backing} aria-hidden="true" className="absolute inset-0 h-full w-full" />
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="absolute inset-0 h-full w-full"
      fill={inkColor(settings)} style={{ fontFamily: font, fontSize: settings.fontSize, letterSpacing: settings.letterSpacing, wordSpacing: settings.wordSpacing, whiteSpace: 'pre' }}>
      {manuscript.sheets[index].runs.map(({ x, y, text }, run) => <text key={run} x={x} y={y}>{text}</text>)}
    </svg>
  </div>;
}
