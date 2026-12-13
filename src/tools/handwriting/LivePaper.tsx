import { useEffect, useRef } from 'react';
import { inkColor, sheetSize, paintSheet, paintSheetBacking, type Manuscript } from './render';

export function LivePaper({ manuscript, index, label }: {
  manuscript: Manuscript;
  index: number;
  label: string;
}) {
  const backing = useRef<HTMLCanvasElement>(null);
  const { settings, font } = manuscript;
  const { width, height } = sheetSize(settings);

  const rasterInk = settings.variation && Boolean(settings.stroke || settings.correction);
  useEffect(() => {
    if (backing.current) (rasterInk ? paintSheet : paintSheetBacking)(backing.current, manuscript, index, 1.5);
  }, [manuscript, index, rasterInk]);

  return <div role="img" aria-label={label}
    className="relative isolate w-full max-w-130 overflow-hidden bg-white shadow-[0_3px_14px_#172b4426]"
    style={{ aspectRatio: `${width} / ${height}` }}>
    <canvas ref={backing} aria-hidden="true" className="absolute inset-0 h-full w-full" />
    {!rasterInk && <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="absolute inset-0 h-full w-full"
      fill={inkColor(settings)} style={{ fontFamily: font, fontWeight: settings.bold ? 700 : 400, fontSize: settings.fontSize, letterSpacing: settings.letterSpacing, wordSpacing: settings.wordSpacing, whiteSpace: 'pre' }}>
      {manuscript.sheets[index].runs.map(({ x, y, text, matrix, opacity }, run) =>
        <g key={run} opacity={opacity} transform={matrix && `matrix(${matrix.join(' ')})`}>
          <text x={x} y={y}>{text}</text>
        </g>)}
    </svg>}
  </div>;
}
