import { useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import type { ShipType, Unit } from '../../types/game';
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
  isOnOcean?: boolean;
  isOnMountain: boolean;
  hasDefenseBonus: boolean;
  isOwnedByActivePlayer: boolean;
  onClick: (x: number, z: number) => void;
  onHover: (key: string | null) => void;
}

function ShipHull({ shipType, color }: { shipType: ShipType; color: string }) {
  switch (shipType) {
    case 'rammer':
      return (
        <group position={[0, -0.04, 0]}>
          {/* Dark timber warship hull */}
          <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.14, 0.58]} />
            <meshStandardMaterial color="#5c3a1e" flatShading roughness={0.85} />
          </mesh>
          {/* Steel-clad battering ram prow */}
          <mesh position={[0, 0.07, 0.36]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.14, 0.24, 4]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.3} flatShading />
          </mesh>
          {/* Side armor shields */}
          {[-0.22, 0.22].map((x, idx) => (
            <mesh key={idx} position={[x, 0.12, 0]} castShadow>
              <boxGeometry args={[0.04, 0.1, 0.44]} />
              <meshStandardMaterial color={color} flatShading roughness={0.55} />
            </mesh>
          ))}
        </group>
      );

    case 'scout':
      return (
        <group position={[0, -0.04, 0]}>
          {/* Sleek narrow sloop hull */}
          <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.11, 0.62]} />
            <meshStandardMaterial color="#8d5524" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.06, 0.35]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.15, 0.16, 4]} />
            <meshStandardMaterial color="#7c471b" flatShading roughness={0.8} />
          </mesh>
          {/* Tall mast + billowing triangular sail */}
          <mesh position={[-0.12, 0.32, -0.1]} castShadow>
            <cylinderGeometry args={[0.02, 0.025, 0.54, 5]} />
            <meshStandardMaterial color="#5c3a1e" flatShading />
          </mesh>
          <mesh position={[-0.12, 0.36, 0.06]} castShadow>
            <boxGeometry args={[0.03, 0.34, 0.3]} />
            <meshStandardMaterial color="#f8fafc" flatShading roughness={0.75} />
          </mesh>
          <mesh position={[-0.12, 0.56, -0.04]} castShadow>
            <boxGeometry args={[0.03, 0.07, 0.16]} />
            <meshStandardMaterial color={color} flatShading roughness={0.5} />
          </mesh>
        </group>
      );

    case 'bomber':
      return (
        <group position={[0, -0.04, 0]}>
          {/* Wide heavy galleon hull */}
          <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.16, 0.64]} />
            <meshStandardMaterial color="#6b3e1b" flatShading roughness={0.85} />
          </mesh>
          {/* Raised stern deck */}
          <mesh position={[0, 0.16, -0.22]} castShadow>
            <boxGeometry args={[0.48, 0.1, 0.2]} />
            <meshStandardMaterial color={color} flatShading roughness={0.65} />
          </mesh>
          {/* Forward iron siege cannon */}
          <mesh position={[0, 0.18, 0.26]} rotation={[Math.PI / 2 - 0.18, 0, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.075, 0.34, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} flatShading />
          </mesh>
          {/* Brass cannon band */}
          <mesh position={[0, 0.19, 0.35]} rotation={[Math.PI / 2 - 0.18, 0, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 0.05, 6]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.65} roughness={0.3} />
          </mesh>
        </group>
      );

    case 'juggernaut':
      return (
        <group position={[0, -0.05, 0]}>
          {/* Massive ironclad dreadnought hull */}
          <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.64, 0.2, 0.72]} />
            <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.45} flatShading />
          </mesh>
          {/* Armored prow */}
          <mesh position={[0, 0.1, 0.42]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.24, 0.24, 4]} />
            <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} flatShading />
          </mesh>
          {/* Team armored trim */}
          {[-0.33, 0.33].map((x, idx) => (
            <mesh key={idx} position={[x, 0.14, 0]} castShadow>
              <boxGeometry args={[0.05, 0.12, 0.58]} />
              <meshStandardMaterial color={color} flatShading roughness={0.5} />
            </mesh>
          ))}
        </group>
      );

    case 'raft':
    default:
      return (
        <group position={[0, -0.04, 0]}>
          {/* Three tied wooden logs */}
          {[-0.14, 0, 0.14].map((x, idx) => (
            <mesh key={idx} position={[x, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.06, 0.06, 0.54, 6]} />
              <meshStandardMaterial color="#9a6324" flatShading roughness={0.9} />
            </mesh>
          ))}
          {/* Cross lashings */}
          {[-0.16, 0.16].map((z, idx) => (
            <mesh key={idx} position={[0, 0.085, z]}>
              <boxGeometry args={[0.42, 0.02, 0.05]} />
              <meshStandardMaterial color="#d6b485" flatShading roughness={0.95} />
            </mesh>
          ))}
          {/* Small team pennant */}
          <mesh position={[0.16, 0.2, -0.16]} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.26, 4]} />
            <meshStandardMaterial color="#78350f" flatShading />
          </mesh>
          <mesh position={[0.16, 0.28, -0.08]} castShadow>
            <boxGeometry args={[0.02, 0.1, 0.14]} />
            <meshStandardMaterial color={color} flatShading roughness={0.6} />
          </mesh>
        </group>
      );
  }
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

    case 'knight':
      return (
        <group>
          {/* Armored barded steed */}
          <mesh position={[0, 0.17, 0]} castShadow>
            <boxGeometry args={[0.21, 0.16, 0.4]} />
            <meshStandardMaterial color="#64748b" metalness={0.35} roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0, 0.28, 0.18]} castShadow>
            <boxGeometry args={[0.13, 0.15, 0.14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.35} roughness={0.5} flatShading />
          </mesh>
          {/* Armored Knight rider */}
          <mesh position={[0, 0.36, -0.02]} castShadow>
            <boxGeometry args={[0.18, 0.22, 0.16]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.52, -0.02]} castShadow>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.63, -0.02]} castShadow>
            <boxGeometry args={[0.05, 0.1, 0.18]} />
            <meshStandardMaterial color={crestColor} flatShading />
          </mesh>
          {/* Heavy jousting lance */}
          <mesh position={[0.16, 0.38, 0.14]} rotation={[1.05, 0, -0.1]} castShadow>
            <coneGeometry args={[0.035, 0.55, 5]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      );

    case 'catapult':
      return (
        <group>
          {/* Wooden siege chassis */}
          <mesh position={[0, 0.13, 0]} castShadow>
            <boxGeometry args={[0.3, 0.1, 0.38]} />
            <meshStandardMaterial color="#92400e" flatShading roughness={0.85} />
          </mesh>
          {/* Side wheels */}
          {[-0.17, 0.17].map((x, idx) => (
            <mesh key={idx} position={[x, 0.1, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.09, 0.09, 0.04, 8]} />
              <meshStandardMaterial color="#78350f" flatShading />
            </mesh>
          ))}
          {/* Throwing arm & boulder */}
          <mesh position={[0, 0.28, -0.02]} rotation={[-0.6, 0, 0]} castShadow>
            <boxGeometry args={[0.06, 0.34, 0.05]} />
            <meshStandardMaterial color="#b45309" flatShading />
          </mesh>
          <mesh position={[0, 0.42, -0.14]} castShadow>
            <dodecahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial color="#94a3b8" flatShading roughness={0.9} />
          </mesh>
          {/* Tribe pennant */}
          <mesh position={[0, 0.26, 0.16]} castShadow>
            <boxGeometry args={[0.14, 0.09, 0.03]} />
            <meshStandardMaterial color={bodyColor} flatShading />
          </mesh>
        </group>
      );

    case 'mind_bender':
      return (
        <group>
          {/* Flowing mystic robe */}
          <mesh position={[0, 0.22, 0]} castShadow>
            <coneGeometry args={[0.17, 0.34, 6]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.43, 0]} castShadow>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial color="#f5d0a9" flatShading />
          </mesh>
          {/* Mystic circlet / hood */}
          <mesh position={[0, 0.53, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.13, 0.08, 6]} />
            <meshStandardMaterial color={crestColor} flatShading />
          </mesh>
          {/* Glowing crystal staff */}
          <mesh position={[0.16, 0.28, 0.06]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.48, 5]} />
            <meshStandardMaterial color="#78350f" flatShading />
          </mesh>
          <mesh position={[0.16, 0.55, 0.06]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.8}
              flatShading
            />
          </mesh>
        </group>
      );

    case 'giant':
      return (
        <group scale={1.38}>
          {/* Broad colossus torso */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.28, 0.34, 0.22]} />
            <meshStandardMaterial color={bodyColor} flatShading roughness={0.75} />
          </mesh>
          {/* Shoulders */}
          <mesh position={[-0.19, 0.33, 0]} castShadow>
            <boxGeometry args={[0.11, 0.18, 0.14]} />
            <meshStandardMaterial color="#e7c29e" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0.19, 0.33, 0]} castShadow>
            <boxGeometry args={[0.11, 0.18, 0.14]} />
            <meshStandardMaterial color="#e7c29e" flatShading roughness={0.8} />
          </mesh>
          {/* Head + horned crown */}
          <mesh position={[0, 0.5, 0]} castShadow>
            <boxGeometry args={[0.2, 0.2, 0.2]} />
            <meshStandardMaterial color="#e7c29e" flatShading roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <boxGeometry args={[0.22, 0.08, 0.22]} />
            <meshStandardMaterial color={crestColor} flatShading roughness={0.5} />
          </mesh>
          {/* Massive war club */}
          <mesh position={[0.22, 0.34, 0.08]} rotation={[0.25, 0, -0.18]} castShadow>
            <cylinderGeometry args={[0.065, 0.035, 0.42, 6]} />
            <meshStandardMaterial color="#78350f" flatShading roughness={0.85} />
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
  isOnOcean = false,
  isOnMountain,
  hasDefenseBonus,
  isOwnedByActivePlayer,
  onClick,
  onHover,
}: UnitMeshProps) {
  const rootRef = useRef<Group>(null);
  const figureRef = useRef<Group>(null);

  const isSea = isOnWater || isOnOcean || Boolean(unit.shipType);
  const offsetX = isOnCity ? 0.14 : isOnMountain ? 0.12 : 0;
  const offsetZ = isOnCity ? 0.14 : isOnMountain ? 0.12 : 0;
  const targetX = unit.x - boardCenter + offsetX;
  const targetY = isOnOcean ? 0.17 : isOnWater ? 0.22 : isOnMountain ? 0.48 : 0.3;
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
        {isSea ? (
          <ShipHull shipType={unit.shipType ?? 'raft'} color={bodyColor} />
        ) : (
          <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.17, 0.2, 0.08, 8]} />
            <meshStandardMaterial color="#1e293b" flatShading roughness={0.8} />
          </mesh>
        )}

        <group
          position={[0, isSea ? 0.06 : 0, 0]}
          scale={isSea ? (unit.shipType === 'juggernaut' ? 0.92 : 0.78) : 1}
        >
          <UnitFigure unit={unit} bodyColor={bodyColor} crestColor={crestColor} />
        </group>
      </group>

      {/* Compact HP badge (shield-shaped when unit has terrain/city defense bonus) */}
      <SpriteBadge
        position={[0, unit.type === 'giant' ? 1.15 : 0.88, 0]}
        text={unit.isVeteran ? `★${unit.hp}` : String(unit.hp)}
        shape={hasDefenseBonus ? 'shield' : 'pill'}
        bgColor={
          isAttackTarget ? '#dc2626' : isExhausted ? 'rgba(30, 41, 59, 0.9)' : color
        }
        borderColor={
          isAttackTarget
            ? '#fecaca'
            : unit.isVeteran
              ? '#fbbf24'
              : hasDefenseBonus
                ? '#e2e8f0'
                : isExhausted
                  ? 'rgba(148, 163, 184, 0.5)'
                  : 'rgba(255, 255, 255, 0.5)'
        }
        textColor={unit.isVeteran ? '#fef08a' : isExhausted ? '#cbd5e1' : '#ffffff'}
        compact
      />
    </group>
  );
}
