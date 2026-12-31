import { TECH_BASE_COST, TECH_TREE } from '../config/constants';
import type { GameState, TechId } from '../types/game';
import { evaluateTasksForPlayer } from './tasks';

export interface TechCheckResult {
  ok: boolean;
  cost: number;
  alreadyUnlocked?: boolean;
  reason?: string;
}

export function hasTech(
  state: GameState,
  playerId: string,
  techId: TechId,
): boolean {
  return Boolean(state.players[playerId]?.unlockedTechs?.[techId]);
}

/**
 * Exact Polytopia tech cost scaling:
 * - rawCost = 4 + tier * ownedCities (works for 0 cities too: 4)
 *   - 1 city: Tier 1 = 5, Tier 2 = 6, Tier 3 = 7
 *   - Per extra city: +1 (T1), +2 (T2), +3 (T3)
 * - With Literacy (Philosophy): 33% cost reduction rounded up -> Math.ceil((rawCost * 2) / 3)
 */
export function getTechCost(
  state: GameState,
  playerId: string,
  techId: TechId,
): number {
  const def = TECH_TREE[techId];
  const ownedCities = Object.values(state.cities).filter(
    (c) => c.ownerId === playerId,
  ).length;
  const rawCost = TECH_BASE_COST + def.tier * ownedCities;
  if (hasTech(state, playerId, 'philosophy')) {
    return Math.ceil((rawCost * 2) / 3);
  }
  return rawCost;
}

export function canResearchTech(
  state: GameState,
  playerId: string,
  techId: TechId,
): TechCheckResult {
  const def = TECH_TREE[techId];
  const cost = getTechCost(state, playerId, techId);

  if (state.winnerId) {
    return { ok: false, cost, reason: 'Match has ended' };
  }
  if (playerId !== state.activePlayerId) {
    return { ok: false, cost, reason: 'Not your turn' };
  }
  const player = state.players[playerId];
  if (!player) {
    return { ok: false, cost, reason: 'Player not found' };
  }
  if (hasTech(state, playerId, techId)) {
    return { ok: false, cost, alreadyUnlocked: true, reason: 'Unlocked' };
  }
  if (def.prereq && !hasTech(state, playerId, def.prereq)) {
    return {
      ok: false,
      cost,
      reason: `Requires ${TECH_TREE[def.prereq].name}`,
    };
  }
  if (player.stars < cost) {
    return { ok: false, cost, reason: `Need ${cost} ★` };
  }

  return { ok: true, cost };
}

export function researchTech(
  state: GameState,
  playerId: string,
  techId: TechId,
): GameState {
  const check = canResearchTech(state, playerId, techId);
  if (!check.ok) return state;

  const player = state.players[playerId];
  const nextState: GameState = {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...player,
        stars: player.stars - check.cost,
        unlockedTechs: {
          ...player.unlockedTechs,
          [techId]: true,
        },
      },
    },
  };
  return evaluateTasksForPlayer(nextState, playerId);
}
