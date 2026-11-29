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
  isOnWater: boolean;
  isOwnedByActivePlayer: boolean;
  onClick: (x: number, z: number) => void;
  onHover: (key: string | null) => void;
}

function BoatHull({ color }: { color: string }) {
  return (
    <group position={[0, -0.05, 0]}>
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.1, 0.56]} />
        <meshStandardMaterial color="#8d5524" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.05, 0.3]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.2, 0.12, 4]} />
        <meshStandardMaterial color="#7c471b" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0.16, 0.24, -0.14]} castShadow>
        <boxGeometry args={[0.03, 0.28, 0.2]} />
        <meshStandardMaterial color={color} flatShading roughness={0.6} />
      </mesh>
    </group>
  );
}

function UnitFigure({
  unit,
  bodyColor,
  crestColor,
}: {
  unit: Unit;
  bodyColor: string;
  crestColor: string;
}) {
  switch (unit.type) {
    case 'rider':
      return (
        <group>
          {/* Low-poly mount */}
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.18, 0.14, 0.36]} />
            <meshStandardMaterial color="#9a6b42" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.26, 0.16]} castShadow>
            <boxGeometry args={[0.11, 0.14, 0.13]} />
            <meshStandardMaterial color="#855834" flatShading roughness={0.85} />
          </mesh>
          {/* Mounted rider */}
          <mesh position={[0, 0.33, -0.02]} castShadow>
            <boxGeometry args={[0.16, 0.2, 0.14]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.48, -0.02]} castShadow>
            <boxGeometry args={[0.14, 0.14, 0.14]} />
            <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.56, -0.02]} castShadow>
            <boxGeometry args={[0.16, 0.06, 0.16]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.6} />
          </mesh>
          {/* Spear */}
          <mesh position={[0.14, 0.36, 0.06]} rotation={[0.45, 0, -0.15]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.48, 5]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.35} roughness={0.4} />
          </mesh>
        </group>
      );

    case 'archer':
      return (
        <group>
          <mesh position={[0, 0.2, 0]} castShadow>
            <boxGeometry args={[0.18, 0.25, 0.15]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.4, 0]} castShadow>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
          </mesh>
          {/* Pointed archer hood */}
          <mesh position={[0, 0.52, -0.02]} castShadow>
            <coneGeometry args={[0.14, 0.18, 5]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.7} />
          </mesh>
          {/* Bow */}
          <mesh position={[0.14, 0.26, 0.08]} rotation={[0, 0, -0.15]} castShadow>
            <torusGeometry args={[0.13, 0.022, 5, 10, Math.PI]} />
            <meshStandardMaterial color="#b45309" flatShading roughness={0.8} />
          </mesh>
        </group>
      );

    case 'defender':
      return (
        <group>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.25, 0.28, 0.2]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.18, 0.17, 0.18]} />
            <meshStandardMaterial color="#f5d0a9" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.54, 0]} castShadow>
            <boxGeometry args={[0.22, 0.08, 0.22]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.35} roughness={0.45} />
          </mesh>
          {/* Towering kite shield */}
          <mesh position={[0, 0.25, 0.15]} castShadow>
            <boxGeometry args={[0.28, 0.34, 0.06]} />
            <meshStandardMaterial color={crestColor} metalness={0.3} roughness={0.45} />
          </mesh>
        </group>
      );

    case 'swordsman':
      return (
        <group>
          <mesh position={[0, 0.23, 0]} castShadow>
            <boxGeometry args={[0.23, 0.3, 0.18]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.46, 0]} castShadow>
            <boxGeometry args={[0.18, 0.18, 0.18]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.4} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.6, 0]} castShadow>
            <boxGeometry args={[0.06, 0.1, 0.2]} />
            <meshStandardMaterial color={crestColor} flatShading roughness={0.45} />
          </mesh>
          {/* Shield */}
          <mesh position={[-0.16, 0.24, 0.06]} castShadow>
            <boxGeometry args={[0.06, 0.24, 0.2]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.5} />
          </mesh>
          {/* Gleaming broadsword */}
          <mesh position={[0.18, 0.34, 0.06]} rotation={[0.15, 0, -0.2]} castShadow>
            <boxGeometry args={[0.045, 0.38, 0.07]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.25} />
          </mesh>
        </group>
      );

    case 'warrior':
    default:
      return (
        <group>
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
      );
  }
}

export function UnitMesh({
  unit,
  tileKeyStr,
  color,
  boardCenter,
  isSelected,
  isAttackTarget,
  isOnCity,
  isOnWater,
  isOwnedByActivePlayer,
  onClick,
  onHover,
}: UnitMeshProps) {
  const rootRef = useRef<Group>(null);
  const figureRef = useRef<Group>(null);

  const offsetX = isOnCity ? 0.14 : 0;
  const offsetZ = isOnCity ? 0.14 : 0;
  const targetX = unit.x - boardCenter + offsetX;
  const targetY = isOnWater ? 0.22 : 0.3;
  const targetZ = unit.z - boardCenter + offsetZ;

  // Initial position captured once so subsequent tile changes glide smoothly
  const initialPos = useRef<[number, number, number]>([targetX, targetY, targetZ]);

  const isExhausted = isOwnedByActivePlayer && unit.hasMoved && unit.hasAttacked;
  const canStillAct = isOwnedByActivePlayer && (!unit.hasMoved || !unit.hasAttacked);

  useFrame(({ clock }, delta) => {
    if (rootRef.current) {
      const speed = Math.min(1, delta * 14);
      const dx = targetX - rootRef.current.position.x;
      const dy = targetY - rootRef.current.position.y;
      const dz = targetZ - rootRef.current.position.z;
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 0.002) {
        rootRef.current.position.x += dx * speed;
        rootRef.current.position.y += dy * speed;
        rootRef.current.position.z += dz * speed;
      } else {
        rootRef.current.position.set(targetX, targetY, targetZ);
      }
    }

    if (figureRef.current) {
      if (isSelected) {
        figureRef.current.position.y = 0.08 + Math.sin(clock.elapsedTime * 5) * 0.05;
      } else {
        figureRef.current.position.y = 0;
      }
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
      ref={rootRef}
      position={initialPos.current}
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
        {isOnWater ? (
          <BoatHull color={bodyColor} />
        ) : (
          <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.17, 0.2, 0.08, 8]} />
            <meshStandardMaterial color="#1e293b" flatShading roughness={0.8} />
          </mesh>
        )}

        <UnitFigure unit={unit} bodyColor={bodyColor} crestColor={crestColor} />
      </group>

      {/* Compact HP badge (pure WebGL sprite) */}
      <SpriteBadge
        position={[0, 0.88, 0]}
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
