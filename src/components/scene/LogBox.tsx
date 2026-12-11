import { Edges, Html } from '@react-three/drei';
import type { ResolvedLog } from '../../types';

export type Tone = 'wood' | 'selected' | 'ghost' | 'bad';
const COLORS: Record<Tone, string> = { wood: '#d9b47e', selected: '#ff5a1f', ghost: '#2f8f5b', bad: '#c8372d' };

interface Props {
  log: ResolvedLog;
  tone: Tone;
  label: string;
  showEnds: boolean;
  onSelect: () => void;
}

export default function LogBox({ log, tone, label, showEnds, onSelect }: Props) {
  const ghost = tone === 'ghost' || tone === 'bad';
  const r = Math.min(log.size[0], log.size[1], log.size[2]) * 0.45;
  return (
    <group>
      <mesh
        position={log.centre}
        onClick={(e) => {
          e.stopPropagation();
          if (!ghost) onSelect();
        }}
      >
        <boxGeometry args={log.size} />
        <meshStandardMaterial color={COLORS[tone]} transparent={ghost} opacity={ghost ? 0.55 : 1} roughness={0.8} />
        <Edges color="#1c2833" />
      </mesh>

      <Html position={log.centre} center style={{ pointerEvents: 'none' }} zIndexRange={[10, 0]}>
        <span className=" bg-ink px-1.5 py-0.5 text-xs font-semibold text-sheet">{label}</span>
      </Html>

      {showEnds && (
        <>
          <mesh position={log.start}>
            <sphereGeometry args={[r, 16, 16]} />
            <meshBasicMaterial color="#2f8f5b" />
          </mesh>
          <mesh position={log.end}>
            <sphereGeometry args={[r, 16, 16]} />
            <meshBasicMaterial color="#c8372d" />
          </mesh>
        </>
      )}
    </group>
  );
}
