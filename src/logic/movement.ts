import {
  MOUNTAIN_VISION_RADIUS,
  TERRAIN_PASSABLE,
  VISION_RADIUS,
} from '../config/constants';
import type { Coord, GameState, TerrainType, TileKey } from '../types/game';
import { getNeighbors8, tileKey } from './coords';
import { getTile, getUnitAt } from './queries';
import { hasTech } from './tech';
import { revealTilesAround } from './visibility';

export function isTerrainPassableForPlayer(
  state: GameState,
  playerId: string,
  terrain: TerrainType,
): boolean {
  if (TERRAIN_PASSABLE[terrain]) return true;
  if (terrain === 'mountain') return hasTech(state, playerId, 'climbing');
  if (terrain === 'water') return hasTech(state, playerId, 'sailing');
  return false;
}

export function getValidMoveTiles(state: GameState, unitId: string): TileKey[] {
  if (state.winnerId) return [];
  const unit = state.units[unitId];
  if (!unit) return [];
  if (unit.ownerId !== state.activePlayerId) return [];
  if (unit.hasMoved || unit.movement <= 0) return [];

  const startKey = tileKey(unit.x, unit.z);
  const visited = new Map<TileKey, number>([[startKey, 0]]);
  const queue: Array<{ coord: Coord; steps: number }> = [
    { coord: { x: unit.x, z: unit.z }, steps: 0 },
  ];
  const reachable: TileKey[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.steps >= unit.movement) continue;

    for (const next of getNeighbors8(current.coord.x, current.coord.z, state.mapSize)) {
      const nextKey = tileKey(next.x, next.z);
      const nextSteps = current.steps + 1;
      const prevSteps = visited.get(nextKey);
      if (prevSteps !== undefined && prevSteps <= nextSteps) continue;

      const tile = getTile(state, next.x, next.z);
      if (!tile || !isTerrainPassableForPlayer(state, unit.ownerId, tile.terrain)) {
        continue;
      }
      if (getUnitAt(state, next.x, next.z)) continue;

      visited.set(nextKey, nextSteps);
      reachable.push(nextKey);

      // Rough terrain (forest/mountain/water) stops further multi-tile movement
      const stopsMovement = tile.terrain !== 'plains';
      if (!stopsMovement && nextSteps < unit.movement) {
        queue.push({ coord: next, steps: nextSteps });
      }
    }
  }

  return reachable;
}

export function moveUnit(
  state: GameState,
  unitId: string,
  targetX: number,
  targetZ: number,
): GameState {
  const validMoves = getValidMoveTiles(state, unitId);
  const targetKey = tileKey(targetX, targetZ);
  if (!validMoves.includes(targetKey)) {
    return state;
  }

  const unit = state.units[unitId];
  const destinationTile = getTile(state, targetX, targetZ);
  const visionRadius =
    destinationTile?.terrain === 'mountain'
      ? MOUNTAIN_VISION_RADIUS
      : VISION_RADIUS;

  const nextState: GameState = {
    ...state,
    units: {
      ...state.units,
      [unitId]: {
        ...unit,
        x: targetX,
        z: targetZ,
        hasMoved: true,
      },
    },
  };

  return revealTilesAround(nextState, unit.ownerId, targetX, targetZ, visionRadius);
}
