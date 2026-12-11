import { useState } from 'react';
import { PRESETS } from '../../lib/materials';
import { useProject } from '../../store/useProject';
import { ErrorText, inputCls, Label, Panel } from '../ui/ui';

export default function MaterialPanel() {
  const { widthMm, heightMm } = useProject((s) => s.material);
  const setMaterial = useProject((s) => s.setMaterial);
  const [error, setError] = useState<string | null>(null);

  const preset = PRESETS.findIndex((p) => p.widthMm === widthMm && p.heightMm === heightMm);

  return (
    <Panel title="Material">
      <Label text="Timber cross section">
        <select
          className={inputCls}
          value={preset === -1 ? 'custom' : String(preset)}
          onChange={(e) => {
            const p = PRESETS[Number(e.target.value)];
            if (p) setError(setMaterial({ widthMm: p.widthMm, heightMm: p.heightMm }));
          }}
        >
          {PRESETS.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
          <option value="custom">Custom</option>
        </select>
      </Label>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {([['Width (mm)', 'widthMm', widthMm], ['Height (mm)', 'heightMm', heightMm]] as const).map(([label, key, value]) => (
          <Label key={key} text={label}>
            <input
              className={inputCls}
              type="number" min={1} step={1} value={value}
              onChange={(e) => setError(setMaterial({ [key]: Number(e.target.value) }))}
            />
          </Label>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>
    </Panel>
  );
}
