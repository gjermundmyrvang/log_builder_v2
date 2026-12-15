import { useEffect, useMemo, useRef, useState } from 'react';
import { DIRS, DRAFT_ID, axisOf, edgeName, faceOptionLabel, lengthOf, oppositeDir, positionMode, resolveLogs } from '../../lib/geometry';
import { insertName, isPlainNumber } from '../../lib/expr';
import { evalExpr, resolveParameters, trimMm } from '../../lib/params';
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

  const [lengthText, setLengthText] = useState('1200');
  const [parentId, setParentId] = useState('');
  const [faceChoice, setFaceChoice] = useState<'auto' | Dir>('auto');
  const [preset, setPreset] = useState('0.5');
  const [pct, setPct] = useState(50);
  const [dir, setDir] = useState<Dir>('+x');
  const [error, setError] = useState<string | null>(null);

  const isBase = logs.length === 0;
  const parent = logs.find((l) => l.id === parentId) ?? logs.at(-1);
  const position = preset === 'custom' ? Math.min(1, Math.max(0, pct / 100)) : Number(preset);
  const face: Dir = faceChoice === 'auto' ? dir : faceChoice;
  const mode = parent ? positionMode(axisOf(parent.dir), face, dir) : 'none';

  // Standing on a face defaults to the middle. Lying against a face defaults to flush with its edge,
  // so a post beside an end face sits on the ground instead of floating halfway up.
  useEffect(() => {
    if (mode === 'start') setPreset('0');
    else if (mode === 'footprint') setPreset('0.5');
  }, [mode]);

  const lengthInput = useRef<HTMLInputElement>(null);
  const addName = (name: string) => {
    const el = lengthInput.current;
    const r = insertName(lengthText, el?.selectionStart ?? lengthText.length, el?.selectionEnd ?? lengthText.length, name);
    setLengthText(r.text);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(r.caret, r.caret);
    });
  };

  const paramSet = useMemo(() => resolveParameters(parameters), [parameters]);
  const lengthRes = useMemo(() => evalExpr(lengthText, paramSet), [lengthText, paramSet]);

  const spec: LogSpec = useMemo(() => ({
    id: DRAFT_ID,
    length: { expr: lengthText.trim() },
    dir,
    attach: isBase || !parent
      ? null
      : { parentId: parent.id, position, ...(faceChoice === 'auto' ? {} : { face: faceChoice }) },
  }), [lengthText, dir, isBase, parent, position, faceChoice]);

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
        <Label text="Length (mm)">
          <input
            ref={lengthInput}
            className={inputCls} type="text" inputMode="decimal" autoComplete="off" spellCheck={false}
            placeholder="1200 or inner_width / 2" value={lengthText} onChange={(e) => setLengthText(e.target.value)}
          />
        </Label>
        {lengthRes.ok
          ? !isPlainNumber(lengthText) && <p className="text-sm text-mute">= {trimMm(lengthRes.value)} mm</p>
          : <ErrorText>{lengthRes.error}</ErrorText>}
        <div>
          <p className="mb-1.5 text-sm text-mute">
            Use + - * / and ( ).{' '}
            {parameters.length > 0 ? 'Click a parameter to insert it.' : 'Add parameters to use their names here.'}
          </p>
          {parameters.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Parameters">
              {parameters.map((p) => {
                const value = paramSet.values[p.id];
                const bad = paramSet.errors[p.id];
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      disabled={value === undefined}
                      title={bad ?? `Insert ${p.name}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => addName(p.name)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-sm hover:border-ink hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="font-medium">{p.name}</span>
                      <span className="text-mute">{value === undefined ? 'invalid' : `${trimMm(value)} mm`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {!isBase && parent && (
          <>
            <Label text="Connect to">
              <select className={inputCls} value={parent.id} onChange={(e) => setParentId(e.target.value)}>
                {logs.map((l, i) => <option key={l.id} value={l.id}>Log {i + 1} ({trimMm(lengthOf(l.length, parameters))} mm)</option>)}
              </select>
            </Label>
            <Label text="Face of that log to attach to">
              <select className={inputCls} value={faceChoice} onChange={(e) => setFaceChoice(e.target.value as 'auto' | Dir)}>
                <option value="auto">Automatic: the face it grows out of ({faceOptionLabel(dir, parent.dir)})</option>
                {DIRS.map((d) => <option key={d} value={d}>{faceOptionLabel(d, parent.dir)}</option>)}
              </select>
            </Label>
            {mode !== 'none' && (
              <Label text={mode === 'start' ? 'Where it starts on that face' : 'Position along that log'}>
                <select className={inputCls} value={preset} onChange={(e) => setPreset(e.target.value)}>
                  {mode === 'start' ? (
                    <>
                      <option value="0">Flush with the {edgeName(oppositeDir(dir))} edge</option>
                      <option value="0.5">Middle of the face</option>
                      <option value="1">At the {edgeName(dir)} edge</option>
                    </>
                  ) : (
                    <>
                      <option value="0">Start (flush with the end)</option>
                      <option value="0.5">Middle</option>
                      <option value="1">End (flush with the end)</option>
                    </>
                  )}
                  <option value="custom">Custom</option>
                </select>
              </Label>
            )}
            {mode !== 'none' && preset === 'custom' && (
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
          {!lengthRes.ok ? 'Cannot add: fix the length first.' : problem ? `Cannot add: ${problem}` : 'Fits, nothing overlaps.'}
        </p>
        <Btn type="submit" disabled={Boolean(problem) || !lengthRes.ok} className="w-full">{isBase ? 'Add base log' : 'Add log'}</Btn>
        <ErrorText>{error}</ErrorText>
      </form>
    </Panel>
  );
}
