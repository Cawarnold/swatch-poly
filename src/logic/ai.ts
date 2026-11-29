import { VISION_RADIUS } from '../config/constants';
import type { Coord, GameState, TechId, UnitType } from '../types/game';
import {
  canCaptureAtUnit,
  canHarvestResource,
  captureAtUnit,
  getPopulationForNextLevel,
  harvestResource,
} from './cities';
import { attackUnit, getValidAttackTargets, previewCombat } from './combat';
import {
  chebyshevDistance,
  getTilesInRadius,
  parseTileKey,
  tileKey,
} from './coords';
import { canTrainUnit, endTurn, trainUnit } from './economy';
import { getValidMoveTiles, moveUnit } from './movement';
import { getCityAt, getTile, getUnitAt, isTileExplored } from './queries';
import { canResearchTech, researchTech } from './tech';

export type AiAction =
  | { type: 'capture'; unitId: string }
  | { type: 'harvest'; x: number; z: number }
  | { type: 'research'; techId: TechId }
  | { type: 'train'; cityId: string; unitType: UnitType }
  | { type: 'attack'; attackerId: string; targetX: number; targetZ: number }
  | { type: 'move'; unitId: string; targetX: number; targetZ: number }
  | { type: 'endTurn' };

const AI_TECH_PRIORITY: readonly TechId[] = [
  'riding',
  'archery',
  'climbing',
  'shields',
  'smithery',
];

const AI_TRAIN_PRIORITY: readonly UnitType[] = [
  'swordsman',
  'rider',
  'archer',
  'defender',
  'warrior',
];

function countUnexploredAround(
  state: GameState,
  playerId: string,
  x: number,
  z: number,
): number {
  const coords = getTilesInRadius(x, z, VISION_RADIUS, state.mapSize);
  let count = 0;
  for (const c of coords) {
    if (!isTileExplored(state, playerId, c.x, c.z)) {
      count++;
    }
  }
  return count;
}

function getKnownObjectives(state: GameState, playerId: string): {
  enemyCities: Coord[];
  villages: Coord[];
  enemyUnits: Coord[];
} {
  const enemyCities: Coord[] = [];
  const villages: Coord[] = [];
  const enemyUnits: Coord[] = [];

  for (const city of Object.values(state.cities)) {
    if (
      city.ownerId !== playerId &&
      isTileExplored(state, playerId, city.x, city.z)
    ) {
      enemyCities.push({ x: city.x, z: city.z });
    }
  }

  for (const tile of Object.values(state.tiles)) {
    if (
      tile.hasVillage &&
      isTileExplored(state, playerId, tile.x, tile.z)
    ) {
      villages.push({ x: tile.x, z: tile.z });
    }
  }

  for (const unit of Object.values(state.units)) {
    if (
      unit.ownerId !== playerId &&
      isTileExplored(state, playerId, unit.x, unit.z)
    ) {
      enemyUnits.push({ x: unit.x, z: unit.z });
    }
  }

  return { enemyCities, villages, enemyUnits };
}

function minDistanceToAny(from: Coord, targets: Coord[]): number | null {
  if (targets.length === 0) return null;
  let best = Infinity;
  for (const target of targets) {
    const d = chebyshevDistance(from, target);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Pure, deterministic, fog-respecting single-step AI planner.
 */
export function chooseNextAiAction(state: GameState): AiAction {
  if (state.winnerId) return { type: 'endTurn' };
  const aiId = state.activePlayerId;

  const myUnits = Object.values(state.units)
    .filter((u) => u.ownerId === aiId)
    .sort((a, b) => a.id.localeCompare(b.id));

  // 1. Capture any neutral village or enemy city immediately
  for (const unit of myUnits) {
    if (canCaptureAtUnit(state, unit.id).ok) {
      return { type: 'capture', unitId: unit.id };
    }
  }

  // 2. Harvest resources inside AI territory (prioritize cities closest to leveling up)
  let bestHarvest: { x: number; z: number; score: number } | null = null;
  for (const tile of Object.values(state.tiles)) {
    if (!tile.resource || !tile.territoryCityId) continue;
    const check = canHarvestResource(state, tile.x, tile.z);
    if (!check.ok || !check.cityId) continue;
    const city = state.cities[check.cityId];
    const remaining = getPopulationForNextLevel(city.level) - city.population;
    const score = remaining === 1 ? 100 : 40 - remaining;
    if (!bestHarvest || score > bestHarvest.score) {
      bestHarvest = { x: tile.x, z: tile.z, score };
    }
  }
  if (bestHarvest) {
    return { type: 'harvest', x: bestHarvest.x, z: bestHarvest.z };
  }

  // 3. Execute favorable or lethal attacks
  let bestAttack: {
    attackerId: string;
    targetX: number;
    targetZ: number;
    score: number;
  } | null = null;

  for (const unit of myUnits) {
    if (unit.hasAttacked) continue;
    const targets = getValidAttackTargets(state, unit.id);
    for (const targetKey of targets) {
      const { x, z } = parseTileKey(targetKey);
      const defender = getUnitAt(state, x, z);
      if (!defender) continue;
      const preview = previewCombat(state, unit.id, defender.id);
      if (!preview) continue;

      // Avoid suicidal non-lethal attacks
      if (preview.attackerDies && !preview.defenderDies) continue;

      let score = preview.damageToDefender * 3 - preview.damageToAttacker * 2;
      if (preview.defenderDies) score += 40;
      const defendingCity = getCityAt(state, x, z);
      if (defendingCity && defendingCity.ownerId !== aiId) score += 20;

      if (!bestAttack || score > bestAttack.score) {
        bestAttack = { attackerId: unit.id, targetX: x, targetZ: z, score };
      }
    }
  }
  if (bestAttack) {
    return {
      type: 'attack',
      attackerId: bestAttack.attackerId,
      targetX: bestAttack.targetX,
      targetZ: bestAttack.targetZ,
    };
  }

  // 4. Move unmoved units toward objectives or unexplored fog
  const objectives = getKnownObjectives(state, aiId);
  const center: Coord = {
    x: Math.floor(state.mapSize / 2),
    z: Math.floor(state.mapSize / 2),
  };

  for (const unit of myUnits) {
    if (unit.hasMoved) continue;
    const validMoves = getValidMoveTiles(state, unit.id);
    if (validMoves.length === 0) continue;

    // If standing on a friendly city that has stars to train, stepping off is extra valuable
    const standingCity = getCityAt(state, unit.x, unit.z);
    const shouldVacateOwnCity = Boolean(
      standingCity &&
        standingCity.ownerId === aiId &&
        state.players[aiId].stars >= 2,
    );

    let bestMove: { x: number; z: number; score: number } | null = null;

    for (const key of validMoves) {
      const coord = parseTileKey(key);
      const tile = getTile(state, coord.x, coord.z);
      if (!tile) continue;

      let score = 0;

      // Stepping directly onto an unoccupied enemy city or neutral village is top priority
      const targetCity = getCityAt(state, coord.x, coord.z);
      if (targetCity && targetCity.ownerId !== aiId) {
        score += targetCity.isCapital ? 220 : 160;
      }
      if (tile.hasVillage) {
        score += 140;
      }

      // Bonus for stepping into attack range of an enemy unit
      const enemyDist = minDistanceToAny(coord, objectives.enemyUnits);
      if (enemyDist !== null && enemyDist <= unit.range && !unit.hasAttacked) {
        score += 55;
      } else if (enemyDist !== null) {
        score += Math.max(0, 28 - enemyDist * 3);
      }

      // Attraction toward known enemy cities and neutral villages
      const enemyCityDist = minDistanceToAny(coord, objectives.enemyCities);
      if (enemyCityDist !== null) {
        score += Math.max(0, 50 - enemyCityDist * 5);
      }
      const villageDist = minDistanceToAny(coord, objectives.villages);
      if (villageDist !== null) {
        score += Math.max(0, 42 - villageDist * 5);
      }

      // Fog scouting bonus
      const reveals = countUnexploredAround(state, aiId, coord.x, coord.z);
      score += reveals * 9;

      // Gentle pull toward the center of the island when no objectives are visible yet
      if (
        objectives.enemyCities.length === 0 &&
        objectives.villages.length === 0 &&
        objectives.enemyUnits.length === 0
      ) {
        const currentCenterDist = chebyshevDistance(unit, center);
        const nextCenterDist = chebyshevDistance(coord, center);
        score += (currentCenterDist - nextCenterDist) * 6;
      }

      if (shouldVacateOwnCity) {
        score += 10;
      }

      // Slight forest defense tiebreaker
      if (tile.terrain === 'forest') {
        score += 1.5;
      }

      if (!bestMove || score > bestMove.score) {
        bestMove = { x: coord.x, z: coord.z, score };
      }
    }

    if (bestMove) {
      return {
        type: 'move',
        unitId: unit.id,
        targetX: bestMove.x,
        targetZ: bestMove.z,
      };
    }
  }

  // 5. Research a useful tech once AI has at least 2 units on the board
  if (myUnits.length >= 2) {
    for (const techId of AI_TECH_PRIORITY) {
      if (canResearchTech(state, aiId, techId).ok) {
        return { type: 'research', techId };
      }
    }
  }

  // 6. Train best affordable unlocked unit in unoccupied AI cities
  const myCities = Object.values(state.cities)
    .filter((c) => c.ownerId === aiId)
    .sort((a, b) => Number(b.isCapital) - Number(a.isCapital) || a.id.localeCompare(b.id));

  for (const city of myCities) {
    for (const unitType of AI_TRAIN_PRIORITY) {
      if (canTrainUnit(state, city.id, unitType).ok) {
        return { type: 'train', cityId: city.id, unitType };
      }
    }
  }

  return { type: 'endTurn' };
}

export function applyAiAction(state: GameState, action: AiAction): GameState {
  switch (action.type) {
    case 'capture':
      return captureAtUnit(state, action.unitId);
    case 'harvest':
      return harvestResource(state, action.x, action.z);
    case 'research':
      return researchTech(state, state.activePlayerId, action.techId);
    case 'train':
      return trainUnit(state, action.cityId, action.unitType);
    case 'attack':
      return attackUnit(state, action.attackerId, action.targetX, action.targetZ);
    case 'move':
      return moveUnit(state, action.unitId, action.targetX, action.targetZ);
    case 'endTurn':
      return endTurn(state);
  }
}

export function isAiActionVisibleToPlayer(
  state: GameState,
  action: AiAction,
  viewerId: string,
): boolean {
  switch (action.type) {
    case 'move': {
      const unit = state.units[action.unitId];
      return Boolean(
        (unit && isTileExplored(state, viewerId, unit.x, unit.z)) ||
          isTileExplored(state, viewerId, action.targetX, action.targetZ),
      );
    }
    case 'attack': {
      const unit = state.units[action.attackerId];
      return Boolean(
        (unit && isTileExplored(state, viewerId, unit.x, unit.z)) ||
          isTileExplored(state, viewerId, action.targetX, action.targetZ),
      );
    }
    case 'capture': {
      const unit = state.units[action.unitId];
      return Boolean(unit && isTileExplored(state, viewerId, unit.x, unit.z));
    }
    case 'train': {
      const city = state.cities[action.cityId];
      return Boolean(city && isTileExplored(state, viewerId, city.x, city.z));
    }
    case 'harvest':
      return isTileExplored(state, viewerId, action.x, action.z);
    case 'research':
    case 'endTurn':
      return false;
  }
}

export function runAiTurn(state: GameState, maxSteps = 50): GameState {
  if (state.winnerId) return state;
  const startingPlayer = state.activePlayerId;
  let current = state;

  for (let step = 0; step < maxSteps; step++) {
    if (current.winnerId || current.activePlayerId !== startingPlayer) {
      return current;
    }
    const action = chooseNextAiAction(current);
    const next = applyAiAction(current, action);
    if (next === current) {
      return endTurn(current);
    }
    current = next;
  }

  return current.activePlayerId === startingPlayer ? endTurn(current) : current;
}

export function getAiUnitTileKeys(state: GameState, playerId: string): string[] {
  return Object.values(state.units)
    .filter((u) => u.ownerId === playerId)
    .map((u) => tileKey(u.x, u.z));
}
