import { create } from "zustand";
import { persist } from "zustand/middleware";
import { makeExample } from "../lib/example";
import { resolveLogs, withDescendants } from "../lib/geometry";
import type { LogSpec, Material, Parameter, Project } from "../types";

type Snap = Pick<Project, "material" | "parameters" | "logs">;
export interface Settings {
  stockMm: number;
  kerfMm: number;
  bufferPct: number;
  currency: string;
}

interface State extends Snap {
  settings: Settings;
  past: Snap[];
  future: Snap[];
  selectedId: string | null;
  draft: LogSpec | null;
  fitKey: number;

  select: (id: string | null) => void;
  setDraft: (d: LogSpec | null) => void;
  refit: () => void;
  addParameter: (name: string, valueMm: number) => string | null;
  setParameter: (id: string, valueMm: number) => string | null;
  deleteParameter: (id: string) => string | null;
  addLog: (spec: Omit<LogSpec, "id">) => string | null;
  deleteLog: (id: string) => void;
  setMaterial: (m: Partial<Material>) => string | null;
  setPrice: (pricePerMetre: number) => void;
  setSettings: (s: Partial<Settings>) => void;
  loadExample: () => string | null;
  undo: () => void;
  reset: () => void;
  redo: () => void;
}

const EMPTY: Snap = {
  material: { widthMm: 45, heightMm: 45, pricePerMetre: 15 },
  parameters: [],
  logs: [],
};

const snap = (s: Snap): Snap => ({
  material: s.material,
  parameters: s.parameters,
  logs: s.logs,
});

export const useProject = create<State>()(
  persist(
    (set, get) => {
      /** Apply a change only if the resulting structure has no overlaps. Returns an error message or null. */
      const commit = (next: Partial<Snap>): string | null => {
        const cur = get();
        const v = resolveLogs({ ...snap(cur), ...next });
        if (!v.ok) return v.message;
        set({ ...next, past: [...cur.past, snap(cur)].slice(-50), future: [] });
        return null;
      };

      return {
        ...EMPTY,
        settings: { stockMm: 2400, kerfMm: 3, bufferPct: 10, currency: "kr" },
        past: [],
        future: [],
        selectedId: null,
        draft: null,
        fitKey: 0,

        select: (selectedId) => set({ selectedId }),
        setDraft: (draft) => set({ draft }),
        refit: () => set((s) => ({ fitKey: s.fitKey + 1 })),

        addParameter: (name, valueMm) => {
          if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name))
            return "Start with a letter, for example width or legLength.";
          if (
            get().parameters.some(
              (p) => p.name.toLowerCase() === name.toLowerCase(),
            )
          )
            return "That name is already used.";
          if (!(valueMm > 0)) return "Enter a value above 0 mm.";
          const p: Parameter = { id: crypto.randomUUID(), name, valueMm };
          return commit({ parameters: [...get().parameters, p] });
        },

        setParameter: (id, valueMm) =>
          commit({
            parameters: get().parameters.map((p) =>
              p.id === id ? { ...p, valueMm } : p,
            ),
          }),

        deleteParameter: (id) => {
          if (
            get().logs.some(
              (l) => l.length.kind === "param" && l.length.parameterId === id,
            )
          ) {
            return "Logs still use this parameter.";
          }
          return commit({
            parameters: get().parameters.filter((p) => p.id !== id),
          });
        },

        addLog: (spec) => {
          const log: LogSpec = { ...spec, id: crypto.randomUUID() };
          const err = commit({ logs: [...get().logs, log] });
          if (!err) set({ selectedId: log.id });
          return err;
        },

        deleteLog: (id) => {
          const gone = withDescendants(get().logs, id);
          commit({ logs: get().logs.filter((l) => !gone.has(l.id)) });
          set({ selectedId: null });
        },

        setMaterial: (m) => {
          const next = { ...get().material, ...m };
          if (!(next.widthMm > 0 && next.heightMm > 0))
            return "Sizes must be above 0 mm.";
          return commit({ material: next });
        },

        setPrice: (pricePerMetre) =>
          set((s) => ({ material: { ...s.material, pricePerMetre } })),
        setSettings: (s) =>
          set((cur) => ({ settings: { ...cur.settings, ...s } })),

        loadExample: () => {
          const ex = makeExample(get().material);
          const err = commit(ex);
          if (!err) set((s) => ({ fitKey: s.fitKey + 1 }));
          return err;
        },

        undo: () => {
          const { past, future } = get();
          const prev = past.at(-1);
          if (prev)
            set({
              ...prev,
              past: past.slice(0, -1),
              future: [snap(get()), ...future],
              selectedId: null,
            });
        },
        redo: () => {
          const { past, future } = get();
          const next = future[0];
          if (next)
            set({
              ...next,
              past: [...past, snap(get())],
              future: future.slice(1),
              selectedId: null,
            });
        },
        reset: () => {
          const cur = get();
          set({
            ...EMPTY,
            material: cur.material,
            past: [...cur.past, snap(cur)],
            future: [],
            selectedId: null,
          });
        },
      };
    },
    {
      name: "logbuilder-v2",
      version: 1,
      partialize: (s) => ({
        material: s.material,
        parameters: s.parameters,
        logs: s.logs,
        settings: s.settings,
      }),
    },
  ),
);
