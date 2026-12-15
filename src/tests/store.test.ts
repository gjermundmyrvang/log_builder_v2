import { beforeEach, describe, expect, it } from "vitest";
import { buildSteps } from "../lib/steps";
import { resolveLogs } from "../lib/geometry";
import { useProject } from "../store/useProject";

const s = () => useProject.getState();

describe("project store", () => {
  beforeEach(() => s().reset());

  it("accepts formulas, derived parameters and protects what is in use", () => {
    expect(s().addParameter("outer", "1200")).toBeNull();
    expect(s().addParameter("inner_width", "outer - 2 * 45")).toBeNull();
    expect(s().addParameter("bad-name", "5")).toMatch(/Start with a letter/);
    expect(s().addParameter("x", "nope + 1")).toMatch(/Unknown name/);
    expect(
      s().addLog({
        length: { expr: "inner_width / 2" },
        dir: "+x",
        attach: null,
      }),
    ).toBeNull();

    const outer = s().parameters.find((p) => p.name === "outer")!;
    expect(s().deleteParameter(outer.id)).toMatch(/Another parameter/);
    const inner = s().parameters.find((p) => p.name === "inner_width")!;
    expect(s().deleteParameter(inner.id)).toMatch(/Logs still use/);
    expect(s().setParameter(outer.id, "inner_width")).toMatch(/Circular/);
    expect(s().setParameter(outer.id, "1400")).toBeNull();
    const v = resolveLogs(s());
    expect(v.resolved[0].lengthMm).toBe(655);
  });

  it("describes a log attached to an end face in the build steps", () => {
    s().addLog({ length: { expr: "1000" }, dir: "+x", attach: null });
    const base = s().logs[0].id;
    s().addLog({
      length: { expr: "500" },
      dir: "+y",
      attach: { parentId: base, position: 0, face: "+x" },
    });
    const v = resolveLogs(s());
    const steps = buildSteps(v.resolved, s().logs, s().parameters);
    expect(steps[1].lines.join(" ")).toMatch(/far end face \(\+X\) of Log 1/);
    expect(steps[1].lines.join(" ")).toMatch(/flush with the bottom edge/);
  });
});
