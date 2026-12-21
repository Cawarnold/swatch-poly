import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TERRAIN_COLORS } from '../../../config/constants';
import type { Tile } from '../../../types/game';

const CLOUD_GEO_MAIN = new THREE.DodecahedronGeometry(0.34, 0);
const CLOUD_GEO_LEFT = new THREE.DodecahedronGeometry(0.24, 0);
const CLOUD_GEO_RIGHT = new THREE.DodecahedronGeometry(0.25, 0);

const CLOUD_MAT_MAIN = new THREE.MeshStandardMaterial({
  color: '#e8f1f8',
  flatShading: true,
  roughness: 0.95,
});
const CLOUD_MAT_LEFT = new THREE.MeshStandardMaterial({
  color: '#dce8f2',
  flatShading: true,
  roughness: 0.95,
});
const CLOUD_MAT_RIGHT = new THREE.MeshStandardMaterial({
  color: '#f2f7fb',
  flatShading: true,
  roughness: 0.95,
});

function tileHash(x: number, z: number): number {
  return ((x * 73856093) ^ (z * 19349663)) >>> 0;
}

/**
 * Renders all unexplored cloud clusters driven by a single shared useFrame
 * and shared Three.js geometries/materials instead of 100+ per-tile frame loops.
 */
export const CloudLayer = memo(function CloudLayer({
  unexploredTiles,
  boardCenter,
}: {
  unexploredTiles: Tile[];
  boardCenter: number;
}) {
  const layerRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!layerRef.current) return;
    layerRef.current.position.y = Math.sin(clock.elapsedTime * 1.1) * 0.032;
  });

  if (unexploredTiles.length === 0) return null;

  return (
    <group ref={layerRef}>
      {unexploredTiles.map((tile) => {
        const hash = tileHash(tile.x, tile.z);
        const yOffset = 0.42 + ((hash % 7) - 3) * 0.008;
        const rotY = ((hash % 6) * Math.PI) / 3;
        return (
          <group
            key={`${tile.x},${tile.z}`}
            position={[tile.x - boardCenter, yOffset, tile.z - boardCenter]}
            rotation={[0, rotY, 0]}
          >
            <mesh
              position={[0, 0.05, 0]}
              geometry={CLOUD_GEO_MAIN}
              material={CLOUD_MAT_MAIN}
              castShadow
              receiveShadow
            />
            <mesh
              position={[-0.22, -0.02, 0.14]}
              geometry={CLOUD_GEO_LEFT}
              material={CLOUD_MAT_LEFT}
              castShadow
              receiveShadow
            />
            <mesh
              position={[0.21, -0.01, -0.13]}
              geometry={CLOUD_GEO_RIGHT}
              material={CLOUD_MAT_RIGHT}
              castShadow
              receiveShadow
            />
          </group>
        );
      })}
    </group>
  );
});

export function ForestProp({ seed }: { seed: number }) {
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

export function MountainProp({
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
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.14, 0.16, 0.09]} />
            <meshStandardMaterial color="#0f172a" roughness={0.95} />
          </mesh>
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

export function NeutralVillageProp() {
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

