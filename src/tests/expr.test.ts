import { describe, expect, it } from "vitest";
import {
  evaluate,
  identifiersOf,
  insertName,
  isPlainNumber,
} from "../lib/expr";
import { migrateV1 } from "../lib/migrate";
import { evalExpr, resolveParameters } from "../lib/params";

const val = (src: string, vars: Record<string, number> = {}) =>
  evaluate(src, (n) => (n in vars ? { ok: true, value: vars[n] } : null));

describe("expressions", () => {
  it("follows the usual order of operations", () => {
    expect(val("2 + 3 * 4")).toEqual({ ok: true, value: 14 });
    expect(val("(2 + 3) * 4")).toEqual({ ok: true, value: 20 });
    expect(val("10 - 4 - 3")).toEqual({ ok: true, value: 3 });
    expect(val("100 / 5 / 2")).toEqual({ ok: true, value: 10 });
  });

  it("handles unary minus and decimals", () => {
    expect(val("-3 + 5")).toEqual({ ok: true, value: 2 });
    expect(val("2 * -(1 + .5)")).toEqual({ ok: true, value: -3 });
    expect(val("12.5 * 2")).toEqual({ ok: true, value: 25 });
  });

  it("uses names", () => {
    expect(val("inner_width / 2", { inner_width: 555 })).toEqual({
      ok: true,
      value: 277.5,
    });
  });

  it("accepts pasted maths symbols", () => {
    expect(val("6 \u00d7 7 \u2212 2 \u00f7 2")).toEqual({
      ok: true,
      value: 41,
    });
  });

  it("gives clear errors instead of throwing", () => {
    const msg = (s: string) => {
      const r = val(s);
      return r.ok ? "" : r.error;
    };
    expect(msg("")).toMatch(/Enter a number/);
    expect(msg("1 / 0")).toMatch(/divide by zero/);
    expect(msg("1 +")).toMatch(/unfinished/);
    expect(msg("(1 + 2")).toMatch(/closing parenthesis/);
    expect(msg("1 + 2)")).toMatch(/no matching/);
    expect(msg("2 3")).toMatch(/Missing an operator/);
    expect(msg("1,5")).toMatch(/dot/);
    expect(msg("2 $ 3")).toMatch(/Unexpected "\$"/);
    expect(msg("foo")).toMatch(/Unknown name "foo"/);
  });

  it("cannot run code", () => {
    expect(val("constructor").ok).toBe(false);
    expect(val("alert(1)").ok).toBe(false);
  });

  it("lists names and plain numbers", () => {
    expect(identifiersOf("a_1 * (B + 2) - 3")).toEqual(["a_1", "B"]);
    expect(identifiersOf("1 $ x")).toEqual([]);
    expect(isPlainNumber(" 12.5 ")).toBe(true);
    expect(isPlainNumber("12 + 1")).toBe(false);
  });
});

describe("parameters", () => {
  const P = (name: string, expr: string) => ({ id: name, name, expr });

  it("lets a parameter use others in any order, ignoring case", () => {
    const set = resolveParameters([
      P("inner", "OUTER - 2 * 45"),
      P("outer", "1200"),
      P("half", "inner / 2"),
    ]);
    expect(set.errors).toEqual({});
    expect(set.values.inner).toBe(1110);
    expect(set.values.half).toBe(555);
    expect(evalExpr("half + 5", set)).toEqual({ ok: true, value: 560 });
  });

  it("catches loops, including a parameter using itself", () => {
    const loop = resolveParameters([
      P("a", "b + 1"),
      P("b", "a + 1"),
      P("c", "5"),
    ]);
    expect(loop.errors.a).toMatch(/Circular: a → b → a/);
    expect(loop.errors.b).toMatch(/Circular/);
    expect(loop.values.c).toBe(5);
    expect(resolveParameters([P("a", "a * 2")]).errors.a).toMatch(
      /Circular: a → a/,
    );
  });

  it("flags a parameter that depends on a broken one", () => {
    const set = resolveParameters([P("a", "nope"), P("b", "a + 1")]);
    expect(set.errors.a).toMatch(/Unknown name/);
    expect(set.errors.b).toMatch(/"a" is not valid/);
  });

  it("requires a value above zero", () => {
    expect(resolveParameters([P("a", "5 - 5")]).errors.a).toMatch(/above 0/);
  });
});

describe("migration from saved version 1 projects", () => {
  it("turns values and lengths into formulas and fixes names", () => {
    const old = {
      settings: { stockMm: 2400 },
      parameters: [
        { id: "p1", name: "leg-length", valueMm: 700 },
        { id: "p2", name: "Leg_Length", valueMm: 5 },
      ],
      logs: [
        {
          id: "l1",
          length: { kind: "fixed", mm: 1200 },
          dir: "+x",
          attach: null,
        },
        {
          id: "l2",
          length: { kind: "param", parameterId: "p1" },
          dir: "+y",
          attach: { parentId: "l1", position: 1 },
        },
      ],
    };
    const out = migrateV1(old) as any;
    expect(out.settings).toEqual({ stockMm: 2400 });
    expect(out.parameters.map((p: any) => [p.name, p.expr])).toEqual([
      ["leg_length", "700"],
      ["Leg_Length_2", "5"],
    ]);
    expect(out.logs[0].length).toEqual({ expr: "1200" });
    expect(out.logs[1].length).toEqual({ expr: "leg_length" });
    expect(out.logs[1].attach).toEqual({ parentId: "l1", position: 1 });
  });
});

describe("inserting a parameter name", () => {
  it("replaces an empty field or a lone number", () => {
    expect(insertName("", 0, 0, "width")).toEqual({ text: "width", caret: 5 });
    expect(insertName("1200", 4, 4, "width")).toEqual({
      text: "width",
      caret: 5,
    });
  });

  it("inserts at the cursor without gluing to the text before it", () => {
    expect(insertName("width / ", 8, 8, "gap")).toEqual({
      text: "width / gap",
      caret: 11,
    });
    expect(insertName("(", 1, 1, "gap")).toEqual({ text: "(gap", caret: 4 });
    expect(insertName("width +", 7, 7, "gap")).toEqual({
      text: "width +gap",
      caret: 10,
    });
    expect(insertName("width", 5, 5, "gap")).toEqual({
      text: "width gap",
      caret: 9,
    });
  });

  it("replaces a selection and keeps the text after it", () => {
    expect(insertName("a * b + 2", 4, 5, "gap")).toEqual({
      text: "a * gap + 2",
      caret: 7,
    });
    expect(insertName("a * 2", 0, 1, "gap")).toEqual({
      text: "gap * 2",
      caret: 3,
    });
  });
});
