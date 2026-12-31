import { SHIP_STATS, TECH_TREE, UNIT_STATS } from '../config/constants';
import type { GameState, Unit, UpgradeableShipType } from '../types/game';
import { hasTech } from './tech';

export interface EffectiveUnitStats {
  label: string;
  attack: number;
  defense: number;
  movement: number;
  range: number;
  persist: boolean;
  escape: boolean;
  noMoveAndAttack: boolean;
  isMindBender: boolean;
  detect: boolean;
  hide: boolean;
  creep: boolean;
  infiltrate: boolean;
  surprise: boolean;
  floatOnly: boolean;
  independent: boolean;
  stiff: boolean;
  splash: boolean;
  scout: boolean;
  isStatic: boolean;
}

export interface ShipUpgradeCheckResult {
  ok: boolean;
  cost: number;
  reason?: string;
}

export function getEffectiveUnitStats(unit: Unit): EffectiveUnitStats {
  if (unit.shipType) {
    const ship = SHIP_STATS[unit.shipType];
    return {
      label: ship.label,
      attack: ship.attack,
      defense: ship.defense,
      movement: ship.movement,
      range: ship.range,
      persist: false,
      escape: false,
      noMoveAndAttack: Boolean(ship.noMoveAndAttack),
      isMindBender: false,
      detect: false,
      hide: Boolean(ship.hide),
      creep: false,
      infiltrate: Boolean(ship.infiltrate),
      surprise: false,
      floatOnly: false,
      independent: Boolean(UNIT_STATS[unit.type].independent),
      stiff: Boolean(ship.stiff),
      splash: Boolean(ship.splash),
      scout: Boolean(ship.scout),
      isStatic: Boolean(ship.isStatic),
    };
  }

  const land = UNIT_STATS[unit.type];
  return {
    label: land.label,
    attack: unit.attack,
    defense: unit.defense,
    movement: unit.movement,
    range: unit.range,
    persist: Boolean(land.persist),
    escape: Boolean(land.escape),
    noMoveAndAttack: Boolean(land.noMoveAndAttack),
    isMindBender: Boolean(land.isMindBender),
    detect: Boolean(land.detect),
    hide: Boolean(land.hide),
    creep: Boolean(land.creep),
    infiltrate: Boolean(land.infiltrate),
    surprise: Boolean(land.surprise),
    floatOnly: Boolean(land.floatOnly),
    independent: Boolean(land.independent),
    stiff: false,
    splash: false,
    scout: Boolean(land.scout),
    isStatic: Boolean(land.isStatic),
  };
}

export function canUpgradeShip(
  state: GameState,
  unitId: string,
  targetShip: UpgradeableShipType,
): ShipUpgradeCheckResult {
  const shipDef = SHIP_STATS[targetShip];
  const cost = shipDef.upgradeCost;

  if (state.winnerId) return { ok: false, cost, reason: 'Match has ended' };
  const unit = state.units[unitId];
  if (!unit || unit.ownerId !== state.activePlayerId) {
    return { ok: false, cost, reason: 'Not your unit' };
  }
  if (unit.shipType !== 'raft') {
    return { ok: false, cost, reason: 'Only Rafts can upgrade' };
  }
  if (!hasTech(state, unit.ownerId, shipDef.requiredTech)) {
    return {
      ok: false,
      cost,
      reason: `Requires ${TECH_TREE[shipDef.requiredTech].name}`,
    };
  }
  const player = state.players[unit.ownerId];
  if (!player || player.stars < cost) {
    return { ok: false, cost, reason: `Need ${cost} ★` };
  }
  return { ok: true, cost };
}

export function upgradeShip(
  state: GameState,
  unitId: string,
  targetShip: UpgradeableShipType,
): GameState {
  const check = canUpgradeShip(state, unitId, targetShip);
  if (!check.ok) return state;

  const unit = state.units[unitId];
  const player = state.players[unit.ownerId];

  return {
    ...state,
    players: {
      ...state.players,
      [player.id]: {
        ...player,
        stars: player.stars - check.cost,
      },
    },
    units: {
      ...state.units,
      [unitId]: {
        ...unit,
        shipType: targetShip,
      },
    },
  };
}
