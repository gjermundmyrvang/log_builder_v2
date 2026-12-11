import type { StockRow } from "../../lib/costing";
import { fmtMoney, fmtPct } from "../../lib/format";
import { cx, Panel } from "../ui/ui";

export default function StockCompare({
  rows,
  stockMm,
  suggestions,
  currency,
}: {
  rows: StockRow[];
  stockMm: number;
  suggestions: string[];
  currency: string;
}) {
  const best = Math.min(...rows.map((r) => r.cost));
  return (
    <Panel title="Smarter buying">
      {suggestions.length > 0 ? (
        <ul className="mb-4 space-y-2 text-sm">
          {suggestions.map((s) => (
            <li key={s} className="border-l-2 border-ink pl-3">
              {s}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-4 text-sm text-mute">
          Suggestions appear once you have logs.
        </p>
      )}
      <table className="w-full text-sm">
        <thead className="text-left text-mute">
          <tr>
            <th className="pb-2 font-medium">Board length</th>
            <th className="pb-2 font-medium">Boards</th>
            <th className="pb-2 font-medium">Waste</th>
            <th className="pb-2 text-right font-medium">Cost</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.pack.stockMm}
              className={cx(
                "border-t border-line",
                r.pack.stockMm === stockMm && "bg-neutral-100 font-semibold",
              )}
            >
              <td className="py-1.5">
                {r.pack.stockMm / 1000} m
                {r.cost === best && r.pack.netMm > 0 ? " (cheapest)" : ""}
              </td>
              <td>{r.pack.boards.length + r.pack.oversize.length}</td>
              <td>{fmtPct(r.pack.wastePct)}</td>
              <td className="text-right">{fmtMoney(r.cost, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
