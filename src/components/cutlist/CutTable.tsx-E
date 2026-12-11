import { fmtM, fmtMm } from '../../lib/format';
import type { Piece } from '../../lib/packing';
import { Panel } from '../ui/ui';

export default function CutTable({ pieces }: { pieces: Piece[] }) {
  const groups = new Map<number, string[]>();
  for (const p of pieces) groups.set(p.lengthMm, [...(groups.get(p.lengthMm) ?? []), p.label.replace('Log ', '')]);
  const rows = [...groups.entries()].sort((a, b) => b[0] - a[0]);
  const total = pieces.reduce((s, p) => s + p.lengthMm, 0);

  return (
    <Panel title="Cut list">
      {rows.length === 0 ? (
        <p className="text-sm text-mute">Add logs on the Build page to see the cut list.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-mute">
            <tr><th className="pb-2 font-medium">Length</th><th className="pb-2 font-medium">Qty</th><th className="pb-2 font-medium">Logs</th><th className="pb-2 text-right font-medium">Subtotal</th></tr>
          </thead>
          <tbody>
            {rows.map(([len, labels]) => (
              <tr key={len} className="border-t border-line">
                <td className="py-1.5 font-semibold">{fmtMm(len)}</td>
                <td>{labels.length}</td>
                <td className="text-mute">{labels.join(', ')}</td>
                <td className="text-right">{fmtM(len * labels.length)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-ink font-semibold"><td className="pt-2" colSpan={3}>Total</td><td className="pt-2 text-right">{fmtM(total)}</td></tr>
          </tfoot>
        </table>
      )}
    </Panel>
  );
}
