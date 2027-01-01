import {
  CITY_NAMES,
  EXPLORER_STEPS,
  POP_GROWTH_REWARD_AMOUNT,
  RESOURCE_INFO,
  RESOURCES_REWARD_STARS,
  TECH_TREE,
  UNIT_STATS,
  VISION_RADIUS,
} from '../config/constants';
import type { City, CityRewardType, GameState, ResourceType, Unit } from '../types/game';
import { getNeighbors8, getTilesInRadius, tileKey } from './coords';
import { applyWinnerCheck } from './match';
import { isTerrainPassableForPlayer } from './movement';
import {
  getCityAt,
  getTile,
  getUnitAt,
  isResourceVisibleToPlayer,
  isTileExplored,
} from './queries';
import { createRng } from './rng';
import { syncTradeNetworkPopulations } from './tasks';
import { hasTech } from './tech';
import { revealTilesAround } from './visibility';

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

export function getRewardOptionsForLevel(
  level: number,
): [CityRewardType, CityRewardType] {
  if (level <= 2) return ['workshop', 'explorer'];
  if (level === 3) return ['wall', 'resources'];
  if (level === 4) return ['border_growth', 'pop_growth'];
  return ['giant', 'park'];
}

export function applyPopulationGain(city: City, popGain: number): City {
  let nextLevel = city.level;
  let nextPopulation = city.population + popGain;
  const nextPending = [...city.pendingRewards];

  while (nextPopulation >= getPopulationForNextLevel(nextLevel)) {
    nextPopulation -= getPopulationForNextLevel(nextLevel);
    nextLevel += 1;
    nextPending.push(nextLevel);
  }

  return {
    ...city,
    level: nextLevel,
    population: nextPopulation,
    pendingRewards: nextPending,
  };
}

export function claimTerritory(
  state: GameState,
  cityId: string,
  radius?: 1 | 2,
): GameState {
  const city = state.cities[cityId];
  if (!city) return state;

  const effectiveRadius = radius ?? city.borderRadius;
  const coords = getTilesInRadius(city.x, city.z, effectiveRadius, state.mapSize);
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

  const isIndependent = Boolean(UNIT_STATS[unit.type].independent);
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
      hasWorkshop: false,
      hasWall: false,
      borderRadius: 1,
      parks: 0,
      pendingRewards: [],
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
        [unit.id]: {
          ...exhaustedUnit,
          homeCityId: isIndependent ? unit.homeCityId : newCityId,
        },
      },
    };

    return syncTradeNetworkPopulations(claimTerritory(nextState, newCityId, 1));
  }

  const enemyCity = getCityAt(state, unit.x, unit.z);
  if (!enemyCity) return state;

  // Strip the previous owner's trade-network population from the captured city
  // before recalculating trade networks for both players.
  const oldNetworkPop = enemyCity.networkPop ?? 0;
  const transferredCity: City = {
    ...enemyCity,
    ownerId: unit.ownerId,
    population: enemyCity.population - oldNetworkPop,
    pendingRewards: [],
  };
  delete transferredCity.networkPop;

  const capturedState: GameState = {
    ...state,
    cities: {
      ...state.cities,
      [enemyCity.id]: transferredCity,
    },
    units: {
      ...state.units,
      [unit.id]: {
        ...exhaustedUnit,
        homeCityId: isIndependent ? unit.homeCityId : enemyCity.id,
      },
    },
  };

  return applyWinnerCheck(
    syncTradeNetworkPopulations(claimTerritory(capturedState, enemyCity.id)),
  );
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

  const info = RESOURCE_INFO[tile.resource];

  if (!isTileExplored(state, state.activePlayerId, x, z)) {
    return { ok: false, reason: 'Unexplored tile' };
  }

  if (!isResourceVisibleToPlayer(state, state.activePlayerId, tile.resource)) {
    return { ok: false };
  }

  const city = tile.territoryCityId ? state.cities[tile.territoryCityId] : undefined;
  if (!city || city.ownerId !== state.activePlayerId) {
    return {
      ok: false,
      resource: tile.resource,
      cost: info.cost,
      reason: 'Must be inside your city territory',
    };
  }

  if (info.requiredTech && !hasTech(state, state.activePlayerId, info.requiredTech)) {
    return {
      ok: false,
      resource: tile.resource,
      cost: info.cost,
      cityId: city.id,
      reason: `Requires ${TECH_TREE[info.requiredTech].name}`,
    };
  }

  const player = state.players[state.activePlayerId];
  if (!player || player.stars < info.cost) {
    return {
      ok: false,
      resource: tile.resource,
      cost: info.cost,
      cityId: city.id,
      reason: `Need ${info.cost} Stars`,
    };
  }

  return {
    ok: true,
    resource: tile.resource,
    cost: info.cost,
    cityId: city.id,
  };
}

export function harvestResource(
  state: GameState,
  x: number,
  z: number,
): GameState {
  const check = canHarvestResource(state, x, z);
  if (!check.ok || !check.cityId || !check.resource) return state;

  const key = tileKey(x, z);
  const tile = state.tiles[key];
  const city = state.cities[check.cityId];
  const player = state.players[state.activePlayerId];
  const info = RESOURCE_INFO[check.resource];

  const upgradedCity = applyPopulationGain(city, info.popGain);

  return {
    ...state,
    players: {
      ...state.players,
      [player.id]: {
        ...player,
        stars: player.stars - info.cost,
      },
    },
    tiles: {
      ...state.tiles,
      [key]: {
        ...tile,
        resource: undefined,
        improvement: info.buildsImprovement ?? tile.improvement,
      },
    },
    cities: {
      ...state.cities,
      [city.id]: upgradedCity,
    },
  };
}

function runExplorerScout(
  state: GameState,
  playerId: string,
  startX: number,
  startZ: number,
): GameState {
  const rng = createRng(
    (state.seed ^
      Math.imul(state.turn, 2654435761) ^
      Math.imul(startX + 1, 73856093) ^
      Math.imul(startZ + 1, 19349663)) >>>
      0,
  );

  let current = revealTilesAround(state, playerId, startX, startZ, VISION_RADIUS);
  let x = startX;
  let z = startZ;

  for (let step = 0; step < EXPLORER_STEPS; step++) {
    const neighbors = getNeighbors8(x, z, current.mapSize);
    let best: { x: number; z: number; score: number } | null = null;

    for (const n of neighbors) {
      const tile = getTile(current, n.x, n.z);
      if (!tile) continue;
      // Prefer land or passable tiles, but allow coastal hops if boxed in
      const passable = isTerrainPassableForPlayer(current, playerId, tile.terrain);
      let reveals = 0;
      for (const c of getTilesInRadius(n.x, n.z, VISION_RADIUS, current.mapSize)) {
        if (!isTileExplored(current, playerId, c.x, c.z)) reveals++;
      }
      const score = reveals * 10 + (passable ? 4 : tile.terrain !== 'water' ? 1 : -5) + rng() * 2;
      if (!best || score > best.score) {
        best = { x: n.x, z: n.z, score };
      }
    }

    if (!best) break;
    x = best.x;
    z = best.z;
    current = revealTilesAround(current, playerId, x, z, VISION_RADIUS);
  }

  return current;
}

export function claimCityReward(
  state: GameState,
  cityId: string,
  reward: CityRewardType,
): GameState {
  if (state.winnerId) return state;
  const city = state.cities[cityId];
  if (!city || city.ownerId !== state.activePlayerId) return state;
  if (city.pendingRewards.length === 0) return state;

  const rewardLevel = city.pendingRewards[0];
  const validPair = getRewardOptionsForLevel(rewardLevel);
  if (!validPair.includes(reward)) return state;

  const remainingRewards = city.pendingRewards.slice(1);
  const baseCity: City = {
    ...city,
    pendingRewards: remainingRewards,
  };

  let nextState: GameState = {
    ...state,
    cities: {
      ...state.cities,
      [city.id]: baseCity,
    },
  };

  switch (reward) {
    case 'workshop':
      return {
        ...nextState,
        cities: {
          ...nextState.cities,
          [city.id]: { ...baseCity, hasWorkshop: true },
        },
      };

    case 'explorer':
      return syncTradeNetworkPopulations(
        runExplorerScout(nextState, city.ownerId, city.x, city.z),
      );

    case 'wall':
      return {
        ...nextState,
        cities: {
          ...nextState.cities,
          [city.id]: { ...baseCity, hasWall: true },
        },
      };

    case 'resources': {
      const player = nextState.players[city.ownerId];
      return {
        ...nextState,
        players: {
          ...nextState.players,
          [player.id]: {
            ...player,
            stars: player.stars + RESOURCES_REWARD_STARS,
          },
        },
      };
    }

    case 'border_growth': {
      const grownCity: City = { ...baseCity, borderRadius: 2 };
      nextState = {
        ...nextState,
        cities: {
          ...nextState.cities,
          [city.id]: grownCity,
        },
      };
      return syncTradeNetworkPopulations(claimTerritory(nextState, city.id, 2));
    }

    case 'pop_growth': {
      const boostedCity = applyPopulationGain(baseCity, POP_GROWTH_REWARD_AMOUNT);
      return {
        ...nextState,
        cities: {
          ...nextState.cities,
          [city.id]: boostedCity,
        },
      };
    }

    case 'giant': {
      const nextUnits: Record<string, Unit> = { ...nextState.units };
      const occupant = getUnitAt(nextState, city.x, city.z);

      // Push any existing unit on the city tile to the first open adjacent passable tile
      if (occupant) {
        const openNeighbor = getNeighbors8(city.x, city.z, nextState.mapSize).find((n) => {
          const tile = getTile(nextState, n.x, n.z);
          if (!tile) return false;
          if (!isTerrainPassableForPlayer(nextState, occupant.ownerId, tile.terrain)) {
            return false;
          }
          return !getUnitAt(nextState, n.x, n.z);
        });

        if (openNeighbor) {
          nextUnits[occupant.id] = {
            ...occupant,
            x: openNeighbor.x,
            z: openNeighbor.z,
          };
          nextState = revealTilesAround(
            { ...nextState, units: nextUnits },
            occupant.ownerId,
            openNeighbor.x,
            openNeighbor.z,
            VISION_RADIUS,
          );
        } else {
          // Boxed in on all 8 sides: disband occupant to make room for the Giant
          delete nextUnits[occupant.id];
        }
      }

      const giantStats = UNIT_STATS.giant;
      const giantId = `unit-${nextState.nextEntityId}`;
      const giant: Unit = {
        id: giantId,
        ownerId: city.ownerId,
        homeCityId: city.id,
        type: 'giant',
        hp: giantStats.maxHp,
        maxHp: giantStats.maxHp,
        attack: giantStats.attack,
        defense: giantStats.defense,
        movement: giantStats.movement,
        range: giantStats.range,
        kills: 0,
        isVeteran: false,
        hasMoved: true,
        hasAttacked: true,
        x: city.x,
        z: city.z,
      };

      return {
        ...nextState,
        nextEntityId: nextState.nextEntityId + 1,
        units: {
          ...nextUnits,
          [giantId]: giant,
        },
      };
    }

    case 'park':
      return {
        ...nextState,
        cities: {
          ...nextState.cities,
          [city.id]: { ...baseCity, parks: baseCity.parks + 1 },
        },
      };
  }
}
