import {
  CITY_DEFENSE_BONUS,
  MEDITATION_RECOVER_BONUS,
  MIND_BENDER_HEAL_HP,
  MOUNTAIN_VISION_RADIUS,
  RECOVER_FRIENDLY_HP,
  RECOVER_NEUTRAL_HP,
  SCOUT_VISION_RADIUS,
  TERRAIN_DEFENSE_BONUS,
  UNIT_STATS,
  VETERAN_KILLS_REQUIRED,
  VETERAN_MAX_HP_BONUS,
  VISION_RADIUS,
  WALL_DEFENSE_BONUS,
} from '../config/constants';
import type { GameState, TileKey, Unit } from '../types/game';
import { chebyshevDistance, getNeighbors8, getTilesInRadius, tileKey } from './coords';
import { getEffectiveUnitStats } from './naval';
import { isTerrainPassableForPlayer, revealHiddenEnemiesNear } from './movement';
import {
  getCityAt,
  getCityIncome,
  getTerritoryOwnerId,
  getTile,
  getUnitAt,
  isTileExplored,
  isUnitVisibleToPlayer,
} from './queries';
import { createRng } from './rng';
import { hasTech } from './tech';
import { evaluateTasksForPlayer, getPlayerStats } from './tasks';
import { revealTilesAround } from './visibility';

export interface CombatPreview {
  attackerId: string;
  defenderId: string;
  damageToDefender: number;
  damageToAttacker: number;
  defenderDies: boolean;
  attackerDies: boolean;
  defenseBonus: number;
  isConversion?: boolean;
  isInfiltrate?: boolean;
  infiltrateCityName?: string;
  stealStars?: number;
  maxRebels?: number;
  splashDamage?: number;
}

export interface RecoverCheckResult {
  ok: boolean;
  healAmount: number;
  reason?: string;
}

export interface DisbandCheckResult {
  ok: boolean;
  refundStars: number;
}

export function getDefenseBonus(state: GameState, defender: Unit): number {
  const city = getCityAt(state, defender.x, defender.z);
  if (city && city.ownerId === defender.ownerId) {
    return city.hasWall ? WALL_DEFENSE_BONUS : CITY_DEFENSE_BONUS;
  }
  const tile = getTile(state, defender.x, defender.z);
  if (!tile) return 1.0;

  if (tile.terrain === 'forest') {
    return hasTech(state, defender.ownerId, 'archery')
      ? TERRAIN_DEFENSE_BONUS.forest
      : 1.0;
  }
  if (tile.terrain === 'mountain') {
    return hasTech(state, defender.ownerId, 'climbing')
      ? TERRAIN_DEFENSE_BONUS.mountain
      : 1.0;
  }
  if (tile.terrain === 'water' || tile.terrain === 'ocean') {
    return hasTech(state, defender.ownerId, 'aquatism')
      ? TERRAIN_DEFENSE_BONUS[tile.terrain]
      : 1.0;
  }
  return 1.0;
}

/**
 * Authentic Battle of Polytopia combat formula (land, naval, ranged, splash, stiff & Mind Bender conversion).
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

  const atkStats = getEffectiveUnitStats(attacker);
  const defStats = getEffectiveUnitStats(defender);

  if (atkStats.isMindBender) {
    return {
      attackerId,
      defenderId,
      damageToDefender: 0,
      damageToAttacker: 0,
      defenderDies: false,
      attackerDies: false,
      defenseBonus: 1.0,
      isConversion: true,
    };
  }

  const defenseBonus = getDefenseBonus(state, defender);
  const attackForce = atkStats.attack * (attacker.hp / attacker.maxHp);
  const defenseForce = defStats.defense * (defender.hp / defender.maxHp) * defenseBonus;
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
    (attackForce / totalDamage) * atkStats.attack * 4.5,
  );
  const defenderDies = defender.hp - damageToDefender <= 0;
  const distance = chebyshevDistance(attacker, defender);
  const inRetaliationRange =
    distance <= defStats.range &&
    !defStats.isMindBender &&
    !defStats.stiff &&
    !atkStats.surprise;

  const damageToAttacker =
    !defenderDies && inRetaliationRange
      ? Math.round((defenseForce / totalDamage) * defStats.defense * 4.5)
      : 0;
  const attackerDies = attacker.hp - damageToAttacker <= 0;
  const splashDamage =
    atkStats.splash && damageToDefender > 0
      ? Math.max(1, Math.floor(damageToDefender / 2))
      : undefined;

  return {
    attackerId,
    defenderId,
    damageToDefender,
    damageToAttacker,
    defenderDies,
    attackerDies,
    defenseBonus,
    splashDamage,
  };
}

export function previewInfiltrate(
  state: GameState,
  attackerId: string,
  targetX: number,
  targetZ: number,
): CombatPreview | null {
  const attacker = state.units[attackerId];
  if (!attacker || attacker.hasAttacked) return null;
  const eff = getEffectiveUnitStats(attacker);
  if (!eff.infiltrate) return null;
  if (chebyshevDistance(attacker, { x: targetX, z: targetZ }) > 1) return null;

  const city = getCityAt(state, targetX, targetZ);
  if (!city || city.ownerId === attacker.ownerId) return null;
  const stealStars = getCityIncome(city, state);
  const maxRebels = Math.min(city.level, 5);

  return {
    attackerId,
    defenderId: city.id,
    damageToDefender: 0,
    damageToAttacker: 0,
    defenderDies: false,
    attackerDies: true,
    defenseBonus: 1.0,
    isInfiltrate: true,
    infiltrateCityName: city.name,
    stealStars,
    maxRebels,
  };
}

export function getValidAttackTargets(state: GameState, unitId: string): TileKey[] {
  if (state.winnerId) return [];
  const unit = state.units[unitId];
  if (!unit) return [];
  if (unit.ownerId !== state.activePlayerId) return [];
  if (unit.hasAttacked) return [];

  const eff = getEffectiveUnitStats(unit);

  // Cloaks & Dinghies target adjacent enemy cities to Infiltrate
  if (eff.infiltrate) {
    const cityTargets: TileKey[] = [];
    for (const n of getNeighbors8(unit.x, unit.z, state.mapSize)) {
      if (!isTileExplored(state, unit.ownerId, n.x, n.z)) continue;
      const city = getCityAt(state, n.x, n.z);
      if (city && city.ownerId !== unit.ownerId) {
        cityTargets.push(tileKey(n.x, n.z));
      }
    }
    return cityTargets;
  }

  if (eff.attack <= 0 && !eff.isMindBender) return [];
  if (eff.noMoveAndAttack && unit.hasMoved) return [];

  const targets: TileKey[] = [];
  for (const coord of getTilesInRadius(unit.x, unit.z, eff.range, state.mapSize)) {
    if (coord.x === unit.x && coord.z === unit.z) continue;
    if (!isTileExplored(state, unit.ownerId, coord.x, coord.z)) continue;
    const occupant = getUnitAt(state, coord.x, coord.z);
    if (
      occupant &&
      occupant.ownerId !== unit.ownerId &&
      isUnitVisibleToPlayer(occupant, unit.ownerId)
    ) {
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

  const attacker = state.units[attackerId];
  const atkStats = getEffectiveUnitStats(attacker);

  // Cloak / Dinghy Infiltrate enemy city: steal full city income, trigger 1-turn Riot,
  // and spawn spread-out Dagger (land) / Pirate (water) rebels (active next turn)
  if (atkStats.infiltrate) {
    const targetCity = getCityAt(state, targetX, targetZ);
    if (!targetCity || targetCity.ownerId === attacker.ownerId) return state;

    const attackerPlayer = state.players[attacker.ownerId];
    const stolenStars = getCityIncome(targetCity, state);
    const maxRebels = Math.min(targetCity.level, 5);

    const nextUnits: Record<string, Unit> = { ...state.units };
    delete nextUnits[attacker.id];

    // Deterministically shuffle adjacent tiles so rebels surround the city across land & water
    const neighbors = [...getNeighbors8(targetX, targetZ, state.mapSize)];
    const rng = createRng(
      (state.seed ^
        (state.turn * 7919) ^
        (targetX * 313) ^
        (targetZ * 977) ^
        state.nextEntityId) >>>
        0,
    );
    for (let i = neighbors.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = neighbors[i];
      neighbors[i] = neighbors[j];
      neighbors[j] = tmp;
    }

    let nextEntityId = state.nextEntityId;
    let spawned = 0;
    const spawnedCoords: Array<{ x: number; z: number }> = [];

    for (const n of neighbors) {
      if (spawned >= maxRebels) break;
      const tile = getTile(state, n.x, n.z);
      if (!tile) continue;
      if (Object.values(nextUnits).some((u) => u.x === n.x && u.z === n.z)) continue;

      let spawnType: 'dagger' | 'pirate' | null = null;
      if (tile.terrain === 'water') {
        spawnType = 'pirate';
      } else if (tile.terrain === 'ocean') {
        if (hasTech(state, attacker.ownerId, 'sailing')) spawnType = 'pirate';
      } else if (isTerrainPassableForPlayer(state, attacker.ownerId, tile.terrain)) {
        spawnType = 'dagger';
      }

      if (!spawnType) continue;
      const stats = UNIT_STATS[spawnType];
      const rebelId = `unit-${nextEntityId}`;
      nextEntityId += 1;
      nextUnits[rebelId] = {
        id: rebelId,
        ownerId: attacker.ownerId,
        homeCityId: attacker.homeCityId,
        type: spawnType,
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
        x: n.x,
        z: n.z,
      };
      spawned += 1;
      spawnedCoords.push(n);
    }

    let nextState: GameState = {
      ...state,
      nextEntityId,
      players: {
        ...state.players,
        [attackerPlayer.id]: {
          ...attackerPlayer,
          stars: attackerPlayer.stars + stolenStars,
        },
      },
      cities: {
        ...state.cities,
        [targetCity.id]: {
          ...targetCity,
          isRioting: true,
        },
      },
      units: nextUnits,
    };

    nextState = revealTilesAround(nextState, attacker.ownerId, targetX, targetZ, VISION_RADIUS);
    for (const c of spawnedCoords) {
      nextState = revealTilesAround(nextState, attacker.ownerId, c.x, c.z, VISION_RADIUS);
    }
    return nextState;
  }

  const defender = getUnitAt(state, targetX, targetZ);
  if (!defender) return state;

  const preview = previewCombat(state, attackerId, defender.id);
  if (!preview) return state;

  const nextUnits: Record<string, Unit> = { ...state.units };

  const markCombatStats = (
    nextState: GameState,
    attackerKillsAdded: number,
    defenderKillsAdded = 0,
    defenderOwnerId?: string,
  ): GameState => {
    const atkPlayer = nextState.players[attacker.ownerId];
    const atkStats = getPlayerStats(atkPlayer);
    const updatedPlayers = {
      ...nextState.players,
      [atkPlayer.id]: {
        ...atkPlayer,
        stats: {
          ...atkStats,
          kills: atkStats.kills + attackerKillsAdded,
          peacefulTurns: 0,
          attackedThisTurn: true,
        },
      },
    };
    if (defenderKillsAdded > 0 && defenderOwnerId && updatedPlayers[defenderOwnerId]) {
      const defPlayer = updatedPlayers[defenderOwnerId];
      const defStats = getPlayerStats(defPlayer);
      updatedPlayers[defenderOwnerId] = {
        ...defPlayer,
        stats: {
          ...defStats,
          kills: defStats.kills + defenderKillsAdded,
        },
      };
    }
    let evaluated: GameState = { ...nextState, players: updatedPlayers };
    evaluated = evaluateTasksForPlayer(evaluated, attacker.ownerId);
    if (defenderKillsAdded > 0 && defenderOwnerId) {
      evaluated = evaluateTasksForPlayer(evaluated, defenderOwnerId);
    }
    return evaluated;
  };

  // Mind Bender converts adjacent enemy unit to the attacker's faction
  if (preview.isConversion) {
    nextUnits[defender.id] = {
      ...defender,
      ownerId: attacker.ownerId,
      homeCityId: attacker.homeCityId,
      hasMoved: true,
      hasAttacked: true,
    };
    nextUnits[attacker.id] = {
      ...attacker,
      hasMoved: true,
      hasAttacked: true,
    };
    return markCombatStats(
      revealTilesAround(
        { ...state, units: nextUnits },
        attacker.ownerId,
        defender.x,
        defender.z,
        VISION_RADIUS,
      ),
      0,
    );
  }

  // Apply Splash damage (Bomber / Juggernaut) to enemies adjacent to the primary target
  let splashKills = 0;
  if (preview.splashDamage && preview.splashDamage > 0) {
    for (const n of getNeighbors8(targetX, targetZ, state.mapSize)) {
      const bystander = getUnitAt(state, n.x, n.z);
      if (
        bystander &&
        bystander.id !== defender.id &&
        bystander.ownerId !== attacker.ownerId
      ) {
        const remainingHp = bystander.hp - preview.splashDamage;
        if (remainingHp <= 0) {
          delete nextUnits[bystander.id];
          splashKills += 1;
        } else {
          nextUnits[bystander.id] = {
            ...bystander,
            hp: remainingHp,
          };
        }
      }
    }
  }

  const distance = chebyshevDistance(attacker, defender);

  if (preview.defenderDies) {
    delete nextUnits[defender.id];
    const promotedKills = attacker.kills + 1 + splashKills;
    const keepsAttack = atkStats.persist;
    const canEscape = atkStats.escape && !attacker.hasEscaped;
    const targetTile = getTile(state, targetX, targetZ);
    const targetIsSea =
      targetTile?.terrain === 'water' || targetTile?.terrain === 'ocean';

    // Determine whether melee attacker can advance onto the conquered tile
    const canEnterTargetTerrain = atkStats.floatOnly
      ? targetIsSea
      : !targetIsSea || Boolean(attacker.shipType);
    const canMeleeAdvance =
      distance <= 1 &&
      canEnterTargetTerrain &&
      !(targetTile?.terrain === 'ocean' && !hasTech(state, attacker.ownerId, 'sailing'));

    if (canMeleeAdvance) {
      const nextShipType =
        attacker.shipType && !targetIsSea ? undefined : attacker.shipType;
      nextUnits[attacker.id] = {
        ...attacker,
        shipType: nextShipType,
        x: targetX,
        z: targetZ,
        kills: promotedKills,
        hasMoved: !canEscape,
        hasAttacked: !keepsAttack,
      };
      const revealedUnits = revealHiddenEnemiesNear(
        nextUnits,
        attacker.ownerId,
        targetX,
        targetZ,
      );
      const radius =
        targetTile?.terrain === 'mountain'
          ? MOUNTAIN_VISION_RADIUS
          : nextShipType === 'scout'
            ? SCOUT_VISION_RADIUS
            : VISION_RADIUS;
      return markCombatStats(
        revealTilesAround(
          { ...state, units: revealedUnits },
          attacker.ownerId,
          targetX,
          targetZ,
          radius,
        ),
        1 + splashKills,
      );
    }

    nextUnits[attacker.id] = {
      ...attacker,
      kills: promotedKills,
      hasMoved: !canEscape,
      hasAttacked: !keepsAttack,
    };
    return markCombatStats(
      {
        ...state,
        units: nextUnits,
      },
      1 + splashKills,
    );
  }

  const defenderEarnedKill = preview.attackerDies;
  nextUnits[defender.id] = {
    ...defender,
    hp: defender.hp - preview.damageToDefender,
    kills: defenderEarnedKill ? defender.kills + 1 : defender.kills,
  };

  if (preview.attackerDies) {
    delete nextUnits[attacker.id];
  } else {
    const canEscape = atkStats.escape && !attacker.hasEscaped;
    nextUnits[attacker.id] = {
      ...attacker,
      hp: attacker.hp - preview.damageToAttacker,
      kills: attacker.kills + splashKills,
      hasMoved: !canEscape,
      hasAttacked: true,
    };
  }

  return markCombatStats(
    {
      ...state,
      units: nextUnits,
    },
    splashKills,
    defenderEarnedKill ? 1 : 0,
    defender.ownerId,
  );
}

export function canMindBendHeal(state: GameState, unitId: string): boolean {
  if (state.winnerId) return false;
  const unit = state.units[unitId];
  if (!unit || unit.shipType || !UNIT_STATS[unit.type].isMindBender) return false;
  if (unit.ownerId !== state.activePlayerId) return false;
  if (unit.hasMoved || unit.hasAttacked) return false;

  for (const n of getNeighbors8(unit.x, unit.z, state.mapSize)) {
    const ally = getUnitAt(state, n.x, n.z);
    if (ally && ally.ownerId === unit.ownerId && ally.hp < ally.maxHp) {
      return true;
    }
  }
  return false;
}

export function mindBendHealAllies(state: GameState, unitId: string): GameState {
  if (!canMindBendHeal(state, unitId)) return state;
  const unit = state.units[unitId];
  const nextUnits = { ...state.units };

  for (const n of getNeighbors8(unit.x, unit.z, state.mapSize)) {
    const ally = getUnitAt(state, n.x, n.z);
    if (ally && ally.ownerId === unit.ownerId && ally.hp < ally.maxHp) {
      nextUnits[ally.id] = {
        ...ally,
        hp: Math.min(ally.maxHp, ally.hp + MIND_BENDER_HEAL_HP),
      };
    }
  }

  nextUnits[unit.id] = {
    ...unit,
    hasMoved: true,
    hasAttacked: true,
  };

  return { ...state, units: nextUnits };
}

export function canDisbandUnit(state: GameState, unitId: string): DisbandCheckResult {
  if (state.winnerId) return { ok: false, refundStars: 0 };
  const unit = state.units[unitId];
  if (!unit || unit.ownerId !== state.activePlayerId) {
    return { ok: false, refundStars: 0 };
  }
  if (unit.hasMoved || unit.hasAttacked) {
    return { ok: false, refundStars: 0 };
  }
  if (!hasTech(state, unit.ownerId, 'free_spirit')) {
    return { ok: false, refundStars: 0 };
  }
  const refundStars = Math.floor(UNIT_STATS[unit.type].cost / 2);
  return { ok: true, refundStars };
}

export function disbandUnit(state: GameState, unitId: string): GameState {
  const check = canDisbandUnit(state, unitId);
  if (!check.ok) return state;

  const unit = state.units[unitId];
  const player = state.players[unit.ownerId];
  const nextUnits = { ...state.units };
  delete nextUnits[unitId];

  return {
    ...state,
    players: {
      ...state.players,
      [player.id]: {
        ...player,
        stars: player.stars + check.refundStars,
      },
    },
    units: nextUnits,
  };
}

export function canRecoverUnit(
  state: GameState,
  unitId: string,
): RecoverCheckResult {
  if (state.winnerId) return { ok: false, healAmount: 0, reason: 'Match has ended' };
  const unit = state.units[unitId];
  if (!unit) return { ok: false, healAmount: 0 };
  if (unit.ownerId !== state.activePlayerId) return { ok: false, healAmount: 0 };
  if (unit.hasMoved || unit.hasAttacked) return { ok: false, healAmount: 0 };
  if (unit.hp >= unit.maxHp) return { ok: false, healAmount: 0 };

  const inFriendlyTerritory =
    getTerritoryOwnerId(state, unit.x, unit.z) === unit.ownerId;
  const meditationBonus = hasTech(state, unit.ownerId, 'meditation')
    ? MEDITATION_RECOVER_BONUS
    : 0;
  const maxHeal =
    (inFriendlyTerritory ? RECOVER_FRIENDLY_HP : RECOVER_NEUTRAL_HP) +
    meditationBonus;
  const healAmount = Math.min(maxHeal, unit.maxHp - unit.hp);

  return { ok: true, healAmount };
}

export function recoverUnit(state: GameState, unitId: string): GameState {
  const check = canRecoverUnit(state, unitId);
  if (!check.ok) return state;

  const unit = state.units[unitId];
  return {
    ...state,
    units: {
      ...state.units,
      [unitId]: {
        ...unit,
        hp: Math.min(unit.maxHp, unit.hp + check.healAmount),
        hasMoved: true,
        hasAttacked: true,
      },
    },
  };
}

export function canPromoteUnit(state: GameState, unitId: string): boolean {
  if (state.winnerId) return false;
  const unit = state.units[unitId];
  if (!unit) return false;
  if (unit.ownerId !== state.activePlayerId) return false;
  if (unit.isVeteran || getEffectiveUnitStats(unit).isStatic) return false;
  return unit.kills >= VETERAN_KILLS_REQUIRED;
}

export function promoteUnit(state: GameState, unitId: string): GameState {
  if (!canPromoteUnit(state, unitId)) return state;
  const unit = state.units[unitId];
  const nextMaxHp = unit.maxHp + VETERAN_MAX_HP_BONUS;

  return {
    ...state,
    units: {
      ...state.units,
      [unitId]: {
        ...unit,
        maxHp: nextMaxHp,
        hp: nextMaxHp,
        isVeteran: true,
      },
    },
  };
}
