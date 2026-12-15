import { useEffect, useMemo, useState } from "react";
import { useProject } from "../../store/useProject";
import type { Parameter } from "../../types";
import { isPlainNumber } from "../../lib/expr";
import { resolveParameters, trimMm } from "../../lib/params";
import { Btn, ErrorText, inputCls, Panel } from "../ui/ui";

function ParamRow({
  p,
  shown,
  problem,
}: {
  p: Parameter;
  shown: number | undefined;
  problem: string | undefined;
}) {
  const setParameter = useProject((s) => s.setParameter);
  const deleteParameter = useProject((s) => s.deleteParameter);
  const [text, setText] = useState(p.expr);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setText(p.expr), [p.expr]);

  const commit = () => {
    if (text.trim() === p.expr) return;
    const err = setParameter(p.id, text);
    setError(err);
    if (err) setText(p.expr);
  };

  return (
    <li>
      <div className="flex items-center gap-2">
        <span className="w-24 truncate font-medium">{p.name}</span>
        <input
          className={inputCls}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={text}
          aria-label={`${p.name} in millimetres, number or formula`}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        <span className="text-sm text-mute">mm</span>
        <Btn variant="danger" onClick={() => setError(deleteParameter(p.id))}>
          Delete
        </Btn>
      </div>
      {shown !== undefined && !isPlainNumber(p.expr) && (
        <p className="mt-1 text-sm text-mute">= {trimMm(shown)} mm</p>
      )}
      <ErrorText>{error ?? problem}</ErrorText>
    </li>
  );
}

export default function ParameterPanel() {
  const parameters = useProject((s) => s.parameters);
  const addParameter = useProject((s) => s.addParameter);
  const [name, setName] = useState("");
  const [value, setValue] = useState("1200");
  const set = useMemo(() => resolveParameters(parameters), [parameters]);
  const [error, setError] = useState<string | null>(null);

  return (
    <Panel title="Parameters">
      <p className="mb-3 text-sm text-mute">
        Name a dimension once, reuse it on many logs, and change it in one
        place. A value can be a formula that uses other parameters, like length
        - 2 * 45.
      </p>
      {parameters.length > 0 && (
        <ul className="mb-4 space-y-2">
          {parameters.map((p) => (
            <ParamRow
              key={p.id}
              p={p}
              shown={set.values[p.id]}
              problem={set.errors[p.id]}
            />
          ))}
        </ul>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const err = addParameter(name.trim(), value);
          setError(err);
          if (!err) setName("");
        }}
      >
        <input
          className={inputCls}
          placeholder="Name, e.g. width"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className={`${inputCls} max-w-40`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          placeholder="1200 or a / 2"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Value in millimetres, number or formula"
        />
        <Btn type="submit">Add</Btn>
      </form>
      <ErrorText>{error}</ErrorText>
    </Panel>
  );
}
