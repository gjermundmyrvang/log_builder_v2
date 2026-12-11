import { useProject } from "../store/useProject";
import type { Tab } from "../store/useTab";
import { Btn, cx } from "./ui/ui";

const TABS: { id: Tab; label: string }[] = [
  { id: "build", label: "Build" },
  { id: "cutlist", label: "Cut list and cost" },
  { id: "assembly", label: "Assembly guide" },
];

export default function Header({
  tab,
  onTab,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
}) {
  const undo = useProject((s) => s.undo);
  const redo = useProject((s) => s.redo);
  const reset = useProject((s) => s.reset);
  const canUndo = useProject((s) => s.past.length > 0);
  const canRedo = useProject((s) => s.future.length > 0);

  return (
    <header className="border-b border-line bg-sheet print:hidden">
      <div className="mx-auto flex max-w-375 flex-wrap items-end justify-between gap-x-8 gap-y-3 px-4 pt-5 sm:px-8">
        <div className="pb-3">
          <h1 className="font-display text-4xl font-semibold leading-none">
            Framebuilder
          </h1>
          <p className="mt-1 text-sm text-mute">
            Simple page where you can design a timber frame (or other
            materials). Get the cut list, the cost, and the build steps.
          </p>
        </div>
        <nav
          className="order-last flex w-full gap-1 sm:order-0 sm:w-auto"
          aria-label="Pages"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTab(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cx(
                "-mb-px border-b-2 px-4 py-3 text-sm font-semibold transition",
                tab === t.id
                  ? "border-ink text-ink"
                  : "border-transparent text-mute hover:text-ink",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="flex gap-2 pb-3">
          <Btn variant="ghost" onClick={undo} disabled={!canUndo}>
            Undo
          </Btn>
          <Btn variant="ghost" onClick={redo} disabled={!canRedo}>
            Redo
          </Btn>
          <Btn
            variant="danger"
            onClick={() =>
              window.confirm("Remove all logs and parameters?") && reset()
            }
          >
            New project
          </Btn>
        </div>
      </div>
    </header>
  );
}
