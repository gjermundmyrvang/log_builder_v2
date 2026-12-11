import { Bounds, GizmoHelper, GizmoViewport, Grid, OrbitControls, useBounds } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect } from 'react';
import { DRAFT_ID } from '../../lib/geometry';
import { useProject } from '../../store/useProject';
import { useValidation } from '../../store/useValidation';
import { Btn } from '../ui/ui';
import LogBox, { type Tone } from './LogBox';

/** Re-frames the camera whenever `trigger` changes. Must live inside <Bounds>. */
function Refit({ trigger }: { trigger: string }) {
  const api = useBounds();
  useEffect(() => {
    api.refresh().clip().fit();
  }, [trigger, api]);
  return null;
}

export default function Scene() {
  const v = useValidation(true);
  const logCount = useProject((s) => s.logs.length);
  const fitKey = useProject((s) => s.fitKey);
  const selectedId = useProject((s) => s.selectedId);
  const select = useProject((s) => s.select);
  const refit = useProject((s) => s.refit);
  const loadExample = useProject((s) => s.loadExample);

  const toneOf = (id: string): Tone => {
    if (id === DRAFT_ID) return v.errors[id] ? 'bad' : 'ghost';
    if (v.errors[id]) return 'bad';
    return id === selectedId ? 'selected' : 'wood';
  };

  return (
    <div className="relative h-full overflow-hidden border border-line bg-white">
      <Canvas camera={{ position: [2200, 1700, 2600], fov: 40, near: 10, far: 200000 }} onPointerMissed={() => select(null)}>
        <ambientLight intensity={1.3} />
        <directionalLight position={[1500, 3000, 2000]} intensity={2.2} />
        <Grid
          position={[0, -0.5, 0]} args={[10000, 10000]} infiniteGrid fadeDistance={12000}
          cellSize={100} cellThickness={0.6} cellColor="#aab3ba"
          sectionSize={1000} sectionThickness={1.2} sectionColor="#1c2833"
        />
        {v.resolved.length > 0 && (
          <Bounds fit clip observe margin={1.5}>
            <Refit trigger={`${logCount}-${fitKey}`} />
            {v.resolved.map((r) => (
              <LogBox
                key={r.id} log={r} tone={toneOf(r.id)}
                label={r.id === DRAFT_ID ? 'New' : String(r.index + 1)}
                showEnds={r.id === selectedId}
                onSelect={() => select(r.id)}
              />
            ))}
          </Bounds>
        )}
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2 - 0.02} />
        <GizmoHelper alignment="bottom-right" margin={[64, 64]}>
          <GizmoViewport axisColors={['#c8372d', '#2f8f5b', '#2b6cb0']} labelColor="white" />
        </GizmoHelper>
      </Canvas>

      <div className="pointer-events-none absolute left-3 top-3 max-w-[16rem] bg-sheet/90 px-3 py-2 text-sm">
        {v.resolved.length === 0 ? 'Empty workspace' : `${logCount} log${logCount === 1 ? '' : 's'} in the structure`}
        <div className="mt-1 text-xs text-mute">Select a log to see its start (green) and end (red). Drag to orbit, scroll to zoom.</div>
      </div>
      <div className="absolute right-3 top-3 flex gap-2">
        {logCount === 0 && <Btn onClick={loadExample}>Load example</Btn>}
        <Btn variant="ghost" onClick={refit}>Fit view</Btn>
      </div>
    </div>
  );
}
