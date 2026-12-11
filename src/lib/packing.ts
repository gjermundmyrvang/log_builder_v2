export interface Piece {
  id: string;
  label: string;
  lengthMm: number;
}

export interface Board {
  pieces: Piece[];
  usedMm: number;
  /** Everything not used by pieces, saw kerf included. */
  wasteMm: number;
}

export interface PackResult {
  stockMm: number;
  boards: Board[];
  /** Pieces longer than the stock length. They need longer boards or a splice. */
  oversize: Piece[];
  netMm: number;
  boughtMm: number;
  wastePct: number;
}

/** First-fit-decreasing packing of pieces into boards of one stock length. */
export function packBoards(pieces: Piece[], stockMm: number, kerfMm = 3): PackResult {
  const open: { pieces: Piece[]; remaining: number }[] = [];
  const oversize: Piece[] = [];

  for (const p of [...pieces].sort((a, b) => b.lengthMm - a.lengthMm)) {
    if (p.lengthMm > stockMm) {
      oversize.push(p);
      continue;
    }
    // Each cut costs its length plus one saw kerf. The last cut on a board needs no kerf.
    const slot = open.find((b) => b.remaining >= p.lengthMm + kerfMm);
    if (slot) {
      slot.pieces.push(p);
      slot.remaining -= p.lengthMm + kerfMm;
    } else {
      open.push({ pieces: [p], remaining: stockMm + kerfMm - p.lengthMm - kerfMm });
    }
  }

  const boards: Board[] = open.map((b) => {
    const usedMm = b.pieces.reduce((s, p) => s + p.lengthMm, 0);
    return { pieces: b.pieces, usedMm, wasteMm: stockMm - usedMm };
  });
  const netMm = pieces.reduce((s, p) => s + p.lengthMm, 0);
  const boughtMm = boards.length * stockMm + oversize.reduce((s, p) => s + p.lengthMm, 0);
  const wastePct = boughtMm > 0 ? ((boughtMm - netMm) / boughtMm) * 100 : 0;
  return { stockMm, boards, oversize, netMm, boughtMm, wastePct };
}
