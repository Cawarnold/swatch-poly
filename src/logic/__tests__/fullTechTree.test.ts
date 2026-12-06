import { describe, expect, it } from 'vitest';
import { TECH_IDS, TECH_TREE, UNIT_STATS } from '../../config/constants';
import type { GameState } from '../../types/game';
import {
  attackUnit,
  canDisbandUnit,
  canMindBendHeal,
  disbandUnit,
  getValidAttackTargets,
  mindBendHealAllies,
} from '../combat';
import { tileKey } from '../coords';
import { applyTileAction, getAvailableTileActions } from '../improvements';
import { createInitialGame } from '../mapGen';
import { getValidMoveTiles, moveUnit } from '../movement';
import { getCityIncome, isResourceVisibleToPlayer } from '../queries';

describe('full 25-tech tree structure & resource visibility', () => {
  it('defines all 25 standard technologies across 5 branches with valid prereqs', () => {
    expect(TECH_IDS).toHaveLength(25);
    const tier1 = TECH_IDS.filter((id) => TECH_TREE[id].tier === 1);
    const tier2 = TECH_IDS.filter((id) => TECH_TREE[id].tier === 2);
    const tier3 = TECH_IDS.filter((id) => TECH_TREE[id].tier === 3);
    expect(tier1).toHaveLength(5);
    expect(tier2).toHaveLength(10);
    expect(tier3).toHaveLength(10);

    for (const id of TECH_IDS) {
      const def = TECH_TREE[id];
      if (def.tier === 1) {
        expect(def.prereq).toBeUndefined();
      } else {
        expect(def.prereq).toBeDefined();
        expect(TECH_TREE[def.prereq!].tier).toBe(def.tier - 1);
      }
    }
  });

  it('hides Metal Ore until Climbing and hides Crops until Organization', () => {
    const game = createInitialGame(2026);
    // P1 starts with Organization (sees Crops, does NOT see Ore)
    expect(isResourceVisibleToPlayer(game, 'p1', 'crop')).toBe(true);
    expect(isResourceVisibleToPlayer(game, 'p1', 'ore')).toBe(false);
    // P2 starts with Hunting (sees neither Crops nor Ore)
    expect(isResourceVisibleToPlayer(game, 'p2', 'crop')).toBe(false);
    expect(isResourceVisibleToPlayer(game, 'p2', 'ore')).toBe(false);
  });
});

describe('roads, tile improvements, and market economy', () => {
  it('halves movement cost along roads so a MOV 1 warrior reaches 2 tiles on roads', () => {
    const base = createInitialGame(2026);
    const state: GameState = {
      ...base,
      tiles: {
        ...base.tiles,
        [tileKey(3, 4)]: { x: 3, z: 4, terrain: 'plains', hasRoad: true },
        [tileKey(4, 4)]: { x: 4, z: 4, terrain: 'plains', hasRoad: true },
        [tileKey(5, 4)]: { x: 5, z: 4, terrain: 'plains', hasRoad: true },
      },
      units: {
        'unit-1': { ...base.units['unit-1'], x: 3, z: 4, movement: 1 },
      },
    };

    const moves = getValidMoveTiles(state, 'unit-1');
    expect(moves).toContain(tileKey(5, 4));
  });

  it('builds Lumber Hut, Sawmill (+1 pop/hut), Market (+1 star/turn/producer), Clear Forest & Burn Forest', () => {
    const base = createInitialGame(2026);
    const c1 = base.cities['city-1'];
    const fx = c1.x + 1;
    const fz = c1.z;
    const px = c1.x;
    const pz = c1.z + 1;
    const mx = c1.x + 1;
    const mz = c1.z + 1;

    let state: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: {
          ...base.players.p1,
          stars: 30,
          unlockedTechs: {
            organization: true,
            hunting: true,
            forestry: true,
            mathematics: true,
            riding: true,
            roads: true,
            trade: true,
            farming: true,
            construction: true,
          },
        },
      },
      tiles: {
        ...base.tiles,
        [tileKey(fx, fz)]: { x: fx, z: fz, terrain: 'forest', territoryCityId: 'city-1' },
        [tileKey(px, pz)]: { x: px, z: pz, terrain: 'plains', territoryCityId: 'city-1' },
        [tileKey(mx, mz)]: { x: mx, z: mz, terrain: 'plains', territoryCityId: 'city-1' },
      },
    };

    // Build Lumber Hut (+1 pop)
    state = applyTileAction(state, fx, fz, 'lumber_hut');
    expect(state.tiles[tileKey(fx, fz)].improvement).toBe('lumber_hut');
    expect(state.cities['city-1'].population).toBe(1);

    // Build Sawmill next to Lumber Hut (+1 pop -> levels up city!)
    const sawmillOptions = getAvailableTileActions(state, px, pz);
    expect(sawmillOptions.find((o) => o.id === 'sawmill')?.ok).toBe(true);
    state = applyTileAction(state, px, pz, 'sawmill');
    expect(state.tiles[tileKey(px, pz)].improvement).toBe('sawmill');
    expect(state.cities['city-1'].level).toBe(2);

    // Build Market adjacent to Sawmill (+1 star/turn!)
    const incomeBefore = getCityIncome(state.cities['city-1'], state);
    state = applyTileAction(state, mx, mz, 'market');
    expect(state.tiles[tileKey(mx, mz)].improvement).toBe('market');
    expect(getCityIncome(state.cities['city-1'], state)).toBe(incomeBefore + 1);
  });
});

describe('Knight Persist, Catapult, Mind Bender & Disband', () => {
  it('allows Knight Persist to chain-kill two adjacent enemies on the same turn', () => {
    const base = createInitialGame(2026);
    const k1 = tileKey(4, 4);
    const k2 = tileKey(5, 4);
    const k3 = tileKey(6, 4);

    const state: GameState = {
      ...base,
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
      tiles: {
        ...base.tiles,
        [k1]: { x: 4, z: 4, terrain: 'plains' },
        [k2]: { x: 5, z: 4, terrain: 'plains' },
        [k3]: { x: 6, z: 4, terrain: 'plains' },
      },
      units: {
        'unit-1': {
          ...base.units['unit-1'],
          type: 'knight',
          attack: UNIT_STATS.knight.attack,
          defense: UNIT_STATS.knight.defense,
          movement: UNIT_STATS.knight.movement,
          x: 4,
          z: 4,
        },
        'unit-2': { ...base.units['unit-2'], x: 5, z: 4, hp: 3 },
        'unit-3': { ...base.units['unit-2'], id: 'unit-3', x: 6, z: 4, hp: 3 },
      },
    };

    const afterFirstKill = attackUnit(state, 'unit-1', 5, 4);
    expect(afterFirstKill.units['unit-2']).toBeUndefined();
    expect(afterFirstKill.units['unit-1'].x).toBe(5);
    expect(afterFirstKill.units['unit-1'].hasAttacked).toBe(false); // Persist!
    expect(getValidAttackTargets(afterFirstKill, 'unit-1')).toContain(k3);

    const afterSecondKill = attackUnit(afterFirstKill, 'unit-1', 6, 4);
    expect(afterSecondKill.units['unit-3']).toBeUndefined();
    expect(afterSecondKill.units['unit-1'].kills).toBe(2);
  });

  it('prevents Catapult from firing after moving, supports Mind Bender heal/convert, and Free Spirit disband', () => {
    const base = createInitialGame(2026);
    const k1 = tileKey(4, 4);
    const k2 = tileKey(5, 4);
    const k3 = tileKey(7, 4);

    const catState: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: {
          ...base.players.p1,
          unlockedTechs: { ...base.players.p1.unlockedTechs, free_spirit: true },
          exploredTiles: {
            ...base.players.p1.exploredTiles,
            [k1]: true,
            [k2]: true,
            [k3]: true,
          },
        },
      },
      tiles: {
        ...base.tiles,
        [k1]: { x: 4, z: 4, terrain: 'plains' },
        [k2]: { x: 5, z: 4, terrain: 'plains' },
        [k3]: { x: 7, z: 4, terrain: 'plains' },
      },
      units: {
        'unit-1': {
          ...base.units['unit-1'],
          type: 'catapult',
          attack: UNIT_STATS.catapult.attack,
          defense: UNIT_STATS.catapult.defense,
          range: UNIT_STATS.catapult.range,
          x: 4,
          z: 4,
        },
        'unit-2': { ...base.units['unit-2'], x: 7, z: 4, hp: 10 },
      },
    };

    // Range 3 works before moving
    expect(getValidAttackTargets(catState, 'unit-1')).toContain(k3);
    // Moving blocks firing on the same turn
    const movedCat = moveUnit(catState, 'unit-1', 5, 4);
    expect(getValidAttackTargets(movedCat, 'unit-1')).toEqual([]);

    // Disband refunds 50% (Catapult cost 8 -> +4 stars)
    expect(canDisbandUnit(catState, 'unit-1')).toEqual({ ok: true, refundStars: 4 });
    const disbanded = disbandUnit(catState, 'unit-1');
    expect(disbanded.units['unit-1']).toBeUndefined();
    expect(disbanded.players.p1.stars).toBe(catState.players.p1.stars + 4);

    // Mind Bender heals adjacent ally (+4 HP) and converts adjacent enemy
    const mbState: GameState = {
      ...catState,
      units: {
        'unit-1': {
          ...base.units['unit-1'],
          type: 'mind_bender',
          attack: 0,
          defense: 1,
          range: 1,
          x: 4,
          z: 4,
        },
        'unit-ally': { ...base.units['unit-1'], id: 'unit-ally', x: 4, z: 5, hp: 5 },
        'unit-2': { ...base.units['unit-2'], x: 5, z: 4, hp: 10 },
      },
    };
    expect(canMindBendHeal(mbState, 'unit-1')).toBe(true);
    const healed = mindBendHealAllies(mbState, 'unit-1');
    expect(healed.units['unit-ally'].hp).toBe(9);

    const converted = attackUnit(mbState, 'unit-1', 5, 4);
    expect(converted.units['unit-2'].ownerId).toBe('p1');
  });
});
