import type { LogSpec, Parameter, ResolvedLog } from '../types';
import { faceName, lengthLabel } from './geometry';

export interface Step {
  n: number;
  logId: string;
  title: string;
  cut: string;
  lines: string[];
}

export function buildSteps(resolved: ResolvedLog[], logs: LogSpec[], params: Parameter[]): Step[] {
  return resolved.map((r) => {
    const spec = logs.find((l) => l.id === r.id)!;
    const n = r.index + 1;
    const lines: string[] = [];

    if (!spec.attach) {
      lines.push(r.axis === 'y' ? `Stand Log ${n} upright on the ground.` : `Lay Log ${n} flat on the ground.`);
      lines.push(`Its start end sits at the origin and the log points ${r.dir.toUpperCase()}.`);
    } else {
      const parent = resolved.find((x) => x.id === spec.attach!.parentId)!;
      const p = parent.index + 1;
      const t = spec.attach.position;
      if (r.axis === parent.axis) {
        lines.push(`Join Log ${n} end to end with Log ${p}, at its ${t >= 0.5 ? 'far end' : 'start end'}.`);
      } else {
        lines.push(`Place Log ${n} against the ${faceName(r.dir)} of Log ${p}.`);
        if (t <= 0.001) lines.push(`Line it up flush with the start end of Log ${p}.`);
        else if (t >= 0.999) lines.push(`Line it up flush with the far end of Log ${p}.`);
        else lines.push(`Measure ${Math.round(r.offsetFromParentStartMm ?? 0)} mm from the start end of Log ${p} to the nearest edge of Log ${n}.`);
      }
      lines.push(`Log ${n} points away from the joint, along ${r.dir.toUpperCase()}.`);
    }
    lines.push('Check it is square, then fix it before adding the next log.');

    return { n, logId: r.id, title: `Log ${n}`, cut: lengthLabel(spec.length, params), lines };
  });
}
