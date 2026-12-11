import type { Costs } from "../../lib/costing";
import { fmtM, fmtMoney, fmtPct } from "../../lib/format";
import type { PackResult } from "../../lib/packing";
import { useProject } from "../../store/useProject";
import { Panel } from "../ui/ui";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2 py-1 text-sm">
      <dt>{label}</dt>
      <span
        className="flex-1 border-b border-dotted border-mute/50"
        aria-hidden
      />
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

export default function Receipt({
  pack,
  c,
  logCount,
  bufferPct,
}: {
  pack: PackResult;
  c: Costs;
  logCount: number;
  bufferPct: number;
}) {
  const currency = useProject((s) => s.settings.currency);
  const boards = pack.boards.length;
  return (
    <Panel title="Lumber order">
      <dl>
        <Row label="Logs to cut" value={String(logCount)} />
        <Row label="Timber in the structure" value={fmtM(pack.netMm)} />
        <Row
          label="Boards to buy"
          value={`${boards} x ${fmtM(pack.stockMm)}`}
        />
        {pack.oversize.length > 0 && (
          <Row label="Extra long boards" value={String(pack.oversize.length)} />
        )}
        <Row label="Leftover as offcuts" value={fmtPct(pack.wastePct)} />
        <Row label="Cost of boards" value={fmtMoney(c.boardCost, currency)} />
        <Row
          label={`Spare boards (${bufferPct}% buffer)`}
          value={
            c.extraBoards
              ? `${c.extraBoards} for ${fmtMoney(c.extraCost, currency)}`
              : "None"
          }
        />
      </dl>
      <div className="mt-3 flex items-baseline justify-between border-t-2 border-ink pt-3">
        <span className="font-display text-2xl font-semibold">Total</span>
        <span className="font-display text-4xl font-semibold">
          {fmtMoney(c.total, currency)}
        </span>
      </div>
    </Panel>
  );
}
