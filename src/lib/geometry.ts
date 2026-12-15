import type {
  Axis,
  Dir,
  LengthSpec,
  LogSpec,
  Material,
  Parameter,
  PositionMode,
  Project,
  ResolvedLog,
  Validation,
  Vec3,
} from "../types";
import { identifiersOf, isPlainNumber, type ExprResult } from "./expr";
import { evalExpr, resolveParameters, trimMm, type ParamSet } from "./params";

/** Touching faces are fine. Overlap deeper than this (mm) counts as a collision. */
export const EPS = 0.5;
export const DRAFT_ID = "__draft__";
export const DIRS: Dir[] = ["+x", "-x", "+y", "-y", "+z", "-z"];

const IDX: Record<Axis, number> = { x: 0, y: 1, z: 2 };

export const axisOf = (dir: Dir): Axis => dir[1] as Axis;

export function dirVector(dir: Dir): Vec3 {
  const s = dir[0] === "+" ? 1 : -1;
  const a = axisOf(dir);
  return [a === "x" ? s : 0, a === "y" ? s : 0, a === "z" ? s : 0];
}

/** Box size of a log running along `axis`. Y is up. */
export function sectionSize(axis: Axis, lengthMm: number, m: Material): Vec3 {
  const { widthMm: w, heightMm: h } = m;
  if (axis === "x") return [lengthMm, h, w];
  if (axis === "y") return [w, lengthMm, h];
  return [w, h, lengthMm];
}

/** Length in mm, or an error message if the formula does not work. */
export function lengthResult(
  spec: LengthSpec,
  params: Parameter[],
): ExprResult {
  return evalExpr(spec.expr, resolveParameters(params));
}

/** Length in mm. 0 if the formula does not work. */
export function lengthOf(spec: LengthSpec, params: Parameter[]): number {
  const r = lengthResult(spec, params);
  return r.ok ? r.value : 0;
}

export function lengthLabel(spec: LengthSpec, params: Parameter[]): string {
  const r = lengthResult(spec, params);
  const mm = r.ok ? `${trimMm(r.value)} mm` : "invalid";
  const expr = spec.expr.trim();
  return isPlainNumber(expr) ? mm : `${expr} = ${mm}`;
}

/** True if a formula uses the named parameter. */
export const usesName = (expr: string, name: string) =>
  identifiersOf(expr).some((i) => i.toLowerCase() === name.toLowerCase());

export const oppositeDir = (dir: Dir): Dir =>
  (dir[0] === "+" ? `-${dir[1]}` : `+${dir[1]}`) as Dir;

/** Names a face of a parent. Pass the parent's direction to name its two end faces. */
export function faceName(face: Dir, parentDir?: Dir): string {
  if (parentDir && face === parentDir)
    return `far end face (${face.toUpperCase()})`;
  if (parentDir && face === oppositeDir(parentDir))
    return `start end face (${face.toUpperCase()})`;
  if (face === "+y") return "top face";
  if (face === "-y") return "underside";
  return `${face.toUpperCase()} face`;
}

/** Short label for the face picker. */
export function faceOptionLabel(face: Dir, parentDir: Dir): string {
  const tag =
    face === parentDir
      ? "far end face"
      : face === oppositeDir(parentDir)
        ? "start end face"
        : face === "+y"
          ? "top"
          : face === "-y"
            ? "underside"
            : "side";
  return `${face.toUpperCase()}: ${tag}`;
}

/** Names an edge or side by the direction it faces. */
export const edgeName = (dir: Dir): string =>
  dir === "+y" ? "top" : dir === "-y" ? "bottom" : dir.toUpperCase();

/**
 * What `position` means for a log, given the parent's axis, the face it is attached to and the way it grows.
 * - It grows out of the face: end to end if the face is an end face, otherwise a T joint (footprint).
 * - It lies against the face: if the parent's axis runs across the face, position places the footprint along the
 *   parent. If not, it sets where on the face the log starts.
 */
export function positionMode(
  parentAxis: Axis,
  face: Dir,
  dir: Dir,
): PositionMode {
  const n = axisOf(face);
  const c = axisOf(dir);
  if (c === n) return n === parentAxis ? "none" : "footprint";
  const w = (["x", "y", "z"] as Axis[]).find((a) => a !== n && a !== c)!;
  return w === parentAxis ? "footprint" : "start";
}

/** The log itself plus every log that hangs off it. Parents always come before children. */
export function withDescendants(logs: LogSpec[], id: string): Set<string> {
  const out = new Set([id]);
  for (const l of logs)
    if (l.attach && out.has(l.attach.parentId)) out.add(l.id);
  return out;
}

const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];

function resolveOne(
  log: LogSpec,
  index: number,
  project: Project,
  byId: Map<string, ResolvedLog>,
  ps: ParamSet,
): ResolvedLog | string {
  const { material: m } = project;
  const len = evalExpr(log.length.expr, ps);
  if (!len.ok) return `Length: ${len.error}`;
  const lengthMm = len.value;
  if (!(lengthMm > 0)) return "Length must be above 0 mm.";

  const axis = axisOf(log.dir);
  const ci = IDX[axis];
  const d = dirVector(log.dir);
  const size = sectionSize(axis, lengthMm, m);
  let start: Vec3;
  let face: Dir | null = null;
  let mode: PositionMode | null = null;
  let offset: number | null = null;
  let startOffset: number | null = null;

  if (!log.attach) {
    // Base log sits on the ground. Upright logs stand with their start end on it.
    start = [0, axis === "y" ? 0 : size[1] / 2, 0];
  } else {
    const parent = byId.get(log.attach.parentId);
    if (!parent) return "The log it attaches to is missing or invalid.";
    const t = Math.min(1, Math.max(0, log.attach.position));
    face = log.attach.face ?? log.dir;
    const n = IDX[axisOf(face)];
    const sign = face[0] === "+" ? 1 : -1;
    const pa = IDX[parent.axis];
    mode = positionMode(parent.axis, face, log.dir);

    if (axis === axisOf(face) && log.dir !== face) {
      return "A log cannot grow into the face it is attached to. Pick the opposite direction or another face.";
    }

    // The start end sits in the middle of the log's cross section, so on the two cross axes
    // the start point is also the centre of the log.
    const c: Vec3 = [parent.centre[0], parent.centre[1], parent.centre[2]];
    /** Place the log's footprint along the parent's length, measured from the parent's start end. */
    const alongParent = (thick: number) => {
      const s =
        parent.lengthMm >= thick
          ? thick / 2 + t * (parent.lengthMm - thick)
          : parent.lengthMm / 2;
      offset = Math.max(0, s - thick / 2);
      c[pa] = parent.start[pa] + dirVector(parent.dir)[pa] * s;
    };

    if (axis === axisOf(face)) {
      // Grows out of the face.
      c[n] = sign > 0 ? parent.max[n] : parent.min[n];
      if (mode === "footprint") alongParent(sectionSize(axis, 0, m)[pa]);
    } else {
      // Lies against the face, touching it with its side.
      const w = 3 - n - ci;
      c[n] =
        sign > 0 ? parent.max[n] + size[n] / 2 : parent.min[n] - size[n] / 2;
      if (w === pa) alongParent(size[w]);
      // The log runs along axis ci. It starts at the edge of the face it points away from.
      const lo = parent.min[ci];
      const hi = parent.max[ci];
      const away = d[ci] > 0 ? lo : hi;
      const tt = mode === "start" ? t : 0;
      c[ci] = away + d[ci] * tt * (hi - lo);
      if (mode === "start") startOffset = tt * (hi - lo);
    }
    start = c;
  }

  const end = add(start, d, lengthMm);
  const centre = add(start, d, lengthMm / 2);
  const min = centre.map((c, i) => c - size[i] / 2) as Vec3;
  const max = centre.map((c, i) => c + size[i] / 2) as Vec3;
  return {
    id: log.id,
    index,
    dir: log.dir,
    axis,
    lengthMm,
    start,
    end,
    centre,
    size,
    min,
    max,
    face,
    positionMode: mode,
    offsetFromParentStartMm: offset,
    startOffsetMm: startOffset,
  };
}

const overlaps = (a: ResolvedLog, b: ResolvedLog) =>
  [0, 1, 2].every(
    (i) => Math.min(a.max[i], b.max[i]) - Math.max(a.min[i], b.min[i]) > EPS,
  );

/** Resolve every log to real coordinates and check for ground and log-to-log collisions. */
export function resolveLogs(project: Project): Validation {
  const resolved: ResolvedLog[] = [];
  const byId = new Map<string, ResolvedLog>();
  const errors: Record<string, string> = {};
  const ps = resolveParameters(project.parameters);

  project.logs.forEach((log, index) => {
    const r = resolveOne(log, index, project, byId, ps);
    if (typeof r === "string") {
      errors[log.id] = r;
      return;
    }
    if (r.min[1] < -EPS)
      errors[log.id] = "Part of this log would be below the ground.";
    for (const other of resolved) {
      if (!errors[log.id] && overlaps(r, other))
        errors[log.id] = `Overlaps Log ${other.index + 1}.`;
    }
    resolved.push(r);
    byId.set(log.id, r);
  });

  const firstBad = project.logs.findIndex((l) => errors[l.id]);
  const message =
    firstBad === -1
      ? null
      : `Log ${firstBad + 1}: ${errors[project.logs[firstBad].id]}`;
  return { resolved, errors, ok: firstBad === -1, message };
}
