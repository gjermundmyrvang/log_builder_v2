import { faceName, lengthLabel, withDescendants } from "../../lib/geometry";
import { useProject } from "../../store/useProject";
import { useValidation } from "../../store/useValidation";
import { Btn, cx, Panel } from "../ui/ui";

export default function LogList() {
  const logs = useProject((s) => s.logs);
  const parameters = useProject((s) => s.parameters);
  const selectedId = useProject((s) => s.selectedId);
  const select = useProject((s) => s.select);
  const deleteLog = useProject((s) => s.deleteLog);
  const { errors, resolved } = useValidation();

  const attachText = (log: (typeof logs)[number], parentIndex: number) => {
    const r = resolved.find((x) => x.id === log.id);
    const parent = logs[parentIndex - 1];
    if (!r || !r.face || !parent) return `On Log ${parentIndex}`;
    const mode = r.positionMode;
    return `On Log ${parentIndex}, ${faceName(r.face, parent.dir)}${mode && mode !== "none" ? `, at ${Math.round(log.attach!.position * 100)}%` : ""}`;
  };

  return (
    <Panel title="Logs">
      {logs.length === 0 ? (
        <p className="text-sm text-mute">
          No logs yet. Add a base log to start.
        </p>
      ) : (
        <ol className="space-y-1.5">
          {logs.map((log, i) => {
            const attached = withDescendants(logs, log.id).size - 1;
            const parentIndex = log.attach
              ? logs.findIndex((l) => l.id === log.attach!.parentId) + 1
              : 0;
            return (
              <li
                key={log.id}
                className={cx(
                  "flex items-center gap-3 border px-3 py-2 text-sm",
                  selectedId === log.id
                    ? "border-ink bg-neutral-100"
                    : "border-line bg-white",
                  errors[log.id] && "border-bad",
                )}
              >
                <button
                  type="button"
                  onClick={() => select(selectedId === log.id ? null : log.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="grid size-7 shrink-0 place-items-center bg-ink font-semibold text-sheet">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {lengthLabel(log.length, parameters)},{" "}
                      {log.dir.toUpperCase()}
                    </span>
                    <span className="block truncate text-mute">
                      {log.attach ? attachText(log, parentIndex) : "Base log"}
                    </span>
                  </span>
                </button>
                <Btn
                  variant="danger"
                  onClick={() => deleteLog(log.id)}
                  title={
                    attached
                      ? `Also deletes ${attached} attached log${attached > 1 ? "s" : ""}`
                      : undefined
                  }
                >
                  {attached ? `Delete +${attached}` : "Delete"}
                </Btn>
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}
