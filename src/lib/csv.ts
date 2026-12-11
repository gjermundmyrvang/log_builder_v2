type Cell = string | number;

const escape = (v: Cell) => {
  const t = String(v);
  return /[",\n;]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};

export function downloadCsv(filename: string, rows: Cell[][]) {
  const csv = rows.map((r) => r.map(escape).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
