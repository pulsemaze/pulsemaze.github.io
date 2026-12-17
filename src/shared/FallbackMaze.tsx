import { makeMaze } from './maze';

/** Lightweight 2D stand-in when WebGL is unavailable. */
export function FallbackMaze({ stroke, accent, seed = 7 }: { stroke: string; accent: string; seed?: number }) {
  const m = makeMaze(9, 9, seed);
  const d = m.path.map(([x, y], i) => `${i ? 'L' : 'M'}${x + 0.5} ${y + 0.5}`).join(' ');
  return (
    <svg viewBox={`0 0 ${m.w} ${m.h}`} role="img" aria-label="Illustrative maze diagram" style={{ width: '100%', height: '100%' }}>
      {m.walls.flatMap((row, y) => row.map((wall, x) => wall ? <rect key={x + '-' + y} x={x} y={y} width={1} height={1} fill="none" stroke={stroke} strokeWidth={0.06} /> : null))}
      <path d={d} fill="none" stroke={accent} strokeWidth={0.18} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
