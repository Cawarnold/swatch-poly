import { TERRAIN_PASSABLE, VISION_RADIUS } from '../config/constants';
import type { Coord, GameState, TileKey } from '../types/game';
import { getNeighbors8, tileKey } from './coords';
import { getTile, getUnitAt } from './queries';
import { revealTilesAround } from './visibility';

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
      if (!tile || !TERRAIN_PASSABLE[tile.terrain]) continue;
      if (getUnitAt(state, next.x, next.z)) continue;

      visited.set(nextKey, nextSteps);
      reachable.push(nextKey);
      queue.push({ coord: next, steps: nextSteps });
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

  return revealTilesAround(nextState, unit.ownerId, targetX, targetZ, VISION_RADIUS);
}
