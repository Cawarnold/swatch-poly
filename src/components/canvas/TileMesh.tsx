import { useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import { TERRAIN_COLORS } from '../../config/constants';
import type { Tile } from '../../types/game';

interface TileMeshProps {
  tile: Tile;
  tileKeyStr: string;
  boardCenter: number;
  isExplored: boolean;
  isHovered: boolean;
  isValidMove: boolean;
  hasCity: boolean;
  onClick: (x: number, z: number) => void;
  onHover: (key: string | null) => void;
}

function tileHash(x: number, z: number): number {
  return ((x * 73856093) ^ (z * 19349663)) >>> 0;
}

function CloudCover({ seed }: { seed: number }) {
  const groupRef = useRef<Group>(null);
  const phase = (seed % 100) * 0.0628;

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.position.y = 0.42 + Math.sin(clock.elapsedTime * 1.1 + phase) * 0.035;
  });

  return (
    <group ref={groupRef} position={[0, 0.42, 0]}>
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.34, 0]} />
        <meshStandardMaterial color="#e8f1f8" flatShading roughness={0.95} />
      </mesh>
      <mesh position={[-0.22, -0.02, 0.14]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#dce8f2" flatShading roughness={0.95} />
      </mesh>
      <mesh position={[0.21, -0.01, -0.13]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.25, 0]} />
        <meshStandardMaterial color="#f2f7fb" flatShading roughness={0.95} />
      </mesh>
    </group>
  );
}

function ForestProp({ seed }: { seed: number }) {
  const rotY = ((seed % 360) * Math.PI) / 180;
  return (
    <group position={[0, 0.24, 0]} rotation={[0, rotY, 0]}>
      {[
        { pos: [-0.2, 0, -0.14] as [number, number, number], scale: 0.95 },
        { pos: [0.18, 0, -0.08] as [number, number, number], scale: 0.8 },
        { pos: [-0.02, 0, 0.2] as [number, number, number], scale: 0.88 },
      ].map((tree, idx) => (
        <group key={idx} position={tree.pos} scale={tree.scale}>
          <mesh position={[0, 0.09, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.045, 0.18, 5]} />
            <meshStandardMaterial color="#6b4423" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <coneGeometry args={[0.15, 0.34, 6]} />
            <meshStandardMaterial color={TERRAIN_COLORS.forest.accent} flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.44, 0]} castShadow>
            <coneGeometry args={[0.11, 0.24, 6]} />
            <meshStandardMaterial color="#3b823e" flatShading roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function MountainProp({ seed }: { seed: number }) {
  const rotY = ((seed % 360) * Math.PI) / 180;
  return (
    <group position={[0, 0.24, 0]} rotation={[0, rotY, 0]}>
      {/* Main peak */}
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.38, 0.64, 5]} />
        <meshStandardMaterial color={TERRAIN_COLORS.mountain.top} flatShading roughness={0.9} />
      </mesh>
      {/* Snow cap */}
      <mesh position={[0, 0.54, 0]} castShadow>
        <coneGeometry args={[0.14, 0.23, 5]} />
        <meshStandardMaterial color={TERRAIN_COLORS.mountain.accent} flatShading roughness={0.7} />
      </mesh>
      {/* Secondary shoulder */}
      <mesh position={[0.2, 0.18, 0.14]} castShadow receiveShadow>
        <coneGeometry args={[0.2, 0.36, 5]} />
        <meshStandardMaterial color="#78828a" flatShading roughness={0.92} />
      </mesh>
    </group>
  );
}

export function TileMesh({
  tile,
  tileKeyStr,
  boardCenter,
  isExplored,
  isHovered,
  isValidMove,
  hasCity,
  onClick,
  onHover,
}: TileMeshProps) {
  const worldX = tile.x - boardCenter;
  const worldZ = tile.z - boardCenter;
  const hash = tileHash(tile.x, tile.z);
  const colors = TERRAIN_COLORS[tile.terrain];
  const isWater = tile.terrain === 'water';

  const baseHeight = isExplored ? (isWater ? 0.16 : 0.24) : 0.2;
  const topY = baseHeight;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onClick(tile.x, tile.z);
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(tileKeyStr);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(null);
  };

  return (
    <group position={[worldX, 0, worldZ]}>
      {/* Earth / base slab */}
      <mesh
        position={[0, baseHeight / 2, 0]}
        castShadow
        receiveShadow
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <boxGeometry args={[0.96, baseHeight, 0.96]} />
        <meshStandardMaterial
          color={isExplored ? colors.side : '#94a3b8'}
          roughness={0.9}
          flatShading
        />
      </mesh>

      {/* Beveled top cap */}
      <mesh
        position={[0, topY + 0.015, 0]}
        receiveShadow
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <boxGeometry args={[0.9, 0.03, 0.9]} />
        <meshStandardMaterial
          color={isExplored ? colors.top : '#cbd5e1'}
          roughness={isWater ? 0.35 : 0.85}
          metalness={isWater ? 0.1 : 0}
          flatShading
        />
      </mesh>

      {/* Unexplored clouds vs Explored terrain features */}
      {!isExplored ? (
        <CloudCover seed={hash} />
      ) : (
        <>
          {tile.terrain === 'forest' && !hasCity && <ForestProp seed={hash} />}
          {tile.terrain === 'mountain' && <MountainProp seed={hash} />}
        </>
      )}

      {/* Hover highlight */}
      {isExplored && isHovered && (
        <mesh position={[0, topY + 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.37, 0.44, 4]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.65} />
        </mesh>
      )}

      {/* Valid movement target indicator */}
      {isExplored && isValidMove && (
        <group position={[0, topY + 0.055, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.22, 24]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.5} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.25, 0.32, 24]} />
            <meshBasicMaterial color="#e0f2fe" transparent opacity={0.95} />
          </mesh>
        </group>
      )}
    </group>
  );
}
