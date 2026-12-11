export type Axis = 'x' | 'y' | 'z';
export type Dir = '+x' | '-x' | '+y' | '-y' | '+z' | '-z';
export type Vec3 = [number, number, number];

export interface Parameter {
  id: string;
  name: string;
  valueMm: number;
}

export type LengthSpec =
  | { kind: 'fixed'; mm: number }
  | { kind: 'param'; parameterId: string };

export interface LogSpec {
  id: string;
  length: LengthSpec;
  /** Direction the log grows in, starting from its start end. */
  dir: Dir;
  /** null for the base log. position: 0 = flush with parent start, 1 = flush with parent end. */
  attach: { parentId: string; position: number } | null;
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
  /** Distance from the parent start end to the nearest edge of this log. null if not applicable. */
  offsetFromParentStartMm: number | null;
}

export interface Validation {
  resolved: ResolvedLog[];
  /** First problem per log id. */
  errors: Record<string, string>;
  ok: boolean;
  message: string | null;
}
