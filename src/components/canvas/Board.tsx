import { useMemo } from 'react';
import { selectBoardProjection } from '../../store/selectors';
import { useGameStore } from '../../store/useGameStore';
import { CityMesh } from './CityMesh';
import { HoverHighlight } from './HoverHighlight';
import { CloudLayer } from './props/TerrainProps';
import { TileMesh } from './TileMesh';
import { UnitMesh } from './UnitMesh';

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
