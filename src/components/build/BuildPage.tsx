import { lazy, Suspense } from 'react';
import AddLogForm from './AddLogForm';
import LogList from './LogList';
import MaterialPanel from './MaterialPanel';
import ParameterPanel from './ParameterPanel';

// three.js is the heaviest dependency, so the 3D scene loads on demand.
const Scene = lazy(() => import('../scene/Scene'));

export default function BuildPage() {
  return (
    <div className="grid gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        <MaterialPanel />
        <ParameterPanel />
        <AddLogForm />
        <LogList />
      </div>
      <div className="h-[60vh] lg:sticky lg:top-6 lg:h-[calc(100vh-7rem)]">
        <Suspense fallback={<div className="grid h-full place-items-center border border-line bg-sheet text-sm text-mute">Loading 3D view</div>}>
          <Scene />
        </Suspense>
      </div>
    </div>
  );
}
