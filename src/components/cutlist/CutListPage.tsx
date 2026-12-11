import { useMemo } from "react";
import { compareStocks, costs, suggestions } from "../../lib/costing";
import { downloadCsv } from "../../lib/csv";
import { packBoards, type Piece } from "../../lib/packing";
import { useProject } from "../../store/useProject";
import { useValidation } from "../../store/useValidation";
import { Btn } from "../ui/ui";
import BoardDiagram from "./BoardDiagram";
import Controls from "./Controls";
import CutTable from "./CutTable";
import Receipt from "./Receipt";
import StockCompare from "./StockCompare";

export default function CutListPage() {
  const price = useProject((s) => s.material.pricePerMetre);
  const { stockMm, kerfMm, bufferPct, currency } = useProject(
    (s) => s.settings,
  );
  const { resolved } = useValidation();

  const pieces: Piece[] = useMemo(
    () =>
      resolved.map((r) => ({
        id: r.id,
        label: `Log ${r.index + 1}`,
        lengthMm: r.lengthMm,
      })),
    [resolved],
  );
  const pack = useMemo(
    () => packBoards(pieces, stockMm, kerfMm),
    [pieces, stockMm, kerfMm],
  );
  const rows = useMemo(
    () => compareStocks(pieces, kerfMm, price),
    [pieces, kerfMm, price],
  );
  const c = costs(pack, price, bufferPct);
  const tips = suggestions(pack, rows, c, price, bufferPct);

  const exportCsv = () =>
    downloadCsv("logbuilder-cut-list.csv", [
      ["Board", "Log", "Length (mm)"],
      ...pack.boards.flatMap((b, i) =>
        b.pieces.map((p) => [i + 1, p.label, p.lengthMm]),
      ),
      ...pack.oversize.map((p) => ["Longer board", p.label, p.lengthMm]),
      [],
      [`Total cost ${currency}`, "", Math.round(c.total)],
    ]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="flex flex-col gap-6">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-display text-4xl font-semibold leading-none">
            Cut list and cost
          </h2>
          <div className="flex gap-2">
            <Btn
              variant="ghost"
              onClick={exportCsv}
              disabled={pieces.length === 0}
            >
              Download CSV
            </Btn>
            <Btn
              variant="ghost"
              onClick={() => window.print()}
              disabled={pieces.length === 0}
            >
              Print
            </Btn>
          </div>
        </div>
        <CutTable pieces={pieces} />
        <BoardDiagram pack={pack} spare={c.extraBoards} />
      </div>
      <div className="flex flex-col gap-6">
        <Controls />
        <Receipt
          pack={pack}
          c={c}
          logCount={pieces.length}
          bufferPct={bufferPct}
        />
        <StockCompare
          rows={rows}
          stockMm={stockMm}
          suggestions={tips}
          currency={currency}
        />
      </div>
    </div>
  );
}
