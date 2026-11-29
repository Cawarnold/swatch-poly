import { useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import type { Unit } from '../../types/game';

interface UnitMeshProps {
  unit: Unit;
  color: string;
  boardCenter: number;
  isSelected: boolean;
  isOnCity: boolean;
  onClick: (x: number, z: number) => void;
}

export function UnitMesh({
  unit,
  color,
  boardCenter,
  isSelected,
  isOnCity,
  onClick,
}: UnitMeshProps) {
  const figureRef = useRef<Group>(null);
  const worldX = unit.x - boardCenter;
  const worldZ = unit.z - boardCenter;
  // Slightly offset onto the city courtyard when sharing a tile with a city
  const offsetX = isOnCity ? 0.14 : 0;
  const offsetZ = isOnCity ? 0.14 : 0;

  useFrame(({ clock }) => {
    if (!figureRef.current) return;
    if (isSelected) {
      figureRef.current.position.y = 0.08 + Math.sin(clock.elapsedTime * 5) * 0.05;
    } else {
      figureRef.current.position.y = 0;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onClick(unit.x, unit.z);
  };

  const bodyColor = unit.hasMoved ? '#64748b' : color;
  const crestColor = unit.hasMoved ? '#94a3b8' : '#fde047';

  return (
    <group position={[worldX + offsetX, 0.3, worldZ + offsetZ]} onClick={handleClick}>
      {/* Selection / readiness ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.26, 24]} />
        <meshBasicMaterial
          color={isSelected ? '#38bdf8' : unit.hasMoved ? '#475569' : '#f8fafc'}
          transparent
          opacity={isSelected ? 1 : unit.hasMoved ? 0.45 : 0.85}
        />
      </mesh>

      <group ref={figureRef}>
        {/* Pedestal */}
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.17, 0.2, 0.08, 8]} />
          <meshStandardMaterial color="#1e293b" flatShading roughness={0.8} />
        </mesh>

        {/* Torso */}
        <mesh position={[0, 0.21, 0]} castShadow>
          <boxGeometry args={[0.2, 0.26, 0.16]} />
          <meshStandardMaterial color={bodyColor} flatShading roughness={0.7} />
        </mesh>

        {/* Head */}
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.17, 0.17, 0.17]} />
          <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
        </mesh>

        {/* Helmet + crest */}
        <mesh position={[0, 0.51, 0]} castShadow>
          <boxGeometry args={[0.19, 0.07, 0.19]} />
          <meshStandardMaterial color={bodyColor} flatShading roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.57, 0]} castShadow>
          <boxGeometry args={[0.05, 0.08, 0.16]} />
          <meshStandardMaterial color={crestColor} flatShading roughness={0.5} />
        </mesh>

        {/* Shield */}
        <mesh position={[-0.14, 0.22, 0.06]} castShadow>
          <boxGeometry args={[0.05, 0.2, 0.18]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.3} roughness={0.5} />
        </mesh>

        {/* Club / Weapon */}
        <mesh position={[0.15, 0.27, 0.04]} rotation={[0.2, 0, -0.25]} castShadow>
          <cylinderGeometry args={[0.035, 0.02, 0.28, 6]} />
          <meshStandardMaterial color="#92400e" flatShading roughness={0.85} />
        </mesh>
      </group>

      {/* Compact HP badge */}
      <Html position={[0, 0.82, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
        <div
          className={`pointer-events-none rounded px-1.5 py-0.5 text-[10px] font-bold shadow ${
            unit.hasMoved
              ? 'bg-slate-800/80 text-slate-300'
              : 'bg-sky-600/95 text-white ring-1 ring-white/40'
          }`}
        >
          {unit.hp}
        </div>
      </Html>
    </group>
  );
}
