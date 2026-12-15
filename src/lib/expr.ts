/**
 * A tiny, safe calculator for lengths. It understands numbers, names, + - * / and parentheses.
 * It never uses eval, so typed text can only ever do arithmetic.
 */

export type ExprResult =
  | { ok: true; value: number }
  | { ok: false; error: string };
/** Returns the value of a name, or null if the name does not exist. */
export type Lookup = (name: string) => ExprResult | null;

type Tok =
  | { k: "num"; v: number; at: number }
  | { k: "id"; v: string; at: number }
  | { k: "op"; v: string; at: number };

type Node =
  | { k: "num"; v: number }
  | { k: "id"; name: string }
  | { k: "neg"; a: Node }
  | { k: "bin"; op: string; a: Node; b: Node };

class ExprError extends Error {}

const NUM = /^(?:\d+\.?\d*|\.\d+)/;
const ID = /^[A-Za-z][A-Za-z0-9_]*/;
export const EMPTY_MESSAGE =
  "Enter a number or a formula, for example 1200 or width / 2.";

function tokenize(raw: string): Tok[] {
  // Copy-pasted maths often has proper minus and multiplication signs.
  const src = raw
    .replace(/[\u2212\u2013]/g, "-")
    .replace(/\u00d7/g, "*")
    .replace(/\u00f7/g, "/");
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    const rest = src.slice(i);
    const num = rest.match(NUM);
    if (num) {
      out.push({ k: "num", v: parseFloat(num[0]), at: i });
      i += num[0].length;
      continue;
    }
    const id = rest.match(ID);
    if (id) {
      out.push({ k: "id", v: id[0], at: i });
      i += id[0].length;
      continue;
    }
    if ("+-*/()".includes(ch)) {
      out.push({ k: "op", v: ch, at: i });
      i++;
      continue;
    }
    if (ch === ",") throw new ExprError("Use a dot for decimals, like 12.5.");
    throw new ExprError(`Unexpected "${ch}" at position ${i + 1}.`);
  }
  return out;
}

function fail(msg: string): never {
  throw new ExprError(msg);
}

const describe = (t: Tok) =>
  t.k === "num"
    ? `the number ${t.v}`
    : t.k === "id"
      ? `the name "${t.v}"`
      : `"${t.v}"`;

function parse(tokens: Tok[]): Node {
  let p = 0;
  const isOp = (t: Tok | undefined, ...ops: string[]): t is Tok & { k: "op" } =>
    t?.k === "op" && ops.includes(t.v);

  function expr(): Node {
    let a = term();
    for (let t = tokens[p]; isOp(t, "+", "-"); t = tokens[p]) {
      p++;
      a = { k: "bin", op: t.v, a, b: term() };
    }
    return a;
  }
  function term(): Node {
    let a = unary();
    for (let t = tokens[p]; isOp(t, "*", "/"); t = tokens[p]) {
      p++;
      a = { k: "bin", op: t.v, a, b: unary() };
    }
    return a;
  }
  function unary(): Node {
    const t = tokens[p];
    if (isOp(t, "-", "+")) {
      p++;
      const a = unary();
      return t.v === "-" ? { k: "neg", a } : a;
    }
    return primary();
  }
  function primary(): Node {
    const t = tokens[p];
    if (!t) return fail("The formula looks unfinished.");
    if (t.k === "num") {
      p++;
      return { k: "num", v: t.v };
    }
    if (t.k === "id") {
      p++;
      return { k: "id", name: t.v };
    }
    if (t.v === "(") {
      p++;
      const inner = expr();
      if (!isOp(tokens[p], ")")) return fail("Missing a closing parenthesis.");
      p++;
      return inner;
    }
    return fail(`Expected a number or a name, but found ${describe(t)}.`);
  }

  const root = expr();
  const extra = tokens[p];
  if (extra) {
    fail(
      isOp(extra, ")")
        ? 'There is a ")" with no matching "(".'
        : `Missing an operator before ${describe(extra)}. Use * to multiply.`,
    );
  }
  return root;
}

function run(n: Node, lookup: Lookup, names: string[]): number {
  switch (n.k) {
    case "num":
      return n.v;
    case "neg":
      return -run(n.a, lookup, names);
    case "id": {
      const r = lookup(n.name);
      if (r === null) {
        throw new ExprError(
          names.length > 0
            ? `Unknown name "${n.name}". Known names: ${names.join(", ")}.`
            : `Unknown name "${n.name}". Add it under Parameters first.`,
        );
      }
      if (!r.ok) throw new ExprError(`"${n.name}" is not valid: ${r.error}`);
      return r.value;
    }
    case "bin": {
      const a = run(n.a, lookup, names);
      const b = run(n.b, lookup, names);
      if (n.op === "+") return a + b;
      if (n.op === "-") return a - b;
      if (n.op === "*") return a * b;
      if (b === 0) throw new ExprError("Cannot divide by zero.");
      return a / b;
    }
  }
}

export function evaluate(
  src: string,
  lookup: Lookup = () => null,
  names: string[] = [],
): ExprResult {
  if (!src.trim()) return { ok: false, error: EMPTY_MESSAGE };
  try {
    const value = run(parse(tokenize(src)), lookup, names);
    if (!Number.isFinite(value))
      return { ok: false, error: "The result is not a number." };
    return { ok: true, value };
  } catch (e) {
    if (e instanceof ExprError) return { ok: false, error: e.message };
    throw e;
  }
}

/** Every name used in a formula, even a formula with a mistake in it. */
export function identifiersOf(src: string): string[] {
  try {
    return tokenize(src).flatMap((t) => (t.k === "id" ? [t.v] : []));
  } catch {
    return [];
  }
}

/** True for text like `1200` or `12.5`, which needs no calculation. */
export const isPlainNumber = (src: string) =>
  /^\s*(?:\d+\.?\d*|\.\d+)\s*$/.test(src);

/**
 * Put a name into formula text where the cursor is, replacing any selection.
 * A lone number or empty field is replaced, since a number followed by a name is never valid.
 * A space is added when the name would otherwise stick to the text before it.
 */
export function insertName(
  text: string,
  start: number,
  end: number,
  name: string,
): { text: string; caret: number } {
  if (!text.trim() || isPlainNumber(text))
    return { text: name, caret: name.length };
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));
  const before = text.slice(0, s);
  const gap = before.length > 0 && !/[\s(+\-*/]$/.test(before) ? " " : "";
  const insert = gap + name;
  return {
    text: before + insert + text.slice(e),
    caret: before.length + insert.length,
  };
}
