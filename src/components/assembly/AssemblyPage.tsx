import { useEffect, useMemo, useState } from 'react';
import { downloadCsv } from '../../lib/csv';
import { buildSteps } from '../../lib/steps';
import { useProject } from '../../store/useProject';
import { useValidation } from '../../store/useValidation';
import { Btn, cx } from '../ui/ui';
import StepCard from './StepCard';

/** Tracks which step is nearest the middle of the screen. */
function useActiveStep(count: number) {
  const [active, setActive] = useState(1);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number(e.target.id.split('-')[1]))),
      { rootMargin: '-40% 0px -50% 0px' },
    );
    for (let i = 1; i <= count; i++) {
      const el = document.getElementById(`step-${i}`);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [count]);
  return active;
}

export default function AssemblyPage() {
  const logs = useProject((s) => s.logs);
  const parameters = useProject((s) => s.parameters);
  const { resolved } = useValidation();
  const steps = useMemo(() => buildSteps(resolved, logs, parameters), [resolved, logs, parameters]);
  const active = useActiveStep(steps.length);

  const exportCsv = () =>
    downloadCsv('logbuilder-assembly-guide.csv', [
      ['Step', 'Log', 'Cut to', 'Instructions'],
      ...steps.map((s) => [s.n, s.title, s.cut, s.lines.join(' ')]),
    ]);

  if (steps.length === 0) {
    return <p className=" border border-line bg-sheet p-6 text-sm text-mute">Add logs on the Build page and the step-by-step guide appears here.</p>;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[88px_minmax(0,1fr)]">
      <nav aria-label="Steps" className="hidden lg:block print:hidden">
        <ol className="sticky top-6 flex flex-col items-center gap-2">
          {steps.map((s) => (
            <li key={s.n}>
              <a
                href={`#step-${s.n}`}
                onClick={(e) => { e.preventDefault(); document.getElementById(`step-${s.n}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}
                className={cx('grid size-9 place-items-center border text-sm font-semibold transition', active === s.n ? 'border-ink bg-ink text-white' : 'border-line bg-sheet hover:border-ink')}
              >
                {s.n}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-4xl font-semibold leading-none">Assembly guide</h2>
            <p className="mt-2 text-sm text-mute">{steps.length} steps. Orange is the log you add in each step. X, Y and Z match the axes in the 3D view.</p>
          </div>
          <div className="flex gap-2">
            <Btn variant="ghost" onClick={exportCsv}>Download CSV</Btn>
            <Btn variant="ghost" onClick={() => window.print()}>Print</Btn>
          </div>
        </div>
        <ol className="flex flex-col gap-6">
          {steps.map((s) => <StepCard key={s.n} step={s} all={resolved} />)}
        </ol>
      </div>
    </div>
  );
}
