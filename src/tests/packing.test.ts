import { describe, expect, it } from 'vitest';
import { costs } from '../lib/costing';
import { packBoards, type Piece } from '../lib/packing';

const pieces = (...lens: number[]): Piece[] => lens.map((l, i) => ({ id: String(i), label: `Log ${i + 1}`, lengthMm: l }));

describe('packBoards', () => {
  it('pairs pieces onto shared boards', () => {
    const r = packBoards(pieces(1200, 1200, 1000, 1000), 2400, 3);
    expect(r.boards.length).toBe(2); // 1200 + 1000 on each board
  });

  it('counts saw kerf: two 1200 mm logs do not fit one 2400 mm board', () => {
    expect(packBoards(pieces(1200, 1200), 2400, 3).boards).toHaveLength(2);
  });

  it('fits exact sums when kerf is zero', () => {
    expect(packBoards(pieces(1200, 1200), 2400, 0).boards).toHaveLength(1);
  });

  it('reports pieces longer than the board', () => {
    const r = packBoards(pieces(3000, 500), 2400, 3);
    expect(r.oversize.map((p) => p.lengthMm)).toEqual([3000]);
    expect(r.boards).toHaveLength(1);
  });

  it('never loses or duplicates a piece', () => {
    const r = packBoards(pieces(900, 700, 700, 500, 450, 300), 2400, 3);
    const placed = r.boards.flatMap((b) => b.pieces).length + r.oversize.length;
    expect(placed).toBe(6);
  });
});

describe('costs', () => {
  it('adds at least one spare board when a buffer is set', () => {
    const r = packBoards(pieces(1000), 2400, 3);
    const c = costs(r, 10, 10);
    expect(c.extraBoards).toBe(1);
    expect(c.total).toBeCloseTo(2 * 2.4 * 10);
  });
});
