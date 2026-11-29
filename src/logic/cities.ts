import { CITY_NAMES, RESOURCE_HARVEST_COST } from '../config/constants';
import type { City, GameState, ResourceType } from '../types/game';
import { getTilesInRadius, tileKey } from './coords';
import { applyWinnerCheck } from './match';
import { getCityAt, getTile, isTileExplored } from './queries';

export interface CaptureCheckResult {
  ok: boolean;
  kind?: 'village' | 'city';
  cityName?: string;
  reason?: string;
}

export interface HarvestCheckResult {
  ok: boolean;
  resource?: ResourceType;
  cost?: number;
  cityId?: string;
  reason?: string;
}

export function getPopulationForNextLevel(level: number): number {
  return level + 1;
}

export function claimTerritory(state: GameState, cityId: string): GameState {
  const city = state.cities[cityId];
  if (!city) return state;

  const coords = getTilesInRadius(city.x, city.z, 1, state.mapSize);
  let changed = false;
  const nextTiles = { ...state.tiles };

  for (const coord of coords) {
    const key = tileKey(coord.x, coord.z);
    const tile = nextTiles[key];
    if (tile && !tile.territoryCityId) {
      nextTiles[key] = { ...tile, territoryCityId: cityId };
      changed = true;
    }
  }

  if (!changed) return state;
  return { ...state, tiles: nextTiles };
}

export function canCaptureAtUnit(
  state: GameState,
  unitId: string,
): CaptureCheckResult {
  if (state.winnerId) return { ok: false, reason: 'Match has ended' };
  const unit = state.units[unitId];
  if (!unit) return { ok: false, reason: 'Unit not found' };
  if (unit.ownerId !== state.activePlayerId) {
    return { ok: false, reason: 'Not your unit' };
  }

  const tile = getTile(state, unit.x, unit.z);
  if (!tile) return { ok: false, reason: 'Invalid tile' };

  const city = getCityAt(state, unit.x, unit.z);
  const onVillage = Boolean(tile.hasVillage);
  const onEnemyCity = Boolean(city && city.ownerId !== unit.ownerId);

  if (!onVillage && !onEnemyCity) {
    return { ok: false };
  }

  if (unit.hasMoved || unit.hasAttacked) {
    return {
      ok: false,
      kind: onVillage ? 'village' : 'city',
      cityName: city?.name,
      reason: 'Capture available at the start of your next turn',
    };
  }

  return {
    ok: true,
    kind: onVillage ? 'village' : 'city',
    cityName: city?.name,
  };
}

function pickNextCityName(state: GameState): string {
  const used = new Set(Object.values(state.cities).map((c) => c.name));
  for (const name of CITY_NAMES) {
    if (!used.has(name)) return name;
  }
  return `Outpost ${state.nextEntityId}`;
}

export function captureAtUnit(state: GameState, unitId: string): GameState {
  const check = canCaptureAtUnit(state, unitId);
  if (!check.ok) return state;

  const unit = state.units[unitId];
  const key = tileKey(unit.x, unit.z);
  const tile = state.tiles[key];

  const exhaustedUnit = {
    ...unit,
    hasMoved: true,
    hasAttacked: true,
  };

  if (check.kind === 'village') {
    const newCityId = `city-${state.nextEntityId}`;
    const newCity: City = {
      id: newCityId,
      ownerId: unit.ownerId,
      name: pickNextCityName(state),
      level: 1,
      population: 0,
      isCapital: false,
      x: unit.x,
      z: unit.z,
    };

    const nextState: GameState = {
      ...state,
      nextEntityId: state.nextEntityId + 1,
      tiles: {
        ...state.tiles,
        [key]: {
          ...tile,
          hasVillage: undefined,
          resource: undefined,
          territoryCityId: newCityId,
        },
      },
      cities: {
        ...state.cities,
        [newCityId]: newCity,
      },
      units: {
        ...state.units,
        [unit.id]: exhaustedUnit,
      },
    };

    return claimTerritory(nextState, newCityId);
  }

  const enemyCity = getCityAt(state, unit.x, unit.z);
  if (!enemyCity) return state;

  const capturedState: GameState = {
    ...state,
    cities: {
      ...state.cities,
      [enemyCity.id]: {
        ...enemyCity,
        ownerId: unit.ownerId,
      },
    },
    units: {
      ...state.units,
      [unit.id]: exhaustedUnit,
    },
  };

  return applyWinnerCheck(claimTerritory(capturedState, enemyCity.id));
}

export function canHarvestResource(
  state: GameState,
  x: number,
  z: number,
): HarvestCheckResult {
  if (state.winnerId) return { ok: false, reason: 'Match has ended' };
  const tile = getTile(state, x, z);
  if (!tile || !tile.resource) {
    return { ok: false };
  }

  if (!isTileExplored(state, state.activePlayerId, x, z)) {
    return { ok: false, reason: 'Unexplored tile' };
  }

  const city = tile.territoryCityId ? state.cities[tile.territoryCityId] : undefined;
  if (!city || city.ownerId !== state.activePlayerId) {
    return {
      ok: false,
      resource: tile.resource,
      cost: RESOURCE_HARVEST_COST,
      reason: 'Must be inside your city territory',
    };
  }

  const player = state.players[state.activePlayerId];
  if (!player || player.stars < RESOURCE_HARVEST_COST) {
    return {
      ok: false,
      resource: tile.resource,
      cost: RESOURCE_HARVEST_COST,
      cityId: city.id,
      reason: `Need ${RESOURCE_HARVEST_COST} Stars`,
    };
  }

  return {
    ok: true,
    resource: tile.resource,
    cost: RESOURCE_HARVEST_COST,
    cityId: city.id,
  };
}

export function harvestResource(
  state: GameState,
  x: number,
  z: number,
): GameState {
  const check = canHarvestResource(state, x, z);
  if (!check.ok || !check.cityId) return state;

  const key = tileKey(x, z);
  const tile = state.tiles[key];
  const city = state.cities[check.cityId];
  const player = state.players[state.activePlayerId];

  let nextLevel = city.level;
  let nextPopulation = city.population + 1;

  while (nextPopulation >= getPopulationForNextLevel(nextLevel)) {
    nextPopulation -= getPopulationForNextLevel(nextLevel);
    nextLevel += 1;
  }

  return {
    ...state,
    players: {
      ...state.players,
      [player.id]: {
        ...player,
        stars: player.stars - RESOURCE_HARVEST_COST,
      },
    },
    tiles: {
      ...state.tiles,
      [key]: {
        ...tile,
        resource: undefined,
      },
    },
    cities: {
      ...state.cities,
      [city.id]: {
        ...city,
        level: nextLevel,
        population: nextPopulation,
      },
    },
  };
}
