import { STOCK_OPTIONS } from "../../lib/costing";
import { useProject } from "../../store/useProject";
import { inputCls, Label, Panel } from "../ui/ui";

export default function Controls() {
  const price = useProject((s) => s.material.pricePerMetre);

  const setPrice = useProject((s) => s.setPrice);
  const { stockMm, kerfMm, bufferPct, currency } = useProject(
    (s) => s.settings,
  );
  const setSettings = useProject((s) => s.setSettings);

  return (
    <Panel title="Your numbers">
      <div className="grid grid-cols-2 gap-3">
        <Label text={`Price per metre (${currency})`}>
          <input
            className={inputCls}
            type="number"
            min={0}
            step={0.5}
            value={price}
            onChange={(e) => setPrice(Math.max(0, Number(e.target.value)))}
          />
        </Label>
        <Label text="Currency">
          <input
            className={inputCls}
            type="text"
            value={currency}
            maxLength={10}
            placeholder="kr, €, USD…"
            onChange={(e) => setSettings({ currency: e.target.value })}
          />
        </Label>
        <Label text="Board length">
          <select
            className={inputCls}
            value={stockMm}
            onChange={(e) => setSettings({ stockMm: Number(e.target.value) })}
          >
            {STOCK_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s / 1000} m
              </option>
            ))}
          </select>
        </Label>
        <Label text="Saw cut width (mm)">
          <input
            className={inputCls}
            type="number"
            min={0}
            max={10}
            value={kerfMm}
            onChange={(e) =>
              setSettings({ kerfMm: Math.max(0, Number(e.target.value)) })
            }
          />
        </Label>
        <Label text={`Spare boards buffer: ${bufferPct}%`}>
          <input
            className="mt-2 w-full accent-black"
            type="range"
            min={0}
            max={30}
            step={5}
            value={bufferPct}
            onChange={(e) => setSettings({ bufferPct: Number(e.target.value) })}
          />
        </Label>
      </div>
    </Panel>
  );
}
