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

  it('unlocks water crossing with Sailing', () => {
    let state = createInitialGame(2026);
    state = {
      ...state,
      players: {
        ...state.players,
        p1: { ...state.players.p1, stars: 10 },
      },
      tiles: {
        ...state.tiles,
        [tileKey(3, 3)]: { x: 3, z: 3, terrain: 'plains' },
        [tileKey(4, 3)]: { x: 4, z: 3, terrain: 'water' },
      },
      units: {
        ...state.units,
        'unit-1': { ...state.units['unit-1'], x: 3, z: 3 },
      },
    };

    expect(getValidMoveTiles(state, 'unit-1')).not.toContain(tileKey(4, 3));
    const withSailing = researchTech(state, 'p1', 'sailing');
    expect(getValidMoveTiles(withSailing, 'unit-1')).toContain(tileKey(4, 3));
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

  it('gates advanced unit training behind unlocked tech', () => {
    const base = createInitialGame(2026);
    const c1 = base.cities['city-1'];
    const cleared: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: { ...base.players.p1, stars: 10 },
      },
      units: {},
    };

    expect(canTrainUnit(cleared, c1.id, 'archer').ok).toBe(false);
    const researched = researchTech(cleared, 'p1', 'archery');
    expect(canTrainUnit(researched, c1.id, 'archer').ok).toBe(true);
    const trained = trainUnit(researched, c1.id, 'archer');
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
