import { useMemo } from 'react';
import { depthOrder, facesOf, footprint, project, viewBoxOf, type FaceKind } from '../../lib/isometric';
import { fmtMm } from '../../lib/format';
import type { ResolvedLog } from '../../types';

const WOOD: Record<FaceKind, string> = { top: '#ecd0a2', right: '#d2a76e', left: '#b98d57' };
const HOT: Record<FaceKind, string> = { top: '#ff9a70', right: '#ff5a1f', left: '#d94310' };
const pts = (p: [number, number][]) => p.map((q) => q.join(',')).join(' ');

/** Isometric drawing of the structure up to and including log `upTo`. The log being added is orange. */
export default function IsoSvg({ all, upTo }: { all: ResolvedLog[]; upTo: number }) {
  const vb = useMemo(() => viewBoxOf(all), [all]);
  const ground = useMemo(() => footprint(all).map(project), [all]);
  const u = Math.max(vb.w, vb.h) / 100;
  const cur = all[upTo];
  const [lx, ly] = project(cur.centre);
  const ax = vb.x + u * 9;
  const ay = vb.y + vb.h - u * 8;
  const axes: [string, [number, number]][] = [['X', project([1, 0, 0])], ['Y', project([0, 1, 0])], ['Z', project([0, 0, 1])]];

  return (
    <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className="h-full w-full" role="img" aria-label={`Structure after step ${upTo + 1}`}>
      <polygon points={pts(ground)} fill="#f1f1f1" stroke="#c5ccd2" strokeWidth={u * 0.3} />
      {depthOrder(all.slice(0, upTo + 1)).map((r) => (
        <g key={r.id} stroke="#1c2833" strokeWidth={u * 0.3} strokeLinejoin="round">
          {facesOf(r).map((f) => <polygon key={f.kind} points={pts(f.pts)} fill={(r.id === cur.id ? HOT : WOOD)[f.kind]} />)}
        </g>
      ))}
      {/* Halo layer first, then the text on top. Works in every SVG renderer. */}
      {[true, false].map((halo) => (
        <text
          key={String(halo)} x={lx} y={ly - u * 5} textAnchor="middle" fontSize={u * 4.4} fontWeight={600}
          fill={halo ? '#f7f8f8' : '#1c2833'} stroke={halo ? '#f7f8f8' : 'none'} strokeWidth={u * 1.4} strokeLinejoin="round"
        >
          {fmtMm(cur.lengthMm)}
        </text>
      ))}
      <g stroke="#1c2833" strokeWidth={u * 0.35} fontSize={u * 3.2} fill="#1c2833">
        {axes.map(([name, [dx, dy]]) => (
          <g key={name}>
            <line x1={ax} y1={ay} x2={ax + dx * u * 7} y2={ay + dy * u * 7} />
            <text x={ax + dx * u * 9.5} y={ay + dy * u * 9.5 + u} textAnchor="middle" stroke="none">{name}</text>
          </g>
        ))}
      </g>
    </svg>
  );
}
