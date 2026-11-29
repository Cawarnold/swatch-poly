import { useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import type { Unit } from '../../types/game';
import { SpriteBadge } from './SpriteBadge';

interface UnitMeshProps {
  unit: Unit;
  tileKeyStr: string;
  color: string;
  boardCenter: number;
  isSelected: boolean;
  isAttackTarget: boolean;
  isOnCity: boolean;
  isOwnedByActivePlayer: boolean;
  onClick: (x: number, z: number) => void;
  onHover: (key: string | null) => void;
}

export function UnitMesh({
  unit,
  tileKeyStr,
  color,
  boardCenter,
  isSelected,
  isAttackTarget,
  isOnCity,
  isOwnedByActivePlayer,
  onClick,
  onHover,
}: UnitMeshProps) {
  const figureRef = useRef<Group>(null);
  const worldX = unit.x - boardCenter;
  const worldZ = unit.z - boardCenter;
  const offsetX = isOnCity ? 0.14 : 0;
  const offsetZ = isOnCity ? 0.14 : 0;

  const isExhausted = isOwnedByActivePlayer && unit.hasMoved && unit.hasAttacked;
  const canStillAct = isOwnedByActivePlayer && (!unit.hasMoved || !unit.hasAttacked);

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

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(tileKeyStr);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(null);
  };

  const bodyColor = isExhausted ? '#64748b' : color;
  const crestColor = isExhausted ? '#94a3b8' : '#fde047';

  return (
    <group
      position={[worldX + offsetX, 0.3, worldZ + offsetZ]}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* Selection / readiness / attack-target ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.26, 24]} />
        <meshBasicMaterial
          color={
            isAttackTarget
              ? '#ef4444'
              : isSelected
                ? '#38bdf8'
                : canStillAct
                  ? '#f8fafc'
                  : '#475569'
          }
          transparent
          opacity={isSelected || isAttackTarget ? 1 : canStillAct ? 0.85 : 0.45}
        />
      </mesh>

      <group ref={figureRef}>
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.17, 0.2, 0.08, 8]} />
          <meshStandardMaterial color="#1e293b" flatShading roughness={0.8} />
        </mesh>

        <mesh position={[0, 0.21, 0]} castShadow>
          <boxGeometry args={[0.2, 0.26, 0.16]} />
          <meshStandardMaterial color={bodyColor} flatShading roughness={0.7} />
        </mesh>

        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.17, 0.17, 0.17]} />
          <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
        </mesh>

        <mesh position={[0, 0.51, 0]} castShadow>
          <boxGeometry args={[0.19, 0.07, 0.19]} />
          <meshStandardMaterial color={bodyColor} flatShading roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.57, 0]} castShadow>
          <boxGeometry args={[0.05, 0.08, 0.16]} />
          <meshStandardMaterial color={crestColor} flatShading roughness={0.5} />
        </mesh>

        <mesh position={[-0.14, 0.22, 0.06]} castShadow>
          <boxGeometry args={[0.05, 0.2, 0.18]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.3} roughness={0.5} />
        </mesh>

        <mesh position={[0.15, 0.27, 0.04]} rotation={[0.2, 0, -0.25]} castShadow>
          <cylinderGeometry args={[0.035, 0.02, 0.28, 6]} />
          <meshStandardMaterial color="#92400e" flatShading roughness={0.85} />
        </mesh>
      </group>

      {/* Compact HP badge (pure WebGL sprite) */}
      <SpriteBadge
        position={[0, 0.84, 0]}
        text={String(unit.hp)}
        bgColor={
          isAttackTarget ? '#dc2626' : isExhausted ? 'rgba(30, 41, 59, 0.9)' : color
        }
        borderColor={
          isAttackTarget
            ? '#fecaca'
            : isExhausted
              ? 'rgba(148, 163, 184, 0.5)'
              : 'rgba(255, 255, 255, 0.5)'
        }
        textColor={isExhausted ? '#cbd5e1' : '#ffffff'}
        compact
      />
    </group>
  );
}
