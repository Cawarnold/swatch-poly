import { describe, expect, it } from 'vitest';
import { UNIT_STATS } from '../../config/constants';
import type { GameState } from '../../types/game';
import { attackUnit, getValidAttackTargets, previewCombat } from '../combat';
import { tileKey } from '../coords';
import { canTrainUnit, trainUnit } from '../economy';
import { createInitialGame } from '../mapGen';
import { getValidMoveTiles, moveUnit } from '../movement';
import { isTileExplored } from '../queries';
import { deserializeGameState, serializeGameState } from '../saveLoad';
import { canResearchTech, getTechCost, hasTech, researchTech } from '../tech';

describe('tech tree & terrain unlocks', () => {
  it('scales tech costs by tier (5/6/7 at 1 city, +1/+2/+3 per city) and applies Philosophy Literacy', () => {
    const state1City = createInitialGame(2026);
    // 1 city: Tier 1 = 5, Tier 2 = 6, Tier 3 = 7
    expect(getTechCost(state1City, 'p1', 'climbing')).toBe(5);
    expect(getTechCost(state1City, 'p1', 'fishing')).toBe(5);
    expect(getTechCost(state1City, 'p1', 'sailing')).toBe(6);
    expect(getTechCost(state1City, 'p1', 'meditation')).toBe(6);
    expect(getTechCost(state1City, 'p1', 'smithery')).toBe(7);
    expect(getTechCost(state1City, 'p1', 'philosophy')).toBe(7);

    // 2 cities (+1 city): Tier 1 = 6 (+1), Tier 2 = 8 (+2), Tier 3 = 10 (+3)
    const state2Cities: GameState = {
      ...state1City,
      cities: {
        ...state1City.cities,
        'city-3': {
          ...state1City.cities['city-1'],
          id: 'city-3',
          name: 'Valen',
          isCapital: false,
          x: 6,
          z: 2,
        },
      },
    };
    expect(getTechCost(state2Cities, 'p1', 'climbing')).toBe(6);
    expect(getTechCost(state2Cities, 'p1', 'mining')).toBe(8);
    expect(getTechCost(state2Cities, 'p1', 'philosophy')).toBe(10);

    // 3 cities (+2 cities): Tier 1 = 7, Tier 2 = 10, Tier 3 = 13
    const state3Cities: GameState = {
      ...state2Cities,
      cities: {
        ...state2Cities.cities,
        'city-4': {
          ...state1City.cities['city-1'],
          id: 'city-4',
          name: 'Nordia',
          isCapital: false,
          x: 2,
          z: 7,
        },
      },
    };
    expect(getTechCost(state3Cities, 'p1', 'riding')).toBe(7);
    expect(getTechCost(state3Cities, 'p1', 'mining')).toBe(10);
    expect(getTechCost(state3Cities, 'p1', 'philosophy')).toBe(13);

    // Literacy (Philosophy) reduces all tech costs by 33%, rounded up (matching exact Polytopia table)
    const withPhilosophy: GameState = {
      ...state3Cities,
      players: {
        ...state3Cities.players,
        p1: {
          ...state3Cities.players.p1,
          unlockedTechs: { climbing: true, meditation: true, philosophy: true },
        },
      },
    };
    // 3 cities: T1 7 -> 5, T2 10 -> 7, T3 13 -> 9
    expect(getTechCost(withPhilosophy, 'p1', 'riding')).toBe(5);
    expect(getTechCost(withPhilosophy, 'p1', 'mining')).toBe(7);
    expect(getTechCost(withPhilosophy, 'p1', 'philosophy')).toBe(9);

    // 0 cities: raw 4 -> 3 with Literacy
    const state0Cities: GameState = {
      ...withPhilosophy,
      cities: { 'city-2': state1City.cities['city-2'] },
    };
    expect(getTechCost(state0Cities, 'p1', 'riding')).toBe(3);
  });

  it('enforces tech costs, prerequisites, and unlocks mountain climbing + 5x5 vision', () => {
    let state = createInitialGame(2026);
    expect(getTechCost(state, 'p1', 'climbing')).toBe(5);
    expect(getTechCost(state, 'p1', 'smithery')).toBe(7);

    // Smithery requires Climbing first
    expect(canResearchTech(state, 'p1', 'smithery').ok).toBe(false);
    expect(canResearchTech(state, 'p1', 'climbing').ok).toBe(true);

    // Research Climbing (5 -> 0 stars)
    state = researchTech(state, 'p1', 'climbing');
    expect(hasTech(state, 'p1', 'climbing')).toBe(true);
    expect(state.players.p1.stars).toBe(0);

    // Place a mountain adjacent to unit-1 and verify climbing + radius 2 vision
    const u1 = state.units['unit-1'];
    const mx = u1.x + 1;
    const mz = u1.z;
    const withMountain: GameState = {
      ...state,
      tiles: {
        ...state.tiles,
        [tileKey(mx, mz)]: { x: mx, z: mz, terrain: 'mountain' },
      },
    };

    expect(getValidMoveTiles(withMountain, 'unit-1')).toContain(tileKey(mx, mz));
    const climbed = moveUnit(withMountain, 'unit-1', mx, mz);
    // Radius 2 reveals tile at (mx + 2, mz + 2)
    expect(isTileExplored(climbed, 'p1', mx + 2, mz + 2)).toBe(true);
  });

  it('requires an owned Port to embark into shallow water', () => {
    let state = createInitialGame(2026);
    const c1 = state.cities['city-1'];
    state = {
      ...state,
      players: {
        ...state.players,
        p1: { ...state.players.p1, stars: 20, unlockedTechs: { organization: true, fishing: true } },
      },
      tiles: {
        ...state.tiles,
        [tileKey(3, 3)]: { x: 3, z: 3, terrain: 'plains', territoryCityId: c1.id },
        [tileKey(4, 3)]: { x: 4, z: 3, terrain: 'water', territoryCityId: c1.id },
      },
      units: {
        ...state.units,
        'unit-1': { ...state.units['unit-1'], x: 3, z: 3 },
      },
    };

    // Open water without a Port is impassable for a land unit
    expect(getValidMoveTiles(state, 'unit-1')).not.toContain(tileKey(4, 3));

    // Building a Port allows embarking into a Raft
    const withPort: GameState = {
      ...state,
      tiles: {
        ...state.tiles,
        [tileKey(4, 3)]: { ...state.tiles[tileKey(4, 3)], improvement: 'port' },
      },
    };
    expect(getValidMoveTiles(withPort, 'unit-1')).toContain(tileKey(4, 3));
    const embarked = moveUnit(withPort, 'unit-1', 4, 3);
    expect(embarked.units['unit-1'].shipType).toBe('raft');
  });
});

describe('multi-unit movement & ranged combat', () => {
  it('allows Rider to move 2 tiles across plains but stops on forest', () => {
    const base = createInitialGame(2026);
    const k0 = tileKey(3, 4);
    const k1 = tileKey(4, 4);
    const k2 = tileKey(5, 4);
    const kForest = tileKey(4, 5);
    const kBehindForest = tileKey(4, 6);

    const state: GameState = {
      ...base,
      tiles: {
        ...base.tiles,
        [k0]: { x: 3, z: 4, terrain: 'plains' },
        [k1]: { x: 4, z: 4, terrain: 'plains' },
        [k2]: { x: 5, z: 4, terrain: 'plains' },
        [kForest]: { x: 4, z: 5, terrain: 'forest' },
        [kBehindForest]: { x: 4, z: 6, terrain: 'plains' },
        [tileKey(3, 5)]: { x: 3, z: 5, terrain: 'water' },
        [tileKey(5, 5)]: { x: 5, z: 5, terrain: 'water' },
      },
      units: {
        'unit-1': {
          ...base.units['unit-1'],
          type: 'rider',
          movement: UNIT_STATS.rider.movement,
          range: UNIT_STATS.rider.range,
          x: 3,
          z: 4,
        },
      },
    };

    const moves = getValidMoveTiles(state, 'unit-1');
    expect(moves).toContain(k2); // 2 tiles across plains
    expect(moves).toContain(kForest); // can enter forest
    expect(moves).not.toContain(kBehindForest); // cannot pass through forest
  });

  it('allows Archer to shoot from range 2 without taking melee retaliation or advancing on kill', () => {
    const base = createInitialGame(2026);
    const kArcher = tileKey(3, 4);
    const kEnemy = tileKey(5, 4);

    const state: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: {
          ...base.players.p1,
          exploredTiles: {
            ...base.players.p1.exploredTiles,
            [kArcher]: true,
            [kEnemy]: true,
          },
        },
      },
      tiles: {
        ...base.tiles,
        [kArcher]: { x: 3, z: 4, terrain: 'plains' },
        [kEnemy]: { x: 5, z: 4, terrain: 'plains' },
      },
      units: {
        'unit-1': {
          ...base.units['unit-1'],
          type: 'archer',
          attack: UNIT_STATS.archer.attack,
          defense: UNIT_STATS.archer.defense,
          range: UNIT_STATS.archer.range,
          x: 3,
          z: 4,
        },
        'unit-2': {
          ...base.units['unit-2'],
          type: 'warrior',
          range: 1,
          hp: 10,
          x: 5,
          z: 4,
        },
      },
    };

    expect(getValidAttackTargets(state, 'unit-1')).toContain(kEnemy);
    const preview = previewCombat(state, 'unit-1', 'unit-2');
    expect(preview?.damageToDefender).toBeGreaterThan(0);
    expect(preview?.damageToAttacker).toBe(0); // Warrior cannot retaliate at range 2

    // Ranged kill holds archer position
    const lethalState: GameState = {
      ...state,
      units: {
        ...state.units,
        'unit-2': { ...state.units['unit-2'], hp: 3 },
      },
    };
    const afterShot = attackUnit(lethalState, 'unit-1', 5, 4);
    expect(afterShot.units['unit-2']).toBeUndefined();
    expect(afterShot.units['unit-1'].x).toBe(3);
    expect(afterShot.units['unit-1'].z).toBe(4);
  });

  it('gates advanced unit training behind unlocked tech chain', () => {
    const base = createInitialGame(2026);
    const c1 = base.cities['city-1'];
    const cleared: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: { ...base.players.p1, stars: 20 },
      },
      units: {},
    };

    expect(canTrainUnit(cleared, c1.id, 'archer').ok).toBe(false);
    const withHunting = researchTech(cleared, 'p1', 'hunting');
    const withArchery = researchTech(withHunting, 'p1', 'archery');
    expect(canTrainUnit(withArchery, c1.id, 'archer').ok).toBe(true);
    const trained = trainUnit(withArchery, c1.id, 'archer');
    const archer = Object.values(trained.units)[0];
    expect(archer.type).toBe('archer');
    expect(archer.range).toBe(2);
  });
});

describe('save & load serialization', () => {
  it('round-trips a full GameState cleanly and rejects malformed JSON', () => {
    const state = researchTech(createInitialGame(9001), 'p1', 'riding');
    const json = serializeGameState(state);
    const loaded = deserializeGameState(json);

    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.state).toEqual(state);
    }

    expect(deserializeGameState('not json').ok).toBe(false);
    expect(deserializeGameState('{}').ok).toBe(false);
  });
});
