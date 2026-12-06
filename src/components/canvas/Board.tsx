import { useMemo } from 'react';
import { getPopulationForNextLevel } from '../../logic/cities';
import { getDefenseBonus } from '../../logic/combat';
import { tileKey } from '../../logic/coords';
import {
  getCityUnitCapacity,
  getCityUnitCount,
  isResourceVisibleToPlayer,
} from '../../logic/queries';
import { useGameStore } from '../../store/useGameStore';
import { CityMesh } from './CityMesh';
import { TileMesh, type BorderEdges } from './TileMesh';
import { UnitMesh } from './UnitMesh';

export function Board() {
  const game = useGameStore((s) => s.game);
  const ui = useGameStore((s) => s.ui);
  const clickTile = useGameStore((s) => s.clickTile);
  const setHoveredTile = useGameStore((s) => s.setHoveredTile);

  const boardCenter = (game.mapSize - 1) / 2;
  const viewingPlayer = game.players[ui.viewingPlayerId];
  const explored = viewingPlayer.exploredTiles;

  const validMoveSet = useMemo(() => new Set(ui.validMoveKeys), [ui.validMoveKeys]);
  const validAttackSet = useMemo(() => new Set(ui.validAttackKeys), [ui.validAttackKeys]);

  const cityCoordSet = useMemo(() => {
    const set = new Set<string>();
    for (const city of Object.values(game.cities)) {
      set.add(tileKey(city.x, city.z));
    }
    return set;
  }, [game.cities]);

  const territoryOwnerByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const [key, tile] of Object.entries(game.tiles)) {
      if (!tile.territoryCityId) continue;
      const city = game.cities[tile.territoryCityId];
      if (city) map.set(key, city.ownerId);
    }
    return map;
  }, [game.tiles, game.cities]);

  return (
    <group>
      {/* Floating bedrock plinth under the island */}
      <mesh position={[0, -0.28, 0]} receiveShadow>
        <boxGeometry args={[game.mapSize + 0.35, 0.56, game.mapSize + 0.35]} />
        <meshStandardMaterial color="#1e293b" roughness={0.95} flatShading />
      </mesh>

      {/* Grid Tiles */}
      {Object.entries(game.tiles).map(([key, tile]) => {
        const ownerId = territoryOwnerByKey.get(key);
        const territoryColor = ownerId ? game.players[ownerId]?.color : undefined;
        let borderEdges: BorderEdges | undefined;
        if (ownerId) {
          borderEdges = {
            n: territoryOwnerByKey.get(tileKey(tile.x, tile.z - 1)) !== ownerId,
            s: territoryOwnerByKey.get(tileKey(tile.x, tile.z + 1)) !== ownerId,
            w: territoryOwnerByKey.get(tileKey(tile.x - 1, tile.z)) !== ownerId,
            e: territoryOwnerByKey.get(tileKey(tile.x + 1, tile.z)) !== ownerId,
          };
        }

        const visibleResource =
          tile.resource &&
          isResourceVisibleToPlayer(game, ui.viewingPlayerId, tile.resource)
            ? tile.resource
            : undefined;

        return (
          <TileMesh
            key={key}
            tile={tile}
            visibleResource={visibleResource}
            tileKeyStr={key}
            boardCenter={boardCenter}
            isExplored={Boolean(explored[key])}
            isHovered={ui.hoveredTileKey === key}
            isSelected={ui.selectedTileKey === key}
            isValidMove={validMoveSet.has(key)}
            isValidAttack={validAttackSet.has(key)}
            hasCity={cityCoordSet.has(key)}
            territoryColor={territoryColor}
            borderEdges={borderEdges}
            onClick={clickTile}
            onHover={setHoveredTile}
          />
        );
      })}

      {/* Cities (only shown on explored tiles) */}
      {Object.values(game.cities).map((city) => {
        const key = tileKey(city.x, city.z);
        if (!explored[key]) return null;
        const owner = game.players[city.ownerId];
        return (
          <CityMesh
            key={city.id}
            city={city}
            color={owner?.color ?? '#2563eb'}
            nextLevelPop={getPopulationForNextLevel(city.level)}
            unitCount={getCityUnitCount(game, city.id)}
            unitCapacity={getCityUnitCapacity(city)}
            boardCenter={boardCenter}
            isSelected={ui.selectedCityId === city.id}
            onClick={clickTile}
          />
        );
      })}

      {/* Units (only shown on explored tiles) */}
      {Object.values(game.units).map((unit) => {
        const key = tileKey(unit.x, unit.z);
        if (!explored[key]) return null;
        const owner = game.players[unit.ownerId];
        const tile = game.tiles[key];
        const defenseBonus = getDefenseBonus(game, unit);
        return (
          <UnitMesh
            key={unit.id}
            unit={unit}
            tileKeyStr={key}
            color={owner?.color ?? '#2563eb'}
            boardCenter={boardCenter}
            isSelected={ui.selectedUnitId === unit.id}
            isAttackTarget={validAttackSet.has(key)}
            isOnCity={cityCoordSet.has(key)}
            isOnWater={tile?.terrain === 'water'}
            isOnOcean={tile?.terrain === 'ocean'}
            isOnMountain={tile?.terrain === 'mountain'}
            hasDefenseBonus={defenseBonus > 1}
            isOwnedByActivePlayer={unit.ownerId === game.activePlayerId}
            onClick={clickTile}
            onHover={setHoveredTile}
          />
        );
      })}
    </group>
  );
}
