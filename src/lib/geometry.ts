import type {
  Axis, Dir, LengthSpec, LogSpec, Material, Parameter, Project, ResolvedLog, Validation, Vec3,
} from '../types';

/** Touching faces are fine. Overlap deeper than this (mm) counts as a collision. */
export const EPS = 0.5;
export const DRAFT_ID = '__draft__';
export const DIRS: Dir[] = ['+x', '-x', '+y', '-y', '+z', '-z'];

const IDX: Record<Axis, number> = { x: 0, y: 1, z: 2 };

export const axisOf = (dir: Dir): Axis => dir[1] as Axis;

export function dirVector(dir: Dir): Vec3 {
  const s = dir[0] === '+' ? 1 : -1;
  const a = axisOf(dir);
  return [a === 'x' ? s : 0, a === 'y' ? s : 0, a === 'z' ? s : 0];
}

/** Box size of a log running along `axis`. Y is up. */
export function sectionSize(axis: Axis, lengthMm: number, m: Material): Vec3 {
  const { widthMm: w, heightMm: h } = m;
  if (axis === 'x') return [lengthMm, h, w];
  if (axis === 'y') return [w, lengthMm, h];
  return [w, h, lengthMm];
}

export function lengthOf(spec: LengthSpec, params: Parameter[]): number {
  if (spec.kind === 'fixed') return spec.mm;
  return params.find((p) => p.id === spec.parameterId)?.valueMm ?? 0;
}

export function lengthLabel(spec: LengthSpec, params: Parameter[]): string {
  const mm = lengthOf(spec, params);
  if (spec.kind === 'fixed') return `${mm} mm`;
  const name = params.find((p) => p.id === spec.parameterId)?.name ?? 'missing';
  return `${name} = ${mm} mm`;
}

export function faceName(dir: Dir): string {
  if (dir === '+y') return 'top face';
  if (dir === '-y') return 'underside';
  return `${dir.toUpperCase()} face`;
}

/** The log itself plus every log that hangs off it. Parents always come before children. */
export function withDescendants(logs: LogSpec[], id: string): Set<string> {
  const out = new Set([id]);
  for (const l of logs) if (l.attach && out.has(l.attach.parentId)) out.add(l.id);
  return out;
}

const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

function resolveOne(
  log: LogSpec, index: number, project: Project, byId: Map<string, ResolvedLog>,
): ResolvedLog | string {
  const { material: m, parameters } = project;
  const lengthMm = lengthOf(log.length, parameters);
  if (!(lengthMm > 0)) return 'Length must be above 0 mm.';

  const axis = axisOf(log.dir);
  const d = dirVector(log.dir);
  const size = sectionSize(axis, lengthMm, m);
  let start: Vec3;
  let offset: number | null = null;

  if (!log.attach) {
    // Base log sits on the ground. Upright logs stand with their start end on it.
    start = [0, axis === 'y' ? 0 : size[1] / 2, 0];
  } else {
    const parent = byId.get(log.attach.parentId);
    if (!parent) return 'The log it attaches to is missing or invalid.';
    const t = log.attach.position;

    if (axis === parent.axis) {
      // In line with the parent: only an end-to-end butt joint is possible.
      if (log.dir === parent.dir && t >= 0.999) start = parent.end;
      else if (log.dir !== parent.dir && t <= 0.001) start = parent.start;
      else {
        return 'A log in line with its parent can only join end to end: at the End going the same way, or at the Start going the opposite way.';
      }
    } else {
      // T joint: the log starts on the parent's surface, never inside it.
      const pi = IDX[parent.axis];
      const ci = IDX[axis];
      const thick = sectionSize(axis, 0, m)[pi]; // this log's width along the parent
      const s = parent.lengthMm >= thick ? thick / 2 + t * (parent.lengthMm - thick) : parent.lengthMm / 2;
      offset = Math.max(0, s - thick / 2);
      const onParent = add(parent.start, dirVector(parent.dir), s);
      start = add(onParent, d, parent.size[ci] / 2);
    }
  }

  const end = add(start, d, lengthMm);
  const centre = add(start, d, lengthMm / 2);
  const min = centre.map((c, i) => c - size[i] / 2) as Vec3;
  const max = centre.map((c, i) => c + size[i] / 2) as Vec3;
  return { id: log.id, index, dir: log.dir, axis, lengthMm, start, end, centre, size, min, max, offsetFromParentStartMm: offset };
}

const overlaps = (a: ResolvedLog, b: ResolvedLog) =>
  [0, 1, 2].every((i) => Math.min(a.max[i], b.max[i]) - Math.max(a.min[i], b.min[i]) > EPS);

/** Resolve every log to real coordinates and check for ground and log-to-log collisions. */
export function resolveLogs(project: Project): Validation {
  const resolved: ResolvedLog[] = [];
  const byId = new Map<string, ResolvedLog>();
  const errors: Record<string, string> = {};

  project.logs.forEach((log, index) => {
    const r = resolveOne(log, index, project, byId);
    if (typeof r === 'string') {
      errors[log.id] = r;
      return;
    }
    if (r.min[1] < -EPS) errors[log.id] = 'Part of this log would be below the ground.';
    for (const other of resolved) {
      if (!errors[log.id] && overlaps(r, other)) errors[log.id] = `Overlaps Log ${other.index + 1}.`;
    }
    resolved.push(r);
    byId.set(log.id, r);
  });

  const firstBad = project.logs.findIndex((l) => errors[l.id]);
  const message = firstBad === -1 ? null : `Log ${firstBad + 1}: ${errors[project.logs[firstBad].id]}`;
  return { resolved, errors, ok: firstBad === -1, message };
}
