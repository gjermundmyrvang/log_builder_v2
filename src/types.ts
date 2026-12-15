export type Axis = 'x' | 'y' | 'z';
export type Dir = '+x' | '-x' | '+y' | '-y' | '+z' | '-z';
export type Vec3 = [number, number, number];

export interface Parameter {
  id: string;
  name: string;
  /** A number or a formula over other parameters, for example `1200` or `length - 2 * 45`. */
  expr: string;
}

export interface LengthSpec {
  /** A number or a formula over parameters, for example `600` or `inner_width / 2`. */
  expr: string;
}

/**
 * How `attach.position` is used for a log:
 * - none: not used. The log joins an end face of its parent end to end.
 * - footprint: places the log along the parent's length (0 = flush with the start, 1 = flush with the end).
 * - start: places the start end of a log that lies against a face, across that face.
 */
export type PositionMode = 'none' | 'footprint' | 'start';

export interface LogSpec {
  id: string;
  length: LengthSpec;
  /** Direction the log grows in, starting from its start end. */
  dir: Dir;
  /**
   * null for the base log. position: 0 = flush with parent start, 1 = flush with parent end.
   * face: which face of the parent to attach to. Leave it out to use the face the log grows out of.
   */
  attach: { parentId: string; position: number; face?: Dir } | null;
}

export interface Material {
  widthMm: number;
  heightMm: number;
  pricePerMetre: number;
}

export interface Project {
  material: Material;
  parameters: Parameter[];
  logs: LogSpec[];
}

export interface ResolvedLog {
  id: string;
  /** Zero-based position in the project. Shown to people as index + 1. */
  index: number;
  dir: Dir;
  axis: Axis;
  lengthMm: number;
  start: Vec3;
  end: Vec3;
  centre: Vec3;
  size: Vec3;
  min: Vec3;
  max: Vec3;
  /** The parent face this log is attached to. null for the base log. */
  face: Dir | null;
  positionMode: PositionMode | null;
  /** Distance from the parent start end to the nearest edge of this log. null if not applicable. */
  offsetFromParentStartMm: number | null;
  /** For a log lying against a face: how far its start end sits from the edge it starts at. */
  startOffsetMm: number | null;
}

export interface Validation {
  resolved: ResolvedLog[];
  /** First problem per log id. */
  errors: Record<string, string>;
  ok: boolean;
  message: string | null;
}
