import { useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import { TERRAIN_COLORS } from '../../config/constants';
import type { ImprovementType, ResourceType, Tile } from '../../types/game';

export interface BorderEdges {
  n: boolean;
  s: boolean;
  e: boolean;
  w: boolean;
}

interface TileMeshProps {
  tile: Tile;
  visibleResource?: ResourceType;
  tileKeyStr: string;
  boardCenter: number;
  isExplored: boolean;
  isHovered: boolean;
  isSelected: boolean;
  isValidMove: boolean;
  isValidAttack: boolean;
  hasCity: boolean;
  territoryColor?: string;
  borderEdges?: BorderEdges;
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

function MountainProp({
  seed,
  hasOre,
  hasMine,
}: {
  seed: number;
  hasOre: boolean;
  hasMine: boolean;
}) {
  const rotY = ((seed % 4) * Math.PI) / 2;
  return (
    <group position={[0, 0.24, 0]}>
      {/* Main peak nudged slightly back-left so units stand comfortably ~1/3 up the front slope */}
      <group position={[-0.08, 0, -0.08]} rotation={[0, rotY, 0]}>
        <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
          <coneGeometry args={[0.33, 0.64, 5]} />
          <meshStandardMaterial color={TERRAIN_COLORS.mountain.top} flatShading roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.54, 0]} castShadow>
          <coneGeometry args={[0.125, 0.23, 5]} />
          <meshStandardMaterial color={TERRAIN_COLORS.mountain.accent} flatShading roughness={0.7} />
        </mesh>
      </group>

      {/* Rocky front-right ledge (~1/3 up the mountain) where units stand */}
      <mesh position={[0.12, 0.12, 0.12]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.3, 0.24, 6]} />
        <meshStandardMaterial color="#78828a" flatShading roughness={0.92} />
      </mesh>

      {/* Gleaming small gold bar ingots embedded visibly in unmined Ore mountains */}
      {hasOre && !hasMine && (
        <group position={[0.04, 0.24, 0.12]}>
          <mesh position={[-0.14, 0.04, 0.08]} rotation={[0.18, 0.45, -0.2]} castShadow>
            <boxGeometry args={[0.13, 0.055, 0.065]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#b45309"
              emissiveIntensity={0.35}
              metalness={0.65}
              roughness={0.25}
              flatShading
            />
          </mesh>
          <mesh position={[0.09, 0.02, 0.1]} rotation={[-0.12, -0.55, 0.15]} castShadow>
            <boxGeometry args={[0.12, 0.05, 0.06]} />
            <meshStandardMaterial
              color="#fcd34d"
              emissive="#b45309"
              emissiveIntensity={0.35}
              metalness={0.65}
              roughness={0.25}
              flatShading
            />
          </mesh>
          <mesh position={[-0.03, 0.12, -0.04]} rotation={[0.25, 0.2, 0.18]} castShadow>
            <boxGeometry args={[0.11, 0.05, 0.058]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#92400e"
              emissiveIntensity={0.35}
              metalness={0.65}
              roughness={0.25}
              flatShading
            />
          </mesh>
        </group>
      )}

      {/* Built Mine: timber portal, dark tunnel & ore cart on mountain face */}
      {hasMine && (
        <group position={[-0.18, 0.1, 0.22]} rotation={[0, 0.35, 0]}>
          {/* Dark mine tunnel opening */}
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.14, 0.16, 0.09]} />
            <meshStandardMaterial color="#0f172a" roughness={0.95} />
          </mesh>
          {/* Timber posts & lintel */}
          <mesh position={[-0.08, 0.08, 0.03]} castShadow>
            <boxGeometry args={[0.035, 0.18, 0.04]} />
            <meshStandardMaterial color="#78350f" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0.08, 0.08, 0.03]} castShadow>
            <boxGeometry args={[0.035, 0.18, 0.04]} />
            <meshStandardMaterial color="#78350f" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.18, 0.03]} castShadow>
            <boxGeometry args={[0.21, 0.04, 0.06]} />
            <meshStandardMaterial color="#92400e" flatShading roughness={0.85} />
          </mesh>
          {/* Ore cart filled with gold */}
          <mesh position={[0.02, 0.04, 0.14]} castShadow>
            <boxGeometry args={[0.1, 0.07, 0.1]} />
            <meshStandardMaterial color="#475569" metalness={0.3} roughness={0.6} />
          </mesh>
          <mesh position={[0.02, 0.09, 0.14]}>
            <octahedronGeometry args={[0.045, 0]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.5} roughness={0.3} flatShading />
          </mesh>
        </group>
      )}
    </group>
  );
}

function FruitProp() {
  return (
    <group position={[0, 0.27, 0]}>
      <mesh position={[0, 0.08, 0]} castShadow>
        <dodecahedronGeometry args={[0.15, 0]} />
        <meshStandardMaterial color="#2d6a4f" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0.13, 0.06, 0.09]} castShadow>
        <dodecahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial color="#40916c" flatShading roughness={0.85} />
      </mesh>
      {/* Bright berries */}
      {[
        [-0.06, 0.17, 0.07],
        [0.06, 0.18, -0.05],
        [0.14, 0.13, 0.11],
        [-0.08, 0.11, -0.09],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <octahedronGeometry args={[0.04, 0]} />
          <meshStandardMaterial color="#f43f5e" flatShading roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function GameAnimalProp() {
  return (
    <group position={[0.2, 0.27, 0.18]} rotation={[0, -0.6, 0]}>
      {/* Stylized low-poly stag/boar */}
      <mesh position={[0, 0.11, 0]} castShadow>
        <boxGeometry args={[0.12, 0.1, 0.2]} />
        <meshStandardMaterial color="#b45309" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.19, 0.09]} castShadow>
        <boxGeometry args={[0.08, 0.08, 0.09]} />
        <meshStandardMaterial color="#92400e" flatShading roughness={0.85} />
      </mesh>
      {/* Tiny antlers */}
      <mesh position={[-0.03, 0.25, 0.1]}>
        <boxGeometry args={[0.02, 0.07, 0.02]} />
        <meshStandardMaterial color="#fef3c7" flatShading />
      </mesh>
      <mesh position={[0.03, 0.25, 0.1]}>
        <boxGeometry args={[0.02, 0.07, 0.02]} />
        <meshStandardMaterial color="#fef3c7" flatShading />
      </mesh>
    </group>
  );
}

function CropProp() {
  return (
    <group position={[0, 0.27, 0]}>
      {[
        [-0.14, 0, -0.1],
        [0.12, 0, -0.12],
        [-0.08, 0, 0.14],
        [0.14, 0, 0.1],
        [0, 0, 0],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y + 0.09, z]} castShadow>
          <coneGeometry args={[0.055, 0.18, 4]} />
          <meshStandardMaterial color="#eab308" flatShading roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function FishProp() {
  return (
    <group position={[0, 0.21, 0]}>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.14, 0.2, 16]} />
        <meshBasicMaterial color="#bae6fd" transparent opacity={0.65} />
      </mesh>
      <mesh position={[-0.06, 0.04, 0.02]} rotation={[0, 0.4, 0.25]} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.06]} />
        <meshStandardMaterial color="#e0f2fe" flatShading roughness={0.35} />
      </mesh>
      <mesh position={[0.08, 0.03, -0.06]} rotation={[0, -0.6, -0.2]} castShadow>
        <boxGeometry args={[0.11, 0.04, 0.05]} />
        <meshStandardMaterial color="#93c5fd" flatShading roughness={0.35} />
      </mesh>
    </group>
  );
}

function StarfishProp() {
  const arms = [0, 1, 2, 3, 4];
  return (
    <group position={[0, 0.155, 0]}>
      {/* Gentle ocean shimmer ring */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.26, 20]} />
        <meshBasicMaterial color="#7dd3fc" transparent opacity={0.55} />
      </mesh>
      {/* Center body */}
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.09, 0.05, 5]} />
        <meshStandardMaterial
          color="#fb7185"
          emissive="#be123c"
          emissiveIntensity={0.25}
          flatShading
          roughness={0.45}
        />
      </mesh>
      {/* 5 low-poly starfish arms */}
      {arms.map((i) => {
        const angle = (i * Math.PI * 2) / 5;
        return (
          <group key={i} rotation={[0, angle, 0]}>
            <mesh position={[0, 0.025, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <coneGeometry args={[0.048, 0.18, 4]} />
              <meshStandardMaterial
                color="#f97316"
                emissive="#c2410c"
                emissiveIntensity={0.25}
                flatShading
                roughness={0.45}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function ImprovementProp({ type, isSea }: { type: ImprovementType; isSea: boolean }) {
  switch (type) {
    case 'port':
      return (
        <group position={[0, 0.18, 0]}>
          {/* Four wooden pilings descending into shallow water */}
          {[
            [-0.24, -0.24],
            [0.24, -0.24],
            [-0.24, 0.24],
            [0.24, 0.24],
          ].map(([x, z], idx) => (
            <mesh key={idx} position={[x, 0.02, z]} castShadow>
              <cylinderGeometry args={[0.035, 0.04, 0.16, 6]} />
              <meshStandardMaterial color="#5c3a1e" flatShading roughness={0.9} />
            </mesh>
          ))}
          {/* Main timber pier deck */}
          <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 0.05, 0.62]} />
            <meshStandardMaterial color="#a16207" flatShading roughness={0.85} />
          </mesh>
          {/* Plank strips */}
          {[-0.2, 0, 0.2].map((z, idx) => (
            <mesh key={idx} position={[0, 0.12, z]}>
              <boxGeometry args={[0.58, 0.015, 0.12]} />
              <meshStandardMaterial color="#b45309" flatShading roughness={0.85} />
            </mesh>
          ))}
          {/* Harbor beacon post + warm lantern */}
          <mesh position={[-0.24, 0.22, -0.24]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 0.26, 5]} />
            <meshStandardMaterial color="#78350f" flatShading />
          </mesh>
          <mesh position={[-0.24, 0.36, -0.24]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#f59e0b"
              emissiveIntensity={0.85}
              flatShading
            />
          </mesh>
          {/* Mooring crate */}
          <mesh position={[0.18, 0.16, -0.18]} castShadow>
            <boxGeometry args={[0.14, 0.1, 0.14]} />
            <meshStandardMaterial color="#d97706" flatShading roughness={0.85} />
          </mesh>
        </group>
      );
    case 'farm':
      return (
        <group position={[0, 0.27, 0]}>
          <mesh position={[0, 0.02, 0]} receiveShadow>
            <boxGeometry args={[0.72, 0.04, 0.72]} />
            <meshStandardMaterial color="#78350f" flatShading roughness={0.95} />
          </mesh>
          {[-0.2, 0, 0.2].map((z, i) => (
            <mesh key={i} position={[0, 0.09, z]} castShadow>
              <boxGeometry args={[0.62, 0.1, 0.1]} />
              <meshStandardMaterial color="#facc15" flatShading roughness={0.85} />
            </mesh>
          ))}
        </group>
      );

    case 'lumber_hut':
      return (
        <group position={[0.18, 0.27, 0.18]}>
          <mesh position={[0, 0.09, 0]} castShadow>
            <boxGeometry args={[0.24, 0.18, 0.22]} />
            <meshStandardMaterial color="#92400e" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.23, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.2, 0.14, 4]} />
            <meshStandardMaterial color="#b45309" flatShading roughness={0.85} />
          </mesh>
        </group>
      );

    case 'sawmill':
      return (
        <group position={[0, 0.27, 0]}>
          <mesh position={[-0.08, 0.12, 0]} castShadow>
            <boxGeometry args={[0.34, 0.24, 0.28]} />
            <meshStandardMaterial color="#a16207" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[-0.08, 0.29, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.28, 0.16, 4]} />
            <meshStandardMaterial color="#713f12" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0.2, 0.14, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.14, 0.14, 0.04, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      );

    case 'windmill':
      return (
        <group position={[0, 0.27, 0]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.2, 0.48, 6]} />
            <meshStandardMaterial color="#f5f5f4" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.53, 0]} castShadow>
            <coneGeometry args={[0.16, 0.14, 6]} />
            <meshStandardMaterial color="#b91c1c" flatShading roughness={0.75} />
          </mesh>
          <group position={[0, 0.42, 0.16]} rotation={[0, 0, 0.45]}>
            <mesh castShadow>
              <boxGeometry args={[0.52, 0.07, 0.025]} />
              <meshStandardMaterial color="#fef3c7" flatShading />
            </mesh>
            <mesh castShadow>
              <boxGeometry args={[0.07, 0.52, 0.025]} />
              <meshStandardMaterial color="#fef3c7" flatShading />
            </mesh>
          </group>
        </group>
      );

    case 'forge':
      return (
        <group position={[0, 0.27, 0]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[0.42, 0.28, 0.36]} />
            <meshStandardMaterial color="#57534e" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[-0.12, 0.36, -0.06]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 0.24, 6]} />
            <meshStandardMaterial color="#44403c" flatShading />
          </mesh>
          <mesh position={[0.08, 0.12, 0.19]}>
            <boxGeometry args={[0.16, 0.12, 0.03]} />
            <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.8} />
          </mesh>
        </group>
      );

    case 'market':
      return (
        <group position={[0, 0.27, 0]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[0.46, 0.14, 0.36]} />
            <meshStandardMaterial color="#d6d3d1" flatShading />
          </mesh>
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.52, 0.06, 0.42]} />
            <meshStandardMaterial color="#ef4444" flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.275, 0]}>
            <boxGeometry args={[0.18, 0.02, 0.43]} />
            <meshStandardMaterial color="#fef08a" flatShading />
          </mesh>
        </group>
      );

    case 'temple':
      return (
        <group position={[0, isSea ? 0.18 : 0.27, 0]}>
          <mesh position={[0, 0.06, 0]} castShadow>
            <boxGeometry args={[0.54, 0.12, 0.54]} />
            <meshStandardMaterial color="#e2e8f0" flatShading />
          </mesh>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.38, 0.12, 0.38]} />
            <meshStandardMaterial color="#f8fafc" flatShading />
          </mesh>
          <mesh position={[0, 0.3, 0]} castShadow>
            <boxGeometry args={[0.2, 0.12, 0.2]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.4} roughness={0.4} flatShading />
          </mesh>
        </group>
      );

    case 'mine':
    default:
      return null; // Mine renders directly inside MountainProp
  }
}

function NeutralVillageProp() {
  return (
    <group position={[0, 0.27, 0]}>
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <cylinderGeometry args={[0.36, 0.38, 0.03, 8]} />
        <meshStandardMaterial color="#c2a378" flatShading roughness={0.95} />
      </mesh>
      {[
        { pos: [-0.14, 0, -0.1] as [number, number, number], s: 1 },
        { pos: [0.16, 0, -0.06] as [number, number, number], s: 0.85 },
        { pos: [-0.02, 0, 0.16] as [number, number, number], s: 0.9 },
      ].map((hut, i) => (
        <group key={i} position={hut.pos} scale={hut.s}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.1, 0.14, 6]} />
            <meshStandardMaterial color="#ede0d4" flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow>
            <coneGeometry args={[0.125, 0.13, 6]} />
            <meshStandardMaterial color="#b08968" flatShading roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function TileMesh({
  tile,
  visibleResource,
  tileKeyStr,
  boardCenter,
  isExplored,
  isHovered,
  isSelected,
  isValidMove,
  isValidAttack,
  hasCity,
  territoryColor,
  borderEdges,
  onClick,
  onHover,
}: TileMeshProps) {
  const worldX = tile.x - boardCenter;
  const worldZ = tile.z - boardCenter;
  const hash = tileHash(tile.x, tile.z);
  const colors = TERRAIN_COLORS[tile.terrain];
  const isOcean = tile.terrain === 'ocean';
  const isWater = tile.terrain === 'water';
  const isSea = isWater || isOcean;

  const baseHeight = isExplored ? (isOcean ? 0.11 : isWater ? 0.16 : 0.24) : 0.2;
  const topY = baseHeight;
  const indicatorY = tile.terrain === 'mountain' ? 0.50 : topY + 0.055;
  const indicatorOffset = tile.terrain === 'mountain' ? 0.12 : 0;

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
          roughness={isSea ? 0.32 : 0.85}
          metalness={isSea ? 0.12 : 0}
          flatShading
        />
      </mesh>

      {/* Territory outer border trim */}
      {isExplored && territoryColor && borderEdges && (
        <group position={[0, topY + 0.038, 0]}>
          {borderEdges.n && (
            <mesh position={[0, 0, -0.44]}>
              <boxGeometry args={[0.92, 0.025, 0.05]} />
              <meshBasicMaterial color={territoryColor} />
            </mesh>
          )}
          {borderEdges.s && (
            <mesh position={[0, 0, 0.44]}>
              <boxGeometry args={[0.92, 0.025, 0.05]} />
              <meshBasicMaterial color={territoryColor} />
            </mesh>
          )}
          {borderEdges.w && (
            <mesh position={[-0.44, 0, 0]}>
              <boxGeometry args={[0.05, 0.025, 0.92]} />
              <meshBasicMaterial color={territoryColor} />
            </mesh>
          )}
          {borderEdges.e && (
            <mesh position={[0.44, 0, 0]}>
              <boxGeometry args={[0.05, 0.025, 0.92]} />
              <meshBasicMaterial color={territoryColor} />
            </mesh>
          )}
        </group>
      )}

      {/* Unexplored clouds vs Explored terrain, road, resource & improvement features */}
      {!isExplored ? (
        <CloudCover seed={hash} />
      ) : (
        <>
          {tile.hasRoad && (
            <mesh position={[0, topY + 0.036, 0]} receiveShadow>
              <cylinderGeometry args={[0.16, 0.18, 0.02, 8]} />
              <meshStandardMaterial color="#94a3b8" flatShading roughness={0.95} />
            </mesh>
          )}
          {tile.terrain === 'forest' && !hasCity && <ForestProp seed={hash} />}
          {tile.terrain === 'mountain' && (
            <MountainProp
              seed={hash}
              hasOre={visibleResource === 'ore'}
              hasMine={tile.improvement === 'mine'}
            />
          )}
          {tile.hasVillage && !hasCity && <NeutralVillageProp />}
          {visibleResource === 'fruit' && !hasCity && !tile.hasVillage && <FruitProp />}
          {visibleResource === 'game' && !hasCity && !tile.hasVillage && <GameAnimalProp />}
          {visibleResource === 'crop' && !hasCity && !tile.hasVillage && <CropProp />}
          {visibleResource === 'fish' && !hasCity && <FishProp />}
          {visibleResource === 'starfish' && !hasCity && <StarfishProp />}
          {tile.improvement && tile.improvement !== 'mine' && !hasCity && (
            <ImprovementProp type={tile.improvement} isSea={isSea} />
          )}
        </>
      )}

      {/* Hover highlight */}
      {isExplored && isHovered && (
        <mesh position={[0, topY + 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.37, 0.44, 4]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.65} />
        </mesh>
      )}

      {/* Selected resource tile ring */}
      {isExplored && isSelected && (
        <mesh position={[0, topY + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.34, 0.42, 24]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      )}

      {/* Valid movement target indicator (sits on mountain ledge when on mountain) */}
      {isExplored && isValidMove && (
        <group position={[indicatorOffset, indicatorY, indicatorOffset]}>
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

      {/* Valid attack target indicator */}
      {isExplored && isValidAttack && (
        <group position={[indicatorOffset, indicatorY + 0.01, indicatorOffset]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.28, 24]} />
            <meshBasicMaterial color="#ef4444" transparent opacity={0.45} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.3, 0.39, 24]} />
            <meshBasicMaterial color="#fecaca" transparent opacity={0.95} />
          </mesh>
        </group>
      )}
    </group>
  );
}
