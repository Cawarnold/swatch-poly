import {
  CITY_DEFENSE_BONUS,
  MOUNTAIN_VISION_RADIUS,
  TERRAIN_DEFENSE_BONUS,
  VISION_RADIUS,
} from '../config/constants';
import type { GameState, TileKey, Unit } from '../types/game';
import { chebyshevDistance, getTilesInRadius, tileKey } from './coords';
import { getCityAt, getTile, getUnitAt, isTileExplored } from './queries';
import { revealTilesAround } from './visibility';

export interface CombatPreview {
  attackerId: string;
  defenderId: string;
  damageToDefender: number;
  damageToAttacker: number;
  defenderDies: boolean;
  attackerDies: boolean;
  defenseBonus: number;
}

export function getDefenseBonus(state: GameState, defender: Unit): number {
  const city = getCityAt(state, defender.x, defender.z);
  if (city && city.ownerId === defender.ownerId) {
    return CITY_DEFENSE_BONUS;
  }
  const tile = getTile(state, defender.x, defender.z);
  return tile ? TERRAIN_DEFENSE_BONUS[tile.terrain] : 1.0;
}

/**
 * Authentic Battle of Polytopia combat formula (supporting melee & ranged units).
 */
export function previewCombat(
  state: GameState,
  attackerId: string,
  defenderId: string,
): CombatPreview | null {
  const attacker = state.units[attackerId];
  const defender = state.units[defenderId];
  if (!attacker || !defender) return null;
  if (attacker.ownerId === defender.ownerId) return null;

  const defenseBonus = getDefenseBonus(state, defender);
  const attackForce = attacker.attack * (attacker.hp / attacker.maxHp);
  const defenseForce = defender.defense * (defender.hp / defender.maxHp) * defenseBonus;
  const totalDamage = attackForce + defenseForce;

  if (totalDamage <= 0) {
    return {
      attackerId,
      defenderId,
      damageToDefender: 0,
      damageToAttacker: 0,
      defenderDies: false,
      attackerDies: false,
      defenseBonus,
    };
  }

  const damageToDefender = Math.round(
    (attackForce / totalDamage) * attacker.attack * 4.5,
  );
  const defenderDies = defender.hp - damageToDefender <= 0;
  const distance = chebyshevDistance(attacker, defender);
  const inRetaliationRange = distance <= defender.range;

  const damageToAttacker =
    !defenderDies && inRetaliationRange
      ? Math.round((defenseForce / totalDamage) * defender.defense * 4.5)
      : 0;
  const attackerDies = attacker.hp - damageToAttacker <= 0;

  return {
    attackerId,
    defenderId,
    damageToDefender,
    damageToAttacker,
    defenderDies,
    attackerDies,
    defenseBonus,
  };
}

export function getValidAttackTargets(state: GameState, unitId: string): TileKey[] {
  if (state.winnerId) return [];
  const unit = state.units[unitId];
  if (!unit) return [];
  if (unit.ownerId !== state.activePlayerId) return [];
  if (unit.hasAttacked) return [];

  const targets: TileKey[] = [];
  for (const coord of getTilesInRadius(unit.x, unit.z, unit.range, state.mapSize)) {
    if (coord.x === unit.x && coord.z === unit.z) continue;
    if (!isTileExplored(state, unit.ownerId, coord.x, coord.z)) continue;
    const occupant = getUnitAt(state, coord.x, coord.z);
    if (occupant && occupant.ownerId !== unit.ownerId) {
      targets.push(tileKey(coord.x, coord.z));
    }
  }
  return targets;
}

export function attackUnit(
  state: GameState,
  attackerId: string,
  targetX: number,
  targetZ: number,
): GameState {
  const targetKey = tileKey(targetX, targetZ);
  if (!getValidAttackTargets(state, attackerId).includes(targetKey)) {
    return state;
  }

  const defender = getUnitAt(state, targetX, targetZ);
  if (!defender) return state;

  const preview = previewCombat(state, attackerId, defender.id);
  if (!preview) return state;

  const attacker = state.units[attackerId];
  const distance = chebyshevDistance(attacker, defender);
  const nextUnits: Record<string, Unit> = { ...state.units };

  if (preview.defenderDies) {
    delete nextUnits[defender.id];

    // Melee units advance onto the conquered tile; ranged units hold their firing tile
    if (distance <= 1) {
      nextUnits[attacker.id] = {
        ...attacker,
        x: targetX,
        z: targetZ,
        hasMoved: true,
        hasAttacked: true,
      };
      const tile = getTile(state, targetX, targetZ);
      const radius =
        tile?.terrain === 'mountain' ? MOUNTAIN_VISION_RADIUS : VISION_RADIUS;
      return revealTilesAround(
        { ...state, units: nextUnits },
        attacker.ownerId,
        targetX,
        targetZ,
        radius,
      );
    }

    nextUnits[attacker.id] = {
      ...attacker,
      hasMoved: true,
      hasAttacked: true,
    };
    return {
      ...state,
      units: nextUnits,
    };
  }

  // Defender survives and retaliates (if attacker is within defender's range)
  nextUnits[defender.id] = {
    ...defender,
    hp: defender.hp - preview.damageToDefender,
  };

  if (preview.attackerDies) {
    delete nextUnits[attacker.id];
  } else {
    nextUnits[attacker.id] = {
      ...attacker,
      hp: attacker.hp - preview.damageToAttacker,
      hasMoved: true,
      hasAttacked: true,
    };
  }

  return {
    ...state,
    units: nextUnits,
  };
}
