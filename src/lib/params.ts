import type { Parameter } from "../types";
import { evaluate, identifiersOf, type ExprResult, type Lookup } from "./expr";

export interface ParamSet {
  /** Value in mm per parameter id. Only parameters without a problem are listed. */
  values: Record<string, number>;
  /** First problem per parameter id. */
  errors: Record<string, string>;
  lookup: Lookup;
  names: string[];
}

export const trimMm = (n: number) => Math.round(n * 10) / 10;

/** Work out every parameter. A parameter may use others, so order does not matter and loops are caught. */
export function resolveParameters(params: Parameter[]): ParamSet {
  const byName = new Map(params.map((p) => [p.name.toLowerCase(), p]));
  const names = params.map((p) => p.name);

  // Find loops first, so the evaluation below can never recurse forever.
  const loops = new Map<string, string>();
  const colour = new Map<string, 1 | 2>();
  const stack: Parameter[] = [];
  const visit = (p: Parameter) => {
    colour.set(p.id, 1);
    stack.push(p);
    for (const dep of identifiersOf(p.expr)) {
      const q = byName.get(dep.toLowerCase());
      if (!q) continue;
      const c = colour.get(q.id);
      if (c === 1) {
        const loop = stack.slice(stack.indexOf(q));
        const message = `Circular: ${[...loop, q].map((x) => x.name).join(" → ")}.`;
        for (const x of loop) loops.set(x.id, message);
      } else if (!c) visit(q);
    }
    stack.pop();
    colour.set(p.id, 2);
  };
  params.forEach((p) => !colour.has(p.id) && visit(p));

  const memo = new Map<string, ExprResult>();
  const lookup: Lookup = (name) => {
    const p = byName.get(name.toLowerCase());
    return p ? solve(p) : null;
  };
  function solve(p: Parameter): ExprResult {
    const hit = memo.get(p.id);
    if (hit) return hit;
    const loop = loops.get(p.id);
    let r: ExprResult = loop
      ? { ok: false, error: loop }
      : evaluate(p.expr, lookup, names);
    if (r.ok && !(r.value > 0))
      r = {
        ok: false,
        error: `Must be above 0 mm, but it works out to ${trimMm(r.value)}.`,
      };
    memo.set(p.id, r);
    return r;
  }

  const values: Record<string, number> = {};
  const errors: Record<string, string> = {};
  for (const p of params) {
    const r = solve(p);
    if (r.ok) values[p.id] = r.value;
    else errors[p.id] = r.error;
  }
  return { values, errors, lookup, names };
}

/** Evaluate a formula that may use parameters. */
export const evalExpr = (expr: string, set: ParamSet): ExprResult =>
  evaluate(expr, set.lookup, set.names);
