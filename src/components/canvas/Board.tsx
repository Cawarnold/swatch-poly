import { useMemo } from 'react';
import * as THREE from 'three';
import { selectBoardProjection, type PortSeaRoute } from '../../store/selectors';
import { useGameStore } from '../../store/useGameStore';
import { CityMesh } from './CityMesh';
import { HoverHighlight } from './HoverHighlight';
import { CloudLayer } from './props/TerrainProps';
import { TileMesh } from './TileMesh';
import { UnitMesh } from './UnitMesh';

const NOOP_RAYCAST = () => {};
const SEA_DASH_GEO = new THREE.BoxGeometry(0.055, 0.012, 0.16);
const SEA_DASH_MAT = new THREE.MeshBasicMaterial({
  color: '#bae6fd',
  transparent: true,
  opacity: 0.48,
});

function SeaRouteLines({
  routes,
  boardCenter,
}: {
  routes: PortSeaRoute[];
  boardCenter: number;
}) {
  if (routes.length === 0) return null;

  return (
    <group>
      {routes.map((route) => {
        const dashes: Array<{ x: number; z: number; rotY: number; key: string }> = [];
        for (let i = 0; i < route.path.length - 1; i++) {
          const a = route.path[i];
          const b = route.path[i + 1];
          const ax = a.x - boardCenter;
          const az = a.z - boardCenter;
          const bx = b.x - boardCenter;
          const bz = b.z - boardCenter;
          const dx = bx - ax;
          const dz = bz - az;
          const rotY = Math.atan2(dx, dz);
          const steps = 3;
          for (let s = 0; s < steps; s++) {
            const t = (s + 0.5) / steps;
            dashes.push({
              x: ax + dx * t,
              z: az + dz * t,
              rotY,
              key: `${route.fromKey}-${route.toKey}-${i}-${s}`,
            });
          }
        }

        return (
          <group key={`${route.fromKey}-${route.toKey}`}>
            {dashes.map((d) => (
              <mesh
                key={d.key}
                position={[d.x, 0.205, d.z]}
                rotation={[0, d.rotY, 0]}
                geometry={SEA_DASH_GEO}
                material={SEA_DASH_MAT}
                raycast={NOOP_RAYCAST}
              />
            ))}
          </group>
        );
      })}
    </group>
  );
}

export function Board() {
  const game = useGameStore((s) => s.game);
  const viewingPlayerId = useGameStore((s) => s.ui.viewingPlayerId);
  const selectedUnitId = useGameStore((s) => s.ui.selectedUnitId);
  const selectedCityId = useGameStore((s) => s.ui.selectedCityId);
  const selectedTileKey = useGameStore((s) => s.ui.selectedTileKey);
  const validMoveKeys = useGameStore((s) => s.ui.validMoveKeys);
  const validAttackKeys = useGameStore((s) => s.ui.validAttackKeys);
  const clickTile = useGameStore((s) => s.clickTile);
  const setHoveredTile = useGameStore((s) => s.setHoveredTile);

  const boardCenter = (game.mapSize - 1) / 2;
  const viewingPlayer = game.players[viewingPlayerId];
  const explored = viewingPlayer.exploredTiles;

  const validMoveSet = useMemo(() => new Set(validMoveKeys), [validMoveKeys]);
  const validAttackSet = useMemo(() => new Set(validAttackKeys), [validAttackKeys]);

  const projection = useMemo(
    () => selectBoardProjection(game, viewingPlayerId),
    [game, viewingPlayerId],
  );

  const unexploredTiles = useMemo(
    () => Object.entries(game.tiles).filter(([key]) => !explored[key]).map(([, tile]) => tile),
    [game.tiles, explored],
  );

  return (
    <group>
      {/* Floating bedrock plinth under the island */}
      <mesh position={[0, -0.28, 0]} receiveShadow>
        <boxGeometry args={[game.mapSize + 0.35, 0.56, game.mapSize + 0.35]} />
        <meshStandardMaterial color="#1e293b" roughness={0.95} flatShading />
      </mesh>

      {/* Grid Tiles */}
      {Object.entries(game.tiles).map(([key, tile]) => (
        <TileMesh
          key={key}
          tile={tile}
          visibleResource={projection.visibleResourceByKey.get(key)}
          tileKeyStr={key}
          boardCenter={boardCenter}
          isExplored={Boolean(explored[key])}
          isSelected={selectedTileKey === key}
          isActionable={projection.actionableTileKeys.has(key)}
          isValidMove={validMoveSet.has(key)}
          isValidAttack={validAttackSet.has(key)}
          hasCity={projection.cityCoordSet.has(key)}
          territoryColor={projection.territoryColorByKey.get(key)}
          borderEdges={projection.borderEdgesByKey.get(key)}
          onClick={clickTile}
          onHover={setHoveredTile}
        />
      ))}

      {/* Faint dashed waterway lines between Ports linked over shallow water */}
      <SeaRouteLines routes={projection.connectedPortRoutes} boardCenter={boardCenter} />

      {/* Unified cloud cover layer (single useFrame & shared geometries) */}
      <CloudLayer unexploredTiles={unexploredTiles} boardCenter={boardCenter} />

      {/* Isolated pointer hover ring (no Board re-renders on hover) */}
      <HoverHighlight />

      {/* Cities (only shown on explored tiles) */}
      {Object.values(game.cities).map((city) => {
        const meta = projection.cityMetaById.get(city.id);
        if (!meta || !explored[meta.tileKeyStr]) return null;
        const owner = game.players[city.ownerId];
        return (
          <CityMesh
            key={city.id}
            city={city}
            color={owner?.color ?? '#2563eb'}
            nextLevelPop={meta.nextLevelPop}
            unitCount={meta.unitCount}
            unitCapacity={meta.unitCapacity}
            isConnected={meta.isConnected}
            boardCenter={boardCenter}
            isSelected={selectedCityId === city.id}
            onClick={clickTile}
          />
        );
      })}

      {/* Units (only shown on explored tiles) */}
      {Object.values(game.units).map((unit) => {
        const meta = projection.unitMetaById.get(unit.id);
        if (!meta || !explored[meta.tileKeyStr]) return null;
        const owner = game.players[unit.ownerId];
        return (
          <UnitMesh
            key={unit.id}
            unit={unit}
            tileKeyStr={meta.tileKeyStr}
            color={owner?.color ?? '#2563eb'}
            boardCenter={boardCenter}
            isSelected={selectedUnitId === unit.id}
            isAttackTarget={validAttackSet.has(meta.tileKeyStr)}
            isOnCity={meta.isOnCity}
            isOnWater={meta.terrain === 'water'}
            isOnOcean={meta.terrain === 'ocean'}
            isOnMountain={meta.terrain === 'mountain'}
            hasDefenseBonus={meta.hasDefenseBonus}
            canCapture={meta.canCapture}
            readiness={meta.readiness}
            onClick={clickTile}
            onHover={setHoveredTile}
          />
        );
      })}
    </group>
  );
}
