import { describe, expect, it } from "vitest";
import { makeExample } from "../lib/example";
import { positionMode, resolveLogs } from "../lib/geometry";
import type { LogSpec, Material, Project } from "../types";

const material: Material = { widthMm: 40, heightMm: 40, pricePerMetre: 10 };
const fixed = (mm: number) => ({ expr: String(mm) });
const project = (logs: LogSpec[]): Project => ({
  material,
  parameters: [],
  logs,
});

const base: LogSpec = { id: "a", length: fixed(1000), dir: "+x", attach: null };

describe("attachment", () => {
  it("starts a child on the parent surface, not inside it", () => {
    const child: LogSpec = {
      id: "b",
      length: fixed(500),
      dir: "+y",
      attach: { parentId: "a", position: 0.5 },
    };
    const v = resolveLogs(project([base, child]));
    expect(v.ok).toBe(true);
    expect(v.resolved[1].min[1]).toBeCloseTo(40); // top face of the base log
  });

  it("keeps a start-attached child flush with the parent end", () => {
    const child: LogSpec = {
      id: "b",
      length: fixed(500),
      dir: "+y",
      attach: { parentId: "a", position: 0 },
    };
    const v = resolveLogs(project([base, child]));
    expect(v.resolved[1].min[0]).toBeCloseTo(0);
  });

  it("allows going backwards from the start of a log", () => {
    const back: LogSpec = {
      id: "b",
      length: fixed(300),
      dir: "-x",
      attach: { parentId: "a", position: 0 },
    };
    expect(resolveLogs(project([base, back])).ok).toBe(true);
  });
});

describe("overlap rules", () => {
  it("rejects a child that grows into its parent", () => {
    const inward: LogSpec = {
      id: "b",
      length: fixed(300),
      dir: "+x",
      attach: { parentId: "a", position: 0, face: "-x" },
    };
    expect(resolveLogs(project([base, inward])).errors["b"]).toMatch(
      /cannot grow into/,
    );
  });

  it("rejects two logs on the same spot", () => {
    const one: LogSpec = {
      id: "b",
      length: fixed(500),
      dir: "+y",
      attach: { parentId: "a", position: 0.5 },
    };
    const two: LogSpec = {
      id: "c",
      length: fixed(400),
      dir: "+y",
      attach: { parentId: "a", position: 0.5 },
    };
    const v = resolveLogs(project([base, one, two]));
    expect(v.errors["c"]).toMatch(/Overlaps Log 2/);
  });

  it("rejects logs below the ground", () => {
    const down: LogSpec = {
      id: "b",
      length: fixed(300),
      dir: "-y",
      attach: { parentId: "a", position: 0.5 },
    };
    expect(resolveLogs(project([base, down])).errors["b"]).toMatch(/ground/);
  });

  it("lets faces touch", () => {
    const end: LogSpec = {
      id: "b",
      length: fixed(500),
      dir: "+x",
      attach: { parentId: "a", position: 1 },
    };
    expect(resolveLogs(project([base, end])).ok).toBe(true);
  });
});

describe("example project", () => {
  it("is valid and the top beam fits exactly between the posts", () => {
    const ex = makeExample(material);
    const v = resolveLogs({ material, ...ex });
    expect(v.ok).toBe(true);
    expect(v.resolved).toHaveLength(4);
  });

  it("rejects a parameter change that would cause an overlap", () => {
    const ex = makeExample(material);
    const longer = ex.parameters.map((p) =>
      p.name === "between" ? { ...p, expr: `${p.expr} + 50` } : p,
    );
    expect(
      resolveLogs({ material, parameters: longer, logs: ex.logs }).ok,
    ).toBe(false);
  });
});

const at = (
  face: LogSpec["attach"] & {},
  extra: Partial<LogSpec> & Pick<LogSpec, "dir" | "length">,
): LogSpec => ({
  id: "b",
  attach: face,
  ...extra,
});
const att = (
  position: number,
  face?: LogSpec["attach"] extends infer A
    ? A extends { face?: infer F }
      ? F
      : never
    : never,
) => ({ parentId: "a", position, ...(face ? { face } : {}) });

describe("choosing the face to attach to", () => {
  it("matches the old behaviour when the face is the growth direction", () => {
    const implicit = resolveLogs(
      project([base, at(att(0.5), { dir: "+y", length: fixed(500) })]),
    );
    const explicit = resolveLogs(
      project([base, at(att(0.5, "+y"), { dir: "+y", length: fixed(500) })]),
    );
    expect(explicit.resolved[1].min).toEqual(implicit.resolved[1].min);
    expect(explicit.resolved[1].max).toEqual(implicit.resolved[1].max);
  });

  it("stands a log up beside the end face instead of on top of the log", () => {
    const post = at(att(0, "+x"), { dir: "+y", length: fixed(500) });
    const v = resolveLogs(project([base, post]));
    expect(v.ok).toBe(true);
    const r = v.resolved[1];
    expect(r.face).toBe("+x");
    expect(r.min[0]).toBeCloseTo(1000); // touches the end face
    expect(r.max[0]).toBeCloseTo(1040);
    expect(r.min[1]).toBeCloseTo(0); // bottom flush with the base log
    expect(r.max[1]).toBeCloseTo(500);
    expect(r.centre[2]).toBeCloseTo(0);
  });

  it("runs across the end face from either edge", () => {
    const plus = resolveLogs(
      project([base, at(att(0, "+x"), { dir: "+z", length: fixed(300) })]),
    ).resolved[1];
    expect(plus.min[2]).toBeCloseTo(-20);
    expect(plus.max[2]).toBeCloseTo(280);
    const minus = resolveLogs(
      project([base, at(att(0, "+x"), { dir: "-z", length: fixed(300) })]),
    ).resolved[1];
    expect(minus.max[2]).toBeCloseTo(20);
    expect(minus.min[2]).toBeCloseTo(-280);
  });

  it("can start partway across the face", () => {
    const mid = resolveLogs(
      project([base, at(att(0.5, "+x"), { dir: "+z", length: fixed(300) })]),
    ).resolved[1];
    expect(mid.start[2]).toBeCloseTo(0);
    expect(mid.startOffsetMm).toBeCloseTo(20);
  });

  it("attaches to the start end face", () => {
    const v = resolveLogs(
      project([base, at(att(0, "-x"), { dir: "+y", length: fixed(500) })]),
    );
    expect(v.ok).toBe(true);
    expect(v.resolved[1].max[0]).toBeCloseTo(0);
    expect(v.resolved[1].min[0]).toBeCloseTo(-40);
  });

  it("lays a log alongside a side face, parallel to its parent", () => {
    const v = resolveLogs(
      project([base, at(att(0, "+z"), { dir: "+x", length: fixed(400) })]),
    );
    expect(v.ok).toBe(true);
    const r = v.resolved[1];
    expect(r.min[0]).toBeCloseTo(0);
    expect(r.max[0]).toBeCloseTo(400);
    expect(r.min[2]).toBeCloseTo(20);
    expect(r.max[2]).toBeCloseTo(60);
    expect(r.min[1]).toBeCloseTo(0);
  });

  it("lays a log across the top face", () => {
    const v = resolveLogs(
      project([base, at(att(0.5, "+y"), { dir: "+z", length: fixed(300) })]),
    );
    expect(v.ok).toBe(true);
    const r = v.resolved[1];
    expect(r.min[1]).toBeCloseTo(40);
    expect(r.min[2]).toBeCloseTo(-20);
    expect(r.centre[0]).toBeCloseTo(500); // middle of the parent
  });

  it("rejects growing into the chosen face", () => {
    const v = resolveLogs(
      project([base, at(att(0, "+y"), { dir: "-y", length: fixed(100) })]),
    );
    expect(v.errors["b"]).toMatch(/cannot grow into/);
  });

  it("still rejects a face on the underside of a log that sits on the ground", () => {
    const v = resolveLogs(
      project([base, at(att(0.5, "-y"), { dir: "+z", length: fixed(100) })]),
    );
    expect(v.errors["b"]).toMatch(/ground/);
  });

  it("reports what position means", () => {
    expect(positionMode("x", "+x", "+x")).toBe("none");
    expect(positionMode("x", "+y", "+y")).toBe("footprint");
    expect(positionMode("x", "+x", "+y")).toBe("start");
    expect(positionMode("x", "+z", "+x")).toBe("start");
    expect(positionMode("x", "+y", "+z")).toBe("footprint");
  });
});

describe("formula lengths", () => {
  it("uses parameters in a log length", () => {
    const params = [{ id: "p", name: "inner_width", expr: "800" }];
    const half: LogSpec = {
      id: "b",
      length: { expr: "inner_width / 2" },
      dir: "+x",
      attach: null,
    };
    const v = resolveLogs({ material, parameters: params, logs: [half] });
    expect(v.resolved[0].lengthMm).toBe(400);
  });

  it("explains a bad formula", () => {
    const bad: LogSpec = {
      id: "b",
      length: { expr: "nope * 2" },
      dir: "+x",
      attach: null,
    };
    expect(resolveLogs(project([bad])).errors["b"]).toMatch(
      /Unknown name "nope"/,
    );
  });

  it("rejects a formula that is not above zero", () => {
    const zero: LogSpec = {
      id: "b",
      length: { expr: "10 - 10" },
      dir: "+x",
      attach: null,
    };
    expect(resolveLogs(project([zero])).ok).toBe(false);
  });
});
