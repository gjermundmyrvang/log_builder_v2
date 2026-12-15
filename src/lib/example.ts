import type { LogSpec, Material, Parameter } from "../types";

/** A simple goal-post frame: one base beam, two posts and a top beam between them. */
export function makeExample(m: Material): {
  parameters: Parameter[];
  logs: LogSpec[];
} {
  const id = () => crypto.randomUUID();
  const [pLength, pHeight, pBetween] = [id(), id(), id()];
  const [l1, l2, l3, l4] = [id(), id(), id(), id()];
  return {
    parameters: [
      { id: pLength, name: "length", expr: "1200" },
      { id: pHeight, name: "height", expr: "700" },
      // Between the two posts: length minus two post widths.
      { id: pBetween, name: "between", expr: `length - 2 * ${m.widthMm}` },
    ],
    logs: [
      { id: l1, length: { expr: "length" }, dir: "+x", attach: null },
      {
        id: l2,
        length: { expr: "height" },
        dir: "+y",
        attach: { parentId: l1, position: 0 },
      },
      {
        id: l3,
        length: { expr: "height" },
        dir: "+y",
        attach: { parentId: l1, position: 1 },
      },
      {
        id: l4,
        length: { expr: "between" },
        dir: "+x",
        attach: { parentId: l2, position: 1 },
      },
    ],
  };
}
