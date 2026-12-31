import { memo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import type { UnitReadiness } from '../../store/selectors';
import type { Unit } from '../../types/game';
import { ShipHull } from './props/ShipHull';
import { UnitFigure } from './props/UnitFigure';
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
  canCapture?: boolean;
  readiness: UnitReadiness;
  onClick: (x: number, z: number) => void;
  onHover: (key: string | null) => void;
}

export const UnitMesh = memo(function UnitMesh({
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
  canCapture = false,
  readiness,
  onClick,
  onHover,
}: UnitMeshProps) {
  const rootRef = useRef<Group>(null);
  const figureRef = useRef<Group>(null);
  const ringRef = useRef<Mesh>(null);
  const captureBadgeRef = useRef<Group>(null);

  const isSea = isOnWater || isOnOcean || Boolean(unit.shipType) || unit.type === 'pirate';
  const hasShipHull = Boolean(unit.shipType);
  const offsetX = isOnCity ? 0.14 : isOnMountain ? 0.12 : 0;
  const offsetZ = isOnCity ? 0.14 : isOnMountain ? 0.12 : 0;
  const targetX = unit.x - boardCenter + offsetX;
  const targetY = isOnOcean ? 0.17 : isOnWater ? 0.22 : isOnMountain ? 0.48 : 0.3;
  const targetZ = unit.z - boardCenter + offsetZ;

  // Initial position captured once so subsequent tile changes glide smoothly
  const initialPos = useRef<[number, number, number]>([targetX, targetY, targetZ]);

  const isExhausted = readiness === 'done';
  const isActionReady = readiness === 'action-ready';
  const isMoveReady = readiness === 'ready';
  const canStillAct = isMoveReady || isActionReady;

  const hpBadgeY = unit.type === 'giant' ? 1.02 : 0.76;
  const captureBadgeY = unit.type === 'giant' ? 1.24 : 0.98;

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

    if (ringRef.current) {
      if (isActionReady && !isSelected && !isAttackTarget) {
        const pulse = 1 + Math.sin(clock.elapsedTime * 6) * 0.12;
        ringRef.current.scale.set(pulse, pulse, 1);
      } else {
        ringRef.current.scale.set(1, 1, 1);
      }
    }

    if (captureBadgeRef.current) {
      captureBadgeRef.current.position.y =
        captureBadgeY + Math.sin(clock.elapsedTime * 5.5) * 0.04;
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

  const ringColor = isAttackTarget
    ? '#ef4444'
    : isSelected
      ? '#38bdf8'
      : isActionReady
        ? '#fb923c'
        : isMoveReady
          ? '#f8fafc'
          : '#475569';

  return (
    <group
      ref={rootRef}
      position={initialPos.current}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* Color-coded readiness / selection / attack-target ground ring */}
      <mesh ref={ringRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[isActionReady ? 0.21 : 0.2, isActionReady ? 0.29 : 0.26, 24]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={
            isSelected || isAttackTarget || isActionReady
              ? 1
              : canStillAct
                ? 0.88
                : 0.4
          }
        />
      </mesh>

      <group ref={figureRef}>
        {hasShipHull ? (
          <ShipHull
            shipType={unit.shipType!}
            color={bodyColor}
            isHidden={Boolean(unit.isHidden)}
          />
        ) : !isSea ? (
          <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.17, 0.2, 0.08, 8]} />
            <meshStandardMaterial color="#1e293b" flatShading roughness={0.8} />
          </mesh>
        ) : null}

        <group
          position={[0, hasShipHull ? 0.06 : 0, 0]}
          scale={hasShipHull ? (unit.shipType === 'juggernaut' ? 0.92 : 0.78) : 1}
        >
          <UnitFigure
            unitType={unit.type}
            bodyColor={bodyColor}
            crestColor={crestColor}
            isHidden={Boolean(unit.isHidden)}
          />
        </group>
      </group>

      {/* Compact half-size HP badge (shield-shaped when unit has defense bonus) */}
      <SpriteBadge
        position={[0, hpBadgeY, 0]}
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
                  : 'rgba(255, 255, 255, 0.55)'
        }
        textColor={unit.isVeteran ? '#fef08a' : isExhausted ? '#cbd5e1' : '#ffffff'}
        scale={0.54}
        compact
      />

      {/* Floating exclamation badge when unit can capture a village or city */}
      {canCapture && (
        <group ref={captureBadgeRef} position={[0, captureBadgeY, 0]}>
          <SpriteBadge
            position={[0, 0, 0]}
            text="!"
            bgColor="#f59e0b"
            borderColor="#fef08a"
            textColor="#0f172a"
            scale={0.62}
            compact
          />
        </group>
      )}
    </group>
  );
});
