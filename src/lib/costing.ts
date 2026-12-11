import { fmtM, fmtMm, fmtMoney, fmtPct } from './format';
import { packBoards, type PackResult, type Piece } from './packing';

export const STOCK_OPTIONS = [2400, 3000, 3600, 4200, 4800];

export interface Costs {
  netCost: number;
  boardCost: number;
  extraBoards: number;
  extraCost: number;
  total: number;
}

export function costs(pack: PackResult, pricePerMetre: number, bufferPct: number): Costs {
  const perMm = pricePerMetre / 1000;
  const boardCount = pack.boards.length + pack.oversize.length;
  const extraBoards = bufferPct > 0 && boardCount > 0 ? Math.max(1, Math.ceil((boardCount * bufferPct) / 100)) : 0;
  const boardCost = pack.boughtMm * perMm;
  const extraCost = extraBoards * pack.stockMm * perMm;
  return { netCost: pack.netMm * perMm, boardCost, extraBoards, extraCost, total: boardCost + extraCost };
}

export interface StockRow {
  pack: PackResult;
  cost: number;
}

export function compareStocks(pieces: Piece[], kerfMm: number, pricePerMetre: number): StockRow[] {
  return STOCK_OPTIONS.map((s) => {
    const pack = packBoards(pieces, s, kerfMm);
    return { pack, cost: (pack.boughtMm * pricePerMetre) / 1000 };
  });
}

export function suggestions(
  pack: PackResult, rows: StockRow[], c: Costs, pricePerMetre: number, bufferPct: number,
): string[] {
  const out: string[] = [];
  if (pack.netMm === 0) return out;

  for (const p of pack.oversize) {
    out.push(`${p.label} is ${fmtMm(p.lengthMm)}, longer than your ${fmtM(pack.stockMm)} boards. Buy a longer board for it or splice two shorter pieces.`);
  }

  const here = rows.find((r) => r.pack.stockMm === pack.stockMm);
  const best = [...rows].sort((a, b) => a.cost - b.cost || a.pack.boards.length - b.pack.boards.length)[0];
  if (here && best.pack.stockMm !== pack.stockMm && here.cost - best.cost >= 1) {
    out.push(`${fmtM(best.pack.stockMm)} boards would cut waste to ${fmtPct(best.pack.wastePct)} and save ${fmtMoney(here.cost - best.cost)}.`);
  } else if (pack.wastePct > 15) {
    out.push(`${fmtPct(pack.wastePct)} of what you buy becomes offcuts. Try changing a few log lengths so they pair up on a board.`);
  }

  if (c.extraBoards > 0) {
    out.push(`Buy ${c.extraBoards} spare board${c.extraBoards > 1 ? 's' : ''} (${bufferPct}% buffer) for warped timber, knots in the wrong place, and miscuts. That adds ${fmtMoney(c.extraCost)}.`);
  }

  const longest = Math.max(0, ...pack.boards.map((b) => b.wasteMm));
  if (longest >= 600) {
    out.push(`Your longest offcut is ${fmtMm(longest)}. Keep it: it can replace a miscut short log.`);
  }
  void pricePerMetre;
  return out;
}
