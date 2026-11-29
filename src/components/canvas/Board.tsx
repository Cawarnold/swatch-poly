import { useMemo } from 'react';
import { tileKey } from '../../logic/coords';
import { useGameStore } from '../../store/useGameStore';
import { CityMesh } from './CityMesh';
import { TileMesh } from './TileMesh';
import { UnitMesh } from './UnitMesh';

export function Board() {
  const game = useGameStore((s) => s.game);
  const ui = useGameStore((s) => s.ui);
  const clickTile = useGameStore((s) => s.clickTile);
  const setHoveredTile = useGameStore((s) => s.setHoveredTile);

  const boardCenter = (game.mapSize - 1) / 2;
  const activePlayer = game.players[game.activePlayerId];
  const explored = activePlayer.exploredTiles;

  const validMoveSet = useMemo(() => new Set(ui.validMoveKeys), [ui.validMoveKeys]);

  const cityCoordSet = useMemo(() => {
    const set = new Set<string>();
    for (const city of Object.values(game.cities)) {
      set.add(tileKey(city.x, city.z));
    }
    return set;
  }, [game.cities]);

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
          tileKeyStr={key}
          boardCenter={boardCenter}
          isExplored={Boolean(explored[key])}
          isHovered={ui.hoveredTileKey === key}
          isValidMove={validMoveSet.has(key)}
          hasCity={cityCoordSet.has(key)}
          onClick={clickTile}
          onHover={setHoveredTile}
        />
      ))}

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
        return (
          <UnitMesh
            key={unit.id}
            unit={unit}
            color={owner?.color ?? '#2563eb'}
            boardCenter={boardCenter}
            isSelected={ui.selectedUnitId === unit.id}
            isOnCity={cityCoordSet.has(key)}
            onClick={clickTile}
          />
        );
      })}
    </group>
  );
}
