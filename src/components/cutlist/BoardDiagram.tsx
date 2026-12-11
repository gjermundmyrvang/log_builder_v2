import { fmtMm } from '../../lib/format';
import type { PackResult } from '../../lib/packing';
import { Panel } from '../ui/ui';

const WASTE = 'repeating-linear-gradient(135deg, #c5ccd2 0 4px, #e8ebed 4px 8px)';
const hue = (label: string) => `hsl(${(Number(label.replace('Log ', '')) * 47) % 360} 55% 68%)`;

export default function BoardDiagram({ pack, spare }: { pack: PackResult; spare: number }) {
  return (
    <Panel title="Cutting plan" action={spare > 0 ? <span className="text-sm text-mute">plus {spare} spare</span> : undefined}>
      {pack.boards.length === 0 ? (
        <p className="text-sm text-mute">Nothing to cut yet.</p>
      ) : (
        <ol className="space-y-3">
          {pack.boards.map((b, i) => (
            <li key={i}>
              <div className="mb-1 flex justify-between text-xs text-mute">
                <span>Board {i + 1}</span>
                <span>{fmtMm(b.usedMm)} used, {fmtMm(b.wasteMm)} left</span>
              </div>
              <div className="flex h-9 overflow-hidden border border-ink bg-white">
                {b.pieces.map((p) => (
                  <div
                    key={p.id} title={`${p.label}: ${fmtMm(p.lengthMm)}`}
                    className="grid place-items-center overflow-hidden border-r border-ink text-xs font-semibold"
                    style={{ width: `${(p.lengthMm / pack.stockMm) * 100}%`, background: hue(p.label) }}
                  >
                    {p.label.replace('Log ', 'L')}
                  </div>
                ))}
                <div className="flex-1" style={{ background: WASTE }} />
              </div>
            </li>
          ))}
        </ol>
      )}
      {pack.oversize.length > 0 && (
        <p className="mt-3 text-sm text-bad">Too long for {fmtMm(pack.stockMm)} boards: {pack.oversize.map((p) => `${p.label} (${fmtMm(p.lengthMm)})`).join(', ')}.</p>
      )}
    </Panel>
  );
}
