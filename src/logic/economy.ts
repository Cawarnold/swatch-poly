import { TECH_TREE, UNIT_STATS } from '../config/constants';
import type { GameState, Unit, UnitType } from '../types/game';
import { canRecoverUnit } from './combat';
import { revealHiddenEnemiesNear } from './movement';
import { getEffectiveUnitStats } from './naval';
import {
  getCityUnitCapacity,
  getCityUnitCount,
  getPlayerIncome,
  getUnitAt,
} from './queries';
import { hasTech } from './tech';
import { evaluateTasksForPlayer, getPlayerStats } from './tasks';

export interface TrainCheckResult {
  ok: boolean;
  reason?: string;
}

export function canTrainUnit(
  state: GameState,
  cityId: string,
  unitType: UnitType,
): TrainCheckResult {
  if (state.winnerId) return { ok: false, reason: 'Match has ended' };
  const city = state.cities[cityId];
  if (!city) return { ok: false, reason: 'City not found' };
  if (city.ownerId !== state.activePlayerId) {
    return { ok: false, reason: 'Not your city' };
  }

  const player = state.players[city.ownerId];
  if (!player) return { ok: false, reason: 'Player not found' };

  const stats = UNIT_STATS[unitType];
  if (!stats.trainable) {
    return { ok: false, reason: `${stats.label} cannot be trained directly` };
  }
  if (stats.requiredTech && !hasTech(state, player.id, stats.requiredTech)) {
    return {
      ok: false,
      reason: `Requires ${TECH_TREE[stats.requiredTech].name}`,
    };
  }

  const usedSlots = getCityUnitCount(state, city.id);
  const capacity = getCityUnitCapacity(city);
  if (usedSlots >= capacity) {
    return {
      ok: false,
      reason: `City unit cap reached (${usedSlots}/${capacity}) — level up city`,
    };
  }

  if (player.stars < stats.cost) {
    return { ok: false, reason: `Need ${stats.cost} Stars` };
  }

  if (getUnitAt(state, city.x, city.z)) {
    return { ok: false, reason: 'Move the unit off this city first' };
  }

  return { ok: true };
}

export function trainUnit(
  state: GameState,
  cityId: string,
  unitType: UnitType,
): GameState {
  const check = canTrainUnit(state, cityId, unitType);
  if (!check.ok) return state;

  const city = state.cities[cityId];
  const player = state.players[city.ownerId];
  const stats = UNIT_STATS[unitType];
  const newUnitId = `unit-${state.nextEntityId}`;

  const newUnit: Unit = {
    id: newUnitId,
    ownerId: city.ownerId,
    homeCityId: city.id,
    type: unitType,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    attack: stats.attack,
    defense: stats.defense,
    movement: stats.movement,
    range: stats.range,
    kills: 0,
    isVeteran: false,
    hasMoved: true,
    hasAttacked: true,
    x: city.x,
    z: city.z,
  };

  return {
    ...state,
    nextEntityId: state.nextEntityId + 1,
    players: {
      ...state.players,
      [player.id]: {
        ...player,
        stars: player.stars - stats.cost,
      },
    },
    units: {
      ...state.units,
      [newUnitId]: newUnit,
    },
  };
}

export function endTurn(state: GameState): GameState {
  if (state.winnerId) return state;

  // Auto-heal any damaged units belonging to the ending player that took no action this turn
  const autoHealedUnits: Record<string, Unit> = {};
  for (const [id, unit] of Object.entries(state.units)) {
    if (unit.ownerId === state.activePlayerId) {
      const recoverCheck = canRecoverUnit(state, id);
      if (recoverCheck.ok) {
        autoHealedUnits[id] = {
          ...unit,
          hp: Math.min(unit.maxHp, unit.hp + recoverCheck.healAmount),
        };
        continue;
      }
    }
    autoHealedUnits[id] = unit;
  }

  const currentIndex = state.playerOrder.indexOf(state.activePlayerId);
  const nextIndex = (currentIndex + 1) % state.playerOrder.length;
  const wrapped = nextIndex === 0;
  const nextPlayerId = state.playerOrder[nextIndex];
  const nextPlayer = state.players[nextPlayerId];
  const income = getPlayerIncome(state, nextPlayerId);

  let nextUnits: Record<string, Unit> = {};
  for (const [id, unit] of Object.entries(autoHealedUnits)) {
    if (unit.ownerId === nextPlayerId) {
      nextUnits[id] = {
        ...unit,
        hasMoved: false,
        hasAttacked: false,
        hasEscaped: false,
      };
    } else {
      nextUnits[id] = unit;
    }
  }

  // Starting player's Mind Benders passively detect adjacent hidden enemy units
  for (const unit of Object.values(nextUnits)) {
    if (unit.ownerId === nextPlayerId && getEffectiveUnitStats(unit).detect) {
      nextUnits = revealHiddenEnemiesNear(nextUnits, nextPlayerId, unit.x, unit.z);
    }
  }

  // Clear 1-turn Riot on the starting player's cities after their 0-star income tick
  let citiesChanged = false;
  const nextCities = { ...state.cities };
  for (const [id, city] of Object.entries(state.cities)) {
    if (city.ownerId === nextPlayerId && city.isRioting) {
      nextCities[id] = { ...city, isRioting: false };
      citiesChanged = true;
    }
  }

  const endingPlayer = state.players[state.activePlayerId];
  const endingStats = getPlayerStats(endingPlayer);
  const nextEndingStats = {
    ...endingStats,
    peacefulTurns: endingStats.attackedThisTurn ? 0 : endingStats.peacefulTurns + 1,
    attackedThisTurn: false,
  };

  const nextStartStats = {
    ...getPlayerStats(nextPlayer),
    attackedThisTurn: false,
  };

  let resolved: GameState = {
    ...state,
    turn: wrapped ? state.turn + 1 : state.turn,
    activePlayerId: nextPlayerId,
    players: {
      ...state.players,
      [endingPlayer.id]: {
        ...endingPlayer,
        stats: nextEndingStats,
      },
      [nextPlayerId]: {
        ...nextPlayer,
        stars: nextPlayer.stars + income,
        stats: nextStartStats,
      },
    },
    cities: citiesChanged ? nextCities : state.cities,
    units: nextUnits,
  };

  resolved = evaluateTasksForPlayer(resolved, endingPlayer.id);
  resolved = evaluateTasksForPlayer(resolved, nextPlayerId);
  return resolved;
}
