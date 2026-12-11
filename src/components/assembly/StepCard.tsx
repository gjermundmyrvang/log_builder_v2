import type { Step } from '../../lib/steps';
import type { ResolvedLog } from '../../types';
import IsoSvg from './IsoSvg';

export default function StepCard({ step, all }: { step: Step; all: ResolvedLog[] }) {
  return (
    <li id={`step-${step.n}`} className="scroll-mt-6 overflow-hidden border border-line bg-sheet print:break-inside-avoid">
      <div className="grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="aspect-[4/3] border-b border-line bg-white md:border-b-0 md:border-r">
          <IsoSvg all={all} upTo={step.n - 1} />
        </div>
        <div className="flex flex-col gap-3 p-5">
          <div className="flex items-center gap-3">
            <span className="font-display text-6xl font-semibold leading-none text-ink">{step.n}</span>
            <div>
              <h3 className="font-display text-2xl font-semibold leading-none">{step.title}</h3>
              <p className="mt-1 text-sm font-medium">Cut to {step.cut}</p>
            </div>
          </div>
          <ul className="space-y-2 text-sm">
            {step.lines.map((l) => <li key={l} className="border-l-2 border-line pl-3">{l}</li>)}
          </ul>
        </div>
      </div>
    </li>
  );
}
