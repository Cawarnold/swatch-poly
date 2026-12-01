import { CAPITAL_BONUS_STARS } from '../config/constants';
import type { City, GameState, Tile, Unit } from '../types/game';
import { tileKey } from './coords';

export function getTile(state: GameState, x: number, z: number): Tile | undefined {
  return state.tiles[tileKey(x, z)];
}

export function getUnitAt(state: GameState, x: number, z: number): Unit | undefined {
  return Object.values(state.units).find((u) => u.x === x && u.z === z);
}

export function getCityAt(state: GameState, x: number, z: number): City | undefined {
  return Object.values(state.cities).find((c) => c.x === x && c.z === z);
}

export function getTerritoryOwnerId(
  state: GameState,
  x: number,
  z: number,
): string | undefined {
  const tile = getTile(state, x, z);
  if (!tile?.territoryCityId) return undefined;
  return state.cities[tile.territoryCityId]?.ownerId;
}

export function isTileExplored(
  state: GameState,
  playerId: string,
  x: number,
  z: number,
): boolean {
  const player = state.players[playerId];
  if (!player) return false;
  return Boolean(player.exploredTiles[tileKey(x, z)]);
}

export function getCityIncome(city: City): number {
  return city.level + (city.isCapital ? CAPITAL_BONUS_STARS : 0);
}

export function getCityUnitCapacity(city: City): number {
  return city.level + 1;
}

export function getCityUnitCount(state: GameState, cityId: string): number {
  const city = state.cities[cityId];
  if (!city) return 0;
  return Object.values(state.units).filter(
    (u) => u.homeCityId === cityId && u.ownerId === city.ownerId,
  ).length;
}

export function getPlayerIncome(state: GameState, playerId: string): number {
  return Object.values(state.cities)
    .filter((city) => city.ownerId === playerId)
    .reduce((total, city) => total + getCityIncome(city), 0);
}
