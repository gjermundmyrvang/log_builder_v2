import type { LogSpec, Parameter, ResolvedLog } from "../types";
import { edgeName, faceName, lengthLabel, oppositeDir } from "./geometry";

export interface Step {
  n: number;
  logId: string;
  title: string;
  cut: string;
  lines: string[];
}

export function buildSteps(
  resolved: ResolvedLog[],
  logs: LogSpec[],
  params: Parameter[],
): Step[] {
  return resolved.map((r) => {
    const spec = logs.find((l) => l.id === r.id)!;
    const n = r.index + 1;
    const dir = r.dir.toUpperCase();
    const lines: string[] = [];

    if (!spec.attach) {
      lines.push(
        r.axis === "y"
          ? `Stand Log ${n} upright on the ground.`
          : `Lay Log ${n} flat on the ground.`,
      );
      lines.push(`Its start end sits at the origin and the log points ${dir}.`);
    } else {
      const parent = resolved.find((x) => x.id === spec.attach!.parentId)!;
      const p = parent.index + 1;
      const t = spec.attach.position;
      const face = r.face ?? r.dir;
      const growsOut = r.axis === (face[1] as string);
      const where = faceName(face, parent.dir);

      /** The two lines that place a log along the length of its parent. */
      const alongParent = () => {
        if (t <= 0.001)
          lines.push(`Line it up flush with the start end of Log ${p}.`);
        else if (t >= 0.999)
          lines.push(`Line it up flush with the far end of Log ${p}.`);
        else
          lines.push(
            `Measure ${Math.round(r.offsetFromParentStartMm ?? 0)} mm from the start end of Log ${p} to the nearest edge of Log ${n}.`,
          );
      };

      if (r.positionMode === "none") {
        lines.push(
          `Join Log ${n} end to end with Log ${p}, at its ${face === parent.dir ? "far end" : "start end"}.`,
        );
        lines.push(`Log ${n} points away from the joint, along ${dir}.`);
      } else if (growsOut) {
        lines.push(`Place Log ${n} against the ${where} of Log ${p}.`);
        alongParent();
        lines.push(`Log ${n} points away from the joint, along ${dir}.`);
      } else if (r.positionMode === "footprint") {
        lines.push(`Lay Log ${n} against the ${where} of Log ${p}.`);
        alongParent();
        lines.push(
          `Start it flush with the ${edgeName(oppositeDir(r.dir))} edge of Log ${p}. Log ${n} runs along ${dir}.`,
        );
      } else {
        const near = edgeName(oppositeDir(r.dir));
        lines.push(`Place Log ${n} against the ${where} of Log ${p}.`);
        if (t <= 0.001)
          lines.push(
            `Line up its start end flush with the ${near} edge of Log ${p}.`,
          );
        else if (t >= 0.999)
          lines.push(
            `Start it right at the ${edgeName(r.dir)} edge of Log ${p}, so it runs away from it.`,
          );
        else
          lines.push(
            `Measure ${Math.round(r.startOffsetMm ?? 0)} mm from the ${near} edge of Log ${p} to the start end of Log ${n}.`,
          );
        lines.push(`Log ${n} runs along ${dir}.`);
      }
    }
    lines.push("Check it is square, then fix it before adding the next log.");

    return {
      n,
      logId: r.id,
      title: `Log ${n}`,
      cut: lengthLabel(spec.length, params),
      lines,
    };
  });
}
