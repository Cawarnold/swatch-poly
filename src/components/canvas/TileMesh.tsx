import { memo } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { TERRAIN_COLORS } from '../../config/constants';
import type { BorderEdges } from '../../store/selectors';
import type { ResourceType, Tile } from '../../types/game';
import { ImprovementProp } from './props/ImprovementProps';
import {
  CropProp,
  FishProp,
  FruitProp,
  GameAnimalProp,
  StarfishProp,
} from './props/ResourceProps';
import {
  ForestProp,
  MountainProp,
  NeutralVillageProp,
} from './props/TerrainProps';

interface TileMeshProps {
  tile: Tile;
  visibleResource?: ResourceType;
  tileKeyStr: string;
  boardCenter: number;
  isExplored: boolean;
  isSelected: boolean;
  isActionable?: boolean;
  isValidMove: boolean;
  isValidAttack: boolean;
  hasCity: boolean;
  territoryColor?: string;
  borderEdges?: BorderEdges;
  onClick: (x: number, z: number) => void;
  onHover: (key: string | null) => void;
}

const TILE_SLAB_GEO = new THREE.BoxGeometry(0.96, 1, 0.96);
const TILE_CAP_GEO = new THREE.BoxGeometry(0.9, 0.03, 0.9);

function tileHash(x: number, z: number): number {
  return ((x * 73856093) ^ (z * 19349663)) >>> 0;
}

export const TileMesh = memo(function TileMesh({
  tile,
  visibleResource,
  tileKeyStr,
  boardCenter,
  isExplored,
  isSelected,
  isActionable = false,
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
  const isElevatedTarget = tile.hasVillage || hasCity;
  const indicatorY = tile.terrain === 'mountain' ? 0.5 : isElevatedTarget ? topY + 0.12 : topY + 0.055;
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
      {/* Earth / base slab (shared unit box scaled to terrain height) */}
      <mesh
        position={[0, baseHeight / 2, 0]}
        scale={[1, baseHeight, 1]}
        geometry={TILE_SLAB_GEO}
        castShadow
        receiveShadow
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshStandardMaterial
          color={isExplored ? colors.side : '#94a3b8'}
          roughness={0.9}
          flatShading
        />
      </mesh>

      {/* Beveled top cap */}
      <mesh
        position={[0, topY + 0.015, 0]}
        geometry={TILE_CAP_GEO}
        receiveShadow
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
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

      {/* Explored terrain, road, resource & improvement features (unexplored clouds render in CloudLayer) */}
      {isExplored && (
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
            <ImprovementProp
              type={tile.improvement}
              monument={tile.monument}
              isSea={isSea}
            />
          )}
        </>
      )}

      {/* Actionable tile highlight (harvestable resource or affordable city build) */}
      {isExplored && isActionable && !isSelected && !isValidMove && !isValidAttack && (
        <group position={[0, topY + 0.044, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.31, 0.39, 24]} />
            <meshBasicMaterial color="#fde047" transparent opacity={0.85} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.31, 24]} />
            <meshBasicMaterial color="#facc15" transparent opacity={0.16} />
          </mesh>
        </group>
      )}

      {/* Selected resource tile ring */}
      {isExplored && isSelected && (
        <mesh position={[0, topY + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.34, 0.42, 24]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      )}

      {/* Valid movement target indicator */}
      {isExplored && isValidMove && (
        <group position={[indicatorOffset, indicatorY, indicatorOffset]}>
          {isElevatedTarget ? (
            <>
              <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={12}>
                <ringGeometry args={[0.37, 0.44, 24]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} depthTest={false} />
              </mesh>
              <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={15}>
                <circleGeometry args={[0.15, 24]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.8} depthTest={false} />
              </mesh>
              <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={16}>
                <ringGeometry args={[0.17, 0.23, 24]} />
                <meshBasicMaterial color="#e0f2fe" transparent opacity={0.98} depthTest={false} />
              </mesh>
            </>
          ) : (
            <>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.22, 24]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.5} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.25, 0.32, 24]} />
                <meshBasicMaterial color="#e0f2fe" transparent opacity={0.95} />
              </mesh>
            </>
          )}
        </group>
      )}

      {/* Valid attack target indicator */}
      {isExplored && isValidAttack && (
        <group position={[indicatorOffset, indicatorY + 0.01, indicatorOffset]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={isElevatedTarget ? 14 : 0}>
            <circleGeometry args={[0.28, 24]} />
            <meshBasicMaterial
              color="#ef4444"
              transparent
              opacity={0.45}
              depthTest={!isElevatedTarget}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={isElevatedTarget ? 15 : 0}>
            <ringGeometry args={[0.3, 0.39, 24]} />
            <meshBasicMaterial
              color="#fecaca"
              transparent
              opacity={0.95}
              depthTest={!isElevatedTarget}
            />
          </mesh>
        </group>
      )}
    </group>
  );
});
