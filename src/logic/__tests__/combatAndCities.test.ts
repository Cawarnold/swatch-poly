import { describe, expect, it } from 'vitest';
import type { GameState } from '../../types/game';
import {
  canCaptureAtUnit,
  canHarvestResource,
  captureAtUnit,
  getPopulationForNextLevel,
  harvestResource,
} from '../cities';
import { attackUnit, getValidAttackTargets, previewCombat } from '../combat';
import { tileKey } from '../coords';
import { endTurn, canTrainUnit, trainUnit } from '../economy';
import { createInitialGame } from '../mapGen';
import { moveUnit } from '../movement';
import {
  getCityAt,
  getCityUnitCount,
  getPlayerIncome,
  getUnitAt,
  isTileExplored,
} from '../queries';

function createCombatArena(): GameState {
  const base = createInitialGame(100);
  // Place p1 warrior at (4,4) on plains, p2 warrior at (5,4) on plains, both explored
  const k1 = tileKey(4, 4);
  const k2 = tileKey(5, 4);
  const k3 = tileKey(6, 4);
  return {
    ...base,
    tiles: {
      ...base.tiles,
      [k1]: { x: 4, z: 4, terrain: 'plains' },
      [k2]: { x: 5, z: 4, terrain: 'plains' },
      [k3]: { x: 6, z: 4, terrain: 'forest' },
    },
    players: {
      ...base.players,
      p1: {
        ...base.players.p1,
        exploredTiles: {
          ...base.players.p1.exploredTiles,
          [k1]: true,
          [k2]: true,
          [k3]: true,
        },
      },
    },
    units: {
      ...base.units,
      'unit-1': { ...base.units['unit-1'], x: 4, z: 4, hp: 10, hasMoved: false, hasAttacked: false },
      'unit-2': { ...base.units['unit-2'], x: 5, z: 4, hp: 10, hasMoved: false, hasAttacked: false },
    },
  };
}

describe('combat', () => {
  it('computes Polytopia attack and retaliation math with terrain defense bonus', () => {
    const arena = createCombatArena();

    // Equal full-HP Warriors on plains: 5 dealt, 5 retaliation
    const plainsPreview = previewCombat(arena, 'unit-1', 'unit-2');
    expect(plainsPreview).toEqual({
      attackerId: 'unit-1',
      defenderId: 'unit-2',
      damageToDefender: 5,
      damageToAttacker: 5,
      defenderDies: false,
      attackerDies: false,
      defenseBonus: 1.0,
    });

    // Defender on forest WITH Archery (1.5x defense bonus): 4 dealt, 5 retaliation
    const forestArena: GameState = {
      ...arena,
      players: {
        ...arena.players,
        p2: { ...arena.players.p2, unlockedTechs: { hunting: true, archery: true } },
      },
      tiles: {
        ...arena.tiles,
        [tileKey(5, 4)]: { x: 5, z: 4, terrain: 'forest' },
      },
    };
    const forestPreview = previewCombat(forestArena, 'unit-1', 'unit-2');
    expect(forestPreview?.defenseBonus).toBe(1.5);
    expect(forestPreview?.damageToDefender).toBe(4);
    expect(forestPreview?.damageToAttacker).toBe(5);
  });

  it('applies non-lethal combat damage and retaliation, exhausting attacker', () => {
    const arena = createCombatArena();
    expect(getValidAttackTargets(arena, 'unit-1')).toEqual([tileKey(5, 4)]);

    const after = attackUnit(arena, 'unit-1', 5, 4);
    expect(after.units['unit-2'].hp).toBe(5);
    expect(after.units['unit-1'].hp).toBe(5);
    expect(after.units['unit-1'].hasMoved).toBe(true);
    expect(after.units['unit-1'].hasAttacked).toBe(true);
    expect(after.units['unit-1'].x).toBe(4);
  });

  it('advances melee attacker onto tile and reveals fog when killing defender', () => {
    const arena = createCombatArena();
    const weakened: GameState = {
      ...arena,
      units: {
        ...arena.units,
        'unit-2': { ...arena.units['unit-2'], hp: 3 },
      },
    };

    const after = attackUnit(weakened, 'unit-1', 5, 4);
    expect(after.units['unit-2']).toBeUndefined();
    expect(after.units['unit-1'].hp).toBe(10); // no retaliation on kill
    expect(after.units['unit-1'].x).toBe(5);
    expect(after.units['unit-1'].z).toBe(4);
    expect(isTileExplored(after, 'p1', 6, 5)).toBe(true);
  });

  it('allows moving adjacent to an enemy and attacking on the same turn', () => {
    const arena = createCombatArena();
    const spaced: GameState = {
      ...arena,
      tiles: {
        ...arena.tiles,
        [tileKey(3, 4)]: { x: 3, z: 4, terrain: 'plains' },
      },
      units: {
        ...arena.units,
        'unit-1': { ...arena.units['unit-1'], x: 3, z: 4 },
      },
    };

    const moved = moveUnit(spaced, 'unit-1', 4, 4);
    expect(moved.units['unit-1'].hasMoved).toBe(true);
    expect(moved.units['unit-1'].hasAttacked).toBe(false);
    expect(getValidAttackTargets(moved, 'unit-1')).toEqual([tileKey(5, 4)]);

    const attacked = attackUnit(moved, 'unit-1', 5, 4);
    expect(attacked.units['unit-2'].hp).toBe(5);
    expect(attacked.units['unit-1'].hasAttacked).toBe(true);
  });

  it('frees the exact home town unit slot when a unit is killed in combat', () => {
    const arena = createCombatArena();
    // Give p2 a second town (city-3) and 2 units belonging to city-2 + 1 unit belonging to city-3
    const setup: GameState = {
      ...arena,
      nextEntityId: 5,
      cities: {
        ...arena.cities,
        'city-3': {
          id: 'city-3',
          ownerId: 'p2',
          name: 'Valen',
          level: 1,
          population: 0,
          isCapital: false,
          hasWorkshop: false,
          hasWall: false,
          borderRadius: 1,
          parks: 0,
          pendingRewards: [],
          x: 8,
          z: 2,
        },
      },
      players: {
        ...arena.players,
        p2: { ...arena.players.p2, stars: 10 },
      },
      units: {
        'unit-1': { ...arena.units['unit-1'], x: 4, z: 4, hp: 10 },
        'unit-2': {
          ...arena.units['unit-2'],
          homeCityId: 'city-2',
          x: 5,
          z: 4,
          hp: 3, // will die when attacked by unit-1
        },
        'unit-3': {
          ...arena.units['unit-2'],
          id: 'unit-3',
          homeCityId: 'city-2',
          x: 6,
          z: 6,
          hp: 10,
        },
        'unit-4': {
          ...arena.units['unit-2'],
          id: 'unit-4',
          homeCityId: 'city-3',
          x: 8,
          z: 3,
          hp: 10,
        },
      },
    };

    expect(getCityUnitCount(setup, 'city-2')).toBe(2);
    expect(getCityUnitCount(setup, 'city-3')).toBe(1);

    // P1 kills unit-2 (which belonged to city-2)
    const afterKill = attackUnit(setup, 'unit-1', 5, 4);
    expect(afterKill.units['unit-2']).toBeUndefined();
    expect(getCityUnitCount(afterKill, 'city-2')).toBe(1); // freed 1 slot on city-2!
    expect(getCityUnitCount(afterKill, 'city-3')).toBe(1); // city-3 untouched

    // On P2's turn, city-2 can now train a replacement warrior
    const p2Turn = endTurn(afterKill);
    expect(canTrainUnit(p2Turn, 'city-2', 'warrior').ok).toBe(true);
    const replaced = trainUnit(p2Turn, 'city-2', 'warrior');
    expect(getCityUnitCount(replaced, 'city-2')).toBe(2);
  });
});

describe('villages, city capture & resource harvesting', () => {
  it('captures a neutral village on the turn after moving onto it and claims 3x3 territory', () => {
    const game = createInitialGame(2026);
    const u1 = game.units['unit-1'];
    const villageCoord = { x: u1.x + 1, z: u1.z };
    const villageKey = tileKey(villageCoord.x, villageCoord.z);

    const setup: GameState = {
      ...game,
      tiles: {
        ...game.tiles,
        [villageKey]: {
          x: villageCoord.x,
          z: villageCoord.z,
          terrain: 'plains',
          hasVillage: true,
        },
      },
    };

    const moved = moveUnit(setup, 'unit-1', villageCoord.x, villageCoord.z);
    // Cannot capture on the same turn after moving
    expect(canCaptureAtUnit(moved, 'unit-1').ok).toBe(false);

    // Advance full round back to p1
    const nextRound = endTurn(endTurn(moved));
    expect(canCaptureAtUnit(nextRound, 'unit-1')).toMatchObject({ ok: true, kind: 'village' });

    const captured = captureAtUnit(nextRound, 'unit-1');
    expect(captured.tiles[villageKey].hasVillage).toBeUndefined();
    const newCity = getCityAt(captured, villageCoord.x, villageCoord.z);
    expect(newCity).toBeDefined();
    expect(newCity?.ownerId).toBe('p1');
    expect(newCity?.isCapital).toBe(false);
    expect(getPlayerIncome(captured, 'p1')).toBe(3); // +2 capital +1 new city
    expect(captured.units['unit-1'].hasMoved).toBe(true);
    expect(captured.units['unit-1'].hasAttacked).toBe(true);
    expect(captured.tiles[villageKey].territoryCityId).toBe(newCity?.id);
  });

  it('captures an enemy city and transfers ownership', () => {
    const game = createInitialGame(2026);
    const enemyCity = game.cities['city-2'];
    const setup: GameState = {
      ...game,
      units: {
        'unit-1': {
          ...game.units['unit-1'],
          x: enemyCity.x,
          z: enemyCity.z,
          hasMoved: false,
          hasAttacked: false,
        },
      },
    };

    expect(canCaptureAtUnit(setup, 'unit-1')).toMatchObject({ ok: true, kind: 'city' });
    const captured = captureAtUnit(setup, 'unit-1');
    expect(captured.cities['city-2'].ownerId).toBe('p1');
    expect(getUnitAt(captured, enemyCity.x, enemyCity.z)?.hasAttacked).toBe(true);
  });

  it('harvests resources in owned territory and levels up the city at level+1 population', () => {
    const game = createInitialGame(2026);
    const resourceTiles = Object.values(game.tiles).filter(
      (t) => t.territoryCityId === 'city-1' && t.resource === 'fruit',
    );
    expect(resourceTiles.length).toBeGreaterThanOrEqual(2);
    expect(getPopulationForNextLevel(1)).toBe(2);

    // Harvest 1st resource: 5 -> 3 stars, pop 0 -> 1, still Lv 1
    const t1 = resourceTiles[0];
    expect(canHarvestResource(game, t1.x, t1.z).ok).toBe(true);
    const afterFirst = harvestResource(game, t1.x, t1.z);
    expect(afterFirst.players.p1.stars).toBe(3);
    expect(afterFirst.tiles[tileKey(t1.x, t1.z)].resource).toBeUndefined();
    expect(afterFirst.cities['city-1'].level).toBe(1);
    expect(afterFirst.cities['city-1'].population).toBe(1);

    // Harvest 2nd resource: 3 -> 1 star, pop hits 2 -> levels up to Lv 2 (pop resets to 0), income +3/turn
    const t2 = resourceTiles[1];
    const afterSecond = harvestResource(afterFirst, t2.x, t2.z);
    expect(afterSecond.players.p1.stars).toBe(1);
    expect(afterSecond.cities['city-1'].level).toBe(2);
    expect(afterSecond.cities['city-1'].population).toBe(0);
    expect(getPlayerIncome(afterSecond, 'p1')).toBe(3);
  });

  it('rejects harvesting resources outside owned territory', () => {
    const game = createInitialGame(2026);
    const enemyResource = Object.values(game.tiles).find(
      (t) => t.territoryCityId === 'city-2' && Boolean(t.resource),
    );
    expect(enemyResource).toBeDefined();
    const exploredState: GameState = {
      ...game,
      players: {
        ...game.players,
        p1: {
          ...game.players.p1,
          exploredTiles: {
            ...game.players.p1.exploredTiles,
            [tileKey(enemyResource!.x, enemyResource!.z)]: true,
          },
        },
      },
    };
    expect(canHarvestResource(exploredState, enemyResource!.x, enemyResource!.z).ok).toBe(false);
  });
});
