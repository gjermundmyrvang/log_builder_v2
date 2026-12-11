import { useEffect, useMemo, useState } from 'react';
import { DIRS, DRAFT_ID, lengthOf, resolveLogs } from '../../lib/geometry';
import { useProject } from '../../store/useProject';
import type { Dir, LogSpec } from '../../types';
import { Btn, ErrorText, inputCls, Label, Panel } from '../ui/ui';

const DIR_LABELS: Record<Dir, string> = {
  '+x': '+X', '-x': '-X', '+y': '+Y (up)', '-y': '-Y (down)', '+z': '+Z', '-z': '-Z',
};

export default function AddLogForm() {
  const logs = useProject((s) => s.logs);
  const parameters = useProject((s) => s.parameters);
  const material = useProject((s) => s.material);
  const addLog = useProject((s) => s.addLog);
  const setDraft = useProject((s) => s.setDraft);

  const [source, setSource] = useState('fixed');
  const [fixed, setFixed] = useState(1200);
  const [parentId, setParentId] = useState('');
  const [preset, setPreset] = useState('0.5');
  const [pct, setPct] = useState(50);
  const [dir, setDir] = useState<Dir>('+x');
  const [error, setError] = useState<string | null>(null);

  const isBase = logs.length === 0;
  const parent = logs.find((l) => l.id === parentId) ?? logs.at(-1);
  const usesParam = source !== 'fixed' && parameters.some((p) => p.id === source);
  const position = preset === 'custom' ? Math.min(1, Math.max(0, pct / 100)) : Number(preset);

  const spec: LogSpec = useMemo(() => ({
    id: DRAFT_ID,
    length: usesParam ? { kind: 'param', parameterId: source } : { kind: 'fixed', mm: fixed },
    dir,
    attach: isBase || !parent ? null : { parentId: parent.id, position },
  }), [usesParam, source, fixed, dir, isBase, parent, position]);

  // The scene draws this draft as a ghost, green if it fits and red if it does not.
  useEffect(() => setDraft(spec), [spec, setDraft]);
  useEffect(() => () => setDraft(null), [setDraft]);

  const problem = useMemo(
    () => resolveLogs({ material, parameters, logs: [...logs, spec] }).errors[DRAFT_ID],
    [material, parameters, logs, spec],
  );

  return (
    <Panel title="Add log">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const { id: _id, ...rest } = spec;
          setError(addLog(rest));
        }}
      >
        <Label text="Length">
          <select className={inputCls} value={usesParam ? source : 'fixed'} onChange={(e) => setSource(e.target.value)}>
            <option value="fixed">Fixed length</option>
            {parameters.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.valueMm} mm)</option>)}
          </select>
        </Label>
        {usesParam ? (
          <p className="text-sm text-mute">{lengthOf(spec.length, parameters)} mm, follows the parameter.</p>
        ) : (
          <Label text="Fixed length (mm)">
            <input className={inputCls} type="number" min={1} value={fixed} onChange={(e) => setFixed(Number(e.target.value))} />
          </Label>
        )}

        {!isBase && (
          <>
            <Label text="Connect to">
              <select className={inputCls} value={parent?.id ?? ''} onChange={(e) => setParentId(e.target.value)}>
                {logs.map((l, i) => <option key={l.id} value={l.id}>Log {i + 1} ({lengthOf(l.length, parameters)} mm)</option>)}
              </select>
            </Label>
            <Label text="Position along that log">
              <select className={inputCls} value={preset} onChange={(e) => setPreset(e.target.value)}>
                <option value="0">Start (flush with the end)</option>
                <option value="0.5">Middle</option>
                <option value="1">End (flush with the end)</option>
                <option value="custom">Custom</option>
              </select>
            </Label>
            {preset === 'custom' && (
              <Label text="Custom position (%)">
                <input className={inputCls} type="number" min={0} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value))} />
              </Label>
            )}
          </>
        )}

        <Label text="Direction it grows in">
          <select className={inputCls} value={dir} onChange={(e) => setDir(e.target.value as Dir)}>
            {DIRS.map((d) => <option key={d} value={d}>{DIR_LABELS[d]}</option>)}
          </select>
        </Label>

        <p role="status" className={problem ? 'text-sm text-bad' : 'text-sm text-ok'}>
          {problem ? `Cannot add: ${problem}` : 'Fits, nothing overlaps.'}
        </p>
        <Btn type="submit" disabled={Boolean(problem)} className="w-full">{isBase ? 'Add base log' : 'Add log'}</Btn>
        <ErrorText>{error}</ErrorText>
      </form>
    </Panel>
  );
}
