const nb = (n: number, digits = 0) =>
  n.toLocaleString('nb-NO', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const fmtMm = (mm: number) => `${nb(Math.round(mm))} mm`;
export const fmtM = (mm: number) => `${nb(mm / 1000, 2)} m`;
export const fmtMoney = (n: number) => `${nb(Math.round(n))} kr`;
export const fmtPct = (n: number) => `${nb(Math.round(n))}%`;
