import type { GameState } from '../types/game';

/**
 * Domination victory: a player wins as soon as they control every Capital
 * on the map (or are the sole remaining city owner).
 */
export function evaluateWinner(state: GameState): string | null {
  if (state.winnerId) return state.winnerId;

  const cities = Object.values(state.cities);
  if (cities.length === 0) return null;

  const capitalOwners = new Set(
    cities.filter((c) => c.isCapital).map((c) => c.ownerId),
  );
  if (capitalOwners.size === 1) {
    return [...capitalOwners][0];
  }

  const allCityOwners = new Set(cities.map((c) => c.ownerId));
  if (allCityOwners.size === 1) {
    return [...allCityOwners][0];
  }

  return null;
}

export function applyWinnerCheck(state: GameState): GameState {
  const winnerId = evaluateWinner(state);
  if (winnerId === state.winnerId) return state;
  return {
    ...state,
    winnerId,
  };
}
