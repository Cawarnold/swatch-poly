import { VISION_RADIUS } from '../config/constants';
import type { GameState } from '../types/game';
import { getTilesInRadius, tileKey } from './coords';

export function revealTilesAround(
  state: GameState,
  playerId: string,
  x: number,
  z: number,
  radius = VISION_RADIUS,
): GameState {
  const player = state.players[playerId];
  if (!player) return state;

  const coords = getTilesInRadius(x, z, radius, state.mapSize);
  let changed = false;
  const nextExplored = { ...player.exploredTiles };

  for (const coord of coords) {
    const key = tileKey(coord.x, coord.z);
    if (!nextExplored[key]) {
      nextExplored[key] = true;
      changed = true;
    }
  }

  if (!changed) return state;

  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...player,
        exploredTiles: nextExplored,
      },
    },
  };
}
