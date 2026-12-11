import type { ResolvedLog, Vec3 } from '../types';

const C = Math.cos(Math.PI / 6);
const S = Math.sin(Math.PI / 6);

export type Pt = [number, number];
export type FaceKind = 'top' | 'right' | 'left';
export interface Face {
  kind: FaceKind;
  pts: Pt[];
}

/** Isometric projection. +X runs right and down, +Z runs left and down, +Y is up. */
export const project = ([x, y, z]: Vec3): Pt => [(x - z) * C, (x + z) * S - y];

export function facesOf(r: ResolvedLog): Face[] {
  const [x0, y0, z0] = r.min;
  const [x1, y1, z1] = r.max;
  const poly = (...p: Vec3[]) => p.map(project);
  return [
    { kind: 'top', pts: poly([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]) },
    { kind: 'right', pts: poly([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]) },
    { kind: 'left', pts: poly([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]) },
  ];
}

/** Far logs first, so nearer logs paint over them. */
export const depthOrder = (logs: ResolvedLog[]) => {
  const key = (r: ResolvedLog) => r.centre[0] + r.centre[1] + r.centre[2];
  return [...logs].sort((a, b) => key(a) - key(b));
};

/** Ground rectangle under the whole structure, as four 3D corners. */
export function footprint(logs: ResolvedLog[], pad = 150): Vec3[] {
  const xs = logs.flatMap((l) => [l.min[0], l.max[0]]);
  const zs = logs.flatMap((l) => [l.min[2], l.max[2]]);
  const [x0, x1] = [Math.min(...xs) - pad, Math.max(...xs) + pad];
  const [z0, z1] = [Math.min(...zs) - pad, Math.max(...zs) + pad];
  return [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]];
}

export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One view box for the finished structure, so every assembly step is framed the same way. */
export function viewBoxOf(logs: ResolvedLog[]): ViewBox {
  const pts = [...footprint(logs), ...logs.flatMap((l) => facesOf(l).flatMap((f) => f.pts))];
  const proj = pts.map((p) => (p.length === 3 ? project(p as Vec3) : (p as Pt)));
  const xs = proj.map((p) => p[0]);
  const ys = proj.map((p) => p[1]);
  const pad = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.1;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) - x + pad, h: Math.max(...ys) - y + pad };
}
