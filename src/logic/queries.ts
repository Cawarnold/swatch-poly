import { CAPITAL_BONUS_STARS, RESOURCE_INFO, UNIT_STATS } from '../config/constants';
import type { City, GameState, ResourceType, Tile, Unit } from '../types/game';
import { getNeighbors8, tileKey } from './coords';
import { hasTech } from './tech';

export function getTile(state: GameState, x: number, z: number): Tile | undefined {
  return state.tiles[tileKey(x, z)];
}

export function getUnitAt(state: GameState, x: number, z: number): Unit | undefined {
  return Object.values(state.units).find((u) => u.x === x && u.z === z);
}

export function isUnitVisibleToPlayer(unit: Unit, playerId: string): boolean {
  return unit.ownerId === playerId || !unit.isHidden;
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

export function isResourceVisibleToPlayer(
  state: GameState,
  playerId: string,
  resource: ResourceType,
): boolean {
  const def = RESOURCE_INFO[resource];
  if (!def.visibleWithTech) return true;
  return hasTech(state, playerId, def.visibleWithTech);
}

export function getMarketIncomeAt(state: GameState, x: number, z: number): number {
  const tile = getTile(state, x, z);
  if (!tile || tile.improvement !== 'market') return 0;
  let bonus = 0;
  for (const n of getNeighbors8(x, z, state.mapSize)) {
    const nt = getTile(state, n.x, n.z);
    if (
      nt?.improvement === 'forge' ||
      nt?.improvement === 'sawmill' ||
      nt?.improvement === 'windmill' ||
      nt?.improvement === 'port'
    ) {
      bonus += 1;
    }
  }
  return bonus;
}

export function getCityMarketIncome(state: GameState, cityId: string): number {
  let total = 0;
  for (const tile of Object.values(state.tiles)) {
    if (tile.territoryCityId === cityId && tile.improvement === 'market') {
      total += getMarketIncomeAt(state, tile.x, tile.z);
    }
  }
  return total;
}

export function getCityIncome(city: City, state?: GameState): number {
  if (city.isRioting) return 0;
  const marketBonus = state ? getCityMarketIncome(state, city.id) : 0;
  return (
    city.level +
    (city.isCapital ? CAPITAL_BONUS_STARS : 0) +
    (city.hasWorkshop ? 1 : 0) +
    city.parks +
    marketBonus
  );
}

export function getCityUnitCapacity(city: City): number {
  return city.level + 1;
}

export function getCityUnitCount(state: GameState, cityId: string): number {
  const city = state.cities[cityId];
  if (!city) return 0;
  return Object.values(state.units).filter(
    (u) =>
      u.homeCityId === cityId &&
      u.ownerId === city.ownerId &&
      !UNIT_STATS[u.type].independent,
  ).length;
}

export function getPlayerIncome(state: GameState, playerId: string): number {
  return Object.values(state.cities)
    .filter((city) => city.ownerId === playerId)
    .reduce((total, city) => total + getCityIncome(city, state), 0);
}
