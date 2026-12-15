/**
 * Saved projects from version 1 stored parameters as `valueMm` and lengths as fixed or parameter references.
 * Version 2 stores both as formulas. Hyphens are no longer allowed in names, because `a-b` now means a minus b.
 */
export function migrateV1(persisted: unknown): unknown {
  const state = (persisted ?? {}) as Record<string, any>;
  const oldParams: any[] = Array.isArray(state.parameters)
    ? state.parameters
    : [];

  const used = new Set<string>();
  const nameById = new Map<string, string>();
  const parameters = oldParams.map((p) => {
    const base =
      String(p.name ?? "p")
        .replace(/[^A-Za-z0-9_]/g, "_")
        .replace(/^[^A-Za-z]+/, "p_") || "p";
    let name = base;
    for (let i = 2; used.has(name.toLowerCase()); i++) name = `${base}_${i}`;
    used.add(name.toLowerCase());
    nameById.set(p.id, name);
    return { id: p.id, name, expr: String(p.valueMm ?? p.expr ?? 1) };
  });

  const logs = (Array.isArray(state.logs) ? state.logs : []).map((l: any) => {
    const len = l.length ?? {};
    const expr =
      typeof len.expr === "string"
        ? len.expr
        : len.kind === "param"
          ? (nameById.get(len.parameterId) ?? "1")
          : String(len.mm ?? 1);
    return { ...l, length: { expr } };
  });

  return { ...state, parameters, logs };
}
