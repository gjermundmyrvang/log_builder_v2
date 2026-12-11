import { useEffect, useState } from 'react';
import { useProject } from '../../store/useProject';
import type { Parameter } from '../../types';
import { Btn, ErrorText, inputCls, Panel } from '../ui/ui';

function ParamRow({ p }: { p: Parameter }) {
  const setParameter = useProject((s) => s.setParameter);
  const deleteParameter = useProject((s) => s.deleteParameter);
  const [text, setText] = useState(String(p.valueMm));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setText(String(p.valueMm)), [p.valueMm]);

  const commit = () => {
    const n = Number(text);
    if (!Number.isFinite(n) || n <= 0) {
      setError('Enter a number above 0.');
      setText(String(p.valueMm));
      return;
    }
    if (n === p.valueMm) return;
    const err = setParameter(p.id, n);
    setError(err);
    if (err) setText(String(p.valueMm));
  };

  return (
    <li>
      <div className="flex items-center gap-2">
        <span className="w-24 truncate font-medium">{p.name}</span>
        <input
          className={inputCls} type="number" min={1} value={text} aria-label={`${p.name} in millimetres`}
          onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <span className="text-sm text-mute">mm</span>
        <Btn variant="danger" onClick={() => setError(deleteParameter(p.id))}>Delete</Btn>
      </div>
      <ErrorText>{error}</ErrorText>
    </li>
  );
}

export default function ParameterPanel() {
  const parameters = useProject((s) => s.parameters);
  const addParameter = useProject((s) => s.addParameter);
  const [name, setName] = useState('');
  const [value, setValue] = useState(1200);
  const [error, setError] = useState<string | null>(null);

  return (
    <Panel title="Parameters">
      <p className="mb-3 text-sm text-mute">Name a dimension once, reuse it on many logs, and change it in one place.</p>
      {parameters.length > 0 && <ul className="mb-4 space-y-2">{parameters.map((p) => <ParamRow key={p.id} p={p} />)}</ul>}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const err = addParameter(name.trim(), value);
          setError(err);
          if (!err) setName('');
        }}
      >
        <input className={inputCls} placeholder="Name, e.g. width" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className={`${inputCls} max-w-24`} type="number" min={1} value={value} onChange={(e) => setValue(Number(e.target.value))} aria-label="Value in millimetres" />
        <Btn type="submit">Add</Btn>
      </form>
      <ErrorText>{error}</ErrorText>
    </Panel>
  );
}
