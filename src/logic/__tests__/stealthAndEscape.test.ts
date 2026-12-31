import { describe, expect, it } from 'vitest';
import type { GameState, Unit } from '../../types/game';
import { attackUnit, getValidAttackTargets, previewCombat, previewInfiltrate } from '../combat';
import { tileKey } from '../coords';
import { endTurn } from '../economy';
import { createInitialGame } from '../mapGen';
import { getValidMoveTiles, moveUnit } from '../movement';
import { canUpgradeShip } from '../naval';
import { getCityUnitCount, getUnitAt, isUnitVisibleToPlayer } from '../queries';

function makeFlatPlainsGame(): GameState {
  const base = createInitialGame(2026);
  const tiles = { ...base.tiles };
  const explored: Record<string, true> = {};
  for (const [key, tile] of Object.entries(tiles)) {
    tiles[key] = {
      ...tile,
      terrain: 'plains',
      resource: undefined,
      improvement: undefined,
      hasVillage: false,
      territoryCityId: undefined,
    };
    explored[key] = true;
  }
  return {
    ...base,
    tiles,
    players: {
      p1: {
        ...base.players.p1,
        stars: 20,
        exploredTiles: explored,
        unlockedTechs: {
          organization: true,
          riding: true,
          fishing: true,
          sailing: true,
          diplomacy: true,
          philosophy: true,
        },
      },
      p2: {
        ...base.players.p2,
        stars: 12,
        exploredTiles: explored,
        unlockedTechs: { hunting: true, philosophy: true },
      },
    },
    cities: {
      'city-1': { ...base.cities['city-1'], x: 2, z: 2, level: 2 },
      'city-2': { ...base.cities['city-2'], x: 7, z: 7, level: 3 },
    },
    units: {},
  };
}

function makeUnit(overrides: Partial<Unit> & { id: string; ownerId: string; type: Unit['type']; x: number; z: number }): Unit {
  return {
    homeCityId: overrides.ownerId === 'p1' ? 'city-1' : 'city-2',
    hp: 10,
    maxHp: 10,
    attack: 2,
    defense: 1,
    movement: 2,
    range: 1,
    kills: 0,
    isVeteran: false,
    hasMoved: false,
    hasAttacked: false,
    ...overrides,
  };
}

describe('Rider Escape', () => {
  it('allows a Rider to move once after attacking, then resets next turn', () => {
    const base = makeFlatPlainsGame();
    const state: GameState = {
      ...base,
      units: {
        'u-rider': makeUnit({
          id: 'u-rider',
          ownerId: 'p1',
          type: 'rider',
          x: 4,
          z: 5,
          attack: 2,
          defense: 1,
          movement: 2,
        }),
        'u-enemy': makeUnit({
          id: 'u-enemy',
          ownerId: 'p2',
          type: 'defender',
          x: 5,
          z: 5,
          hp: 15,
          maxHp: 15,
          attack: 1,
          defense: 3,
          movement: 1,
        }),
      },
    };

    // Move first (still 1 tile away) -> attack -> should retain 1 escape move
    const afterAttack = attackUnit(state, 'u-rider', 5, 5);
    const riderAfterAttack = afterAttack.units['u-rider'];
    expect(riderAfterAttack).toBeDefined();
    expect(riderAfterAttack.hasAttacked).toBe(true);
    expect(riderAfterAttack.hasMoved).toBe(false);
    expect(getValidMoveTiles(afterAttack, 'u-rider')).toContain(tileKey(2, 5));

    // Escape move back to (2, 5)
    const afterEscape = moveUnit(afterAttack, 'u-rider', 2, 5);
    expect(afterEscape.units['u-rider'].x).toBe(2);
    expect(afterEscape.units['u-rider'].hasMoved).toBe(true);
    expect(afterEscape.units['u-rider'].hasEscaped).toBe(true);
    expect(getValidMoveTiles(afterEscape, 'u-rider')).toEqual([]);

    // Next turn resets hasEscaped
    const backToP1 = endTurn(endTurn(afterEscape));
    expect(backToP1.units['u-rider'].hasEscaped).toBe(false);
    expect(backToP1.units['u-rider'].hasMoved).toBe(false);
  });
});

describe('Cloak stealth (Hide, Creep, Scout, Detect & Bump-Reveal)', () => {
  it('cloaks on move, creeps through forest without stopping, scouts 5x5, and hides from enemy attacks', () => {
    const base = makeFlatPlainsGame();
    // Place forest at (4, 4) and clear fog around (5, 4) to verify 5x5 Scout vision
    const tiles = {
      ...base.tiles,
      [tileKey(4, 4)]: { ...base.tiles[tileKey(4, 4)], terrain: 'forest' as const },
    };
    const state: GameState = {
      ...base,
      tiles,
      players: {
        ...base.players,
        p1: { ...base.players.p1, exploredTiles: { [tileKey(3, 4)]: true } },
      },
      units: {
        'u-cloak': makeUnit({
          id: 'u-cloak',
          ownerId: 'p1',
          type: 'cloak',
          x: 3,
          z: 4,
          hp: 5,
          maxHp: 5,
          attack: 0,
          defense: 0.5,
          movement: 2,
        }),
        'u-enemy': makeUnit({
          id: 'u-enemy',
          ownerId: 'p2',
          type: 'warrior',
          x: 6,
          z: 4,
          attack: 2,
          defense: 2,
          movement: 1,
        }),
      },
    };

    // Creep lets Cloak move THROUGH forest (4,4) all the way to (5,4)
    const moves = getValidMoveTiles(state, 'u-cloak');
    expect(moves).toContain(tileKey(5, 4));

    const moved = moveUnit(state, 'u-cloak', 5, 4);
    expect(moved.units['u-cloak'].isHidden).toBe(true);
    // Scout vision (radius 2) reveals (7, 6)
    expect(moved.players.p1.exploredTiles[tileKey(7, 6)]).toBe(true);
    expect(isUnitVisibleToPlayer(moved.units['u-cloak'], 'p1')).toBe(true);
    expect(isUnitVisibleToPlayer(moved.units['u-cloak'], 'p2')).toBe(false);

    // On p2's turn, hidden Cloak cannot be targeted, and bumping into (5,4) reveals it and stops enemy
    const p2Turn = endTurn(moved);
    expect(getValidAttackTargets(p2Turn, 'u-enemy')).not.toContain(tileKey(5, 4));
    expect(getValidMoveTiles(p2Turn, 'u-enemy')).toContain(tileKey(5, 4));

    const bumped = moveUnit(p2Turn, 'u-enemy', 5, 4);
    expect(bumped.units['u-cloak'].isHidden).toBe(false);
    expect(bumped.units['u-enemy'].x).toBe(6); // stayed on original tile
    expect(bumped.units['u-enemy'].hasMoved).toBe(true);
    expect(getValidAttackTargets(bumped, 'u-enemy')).toContain(tileKey(5, 4));
  });

  it('prevents hiding next to an enemy Mind Bender (Detect)', () => {
    const base = makeFlatPlainsGame();
    const state: GameState = {
      ...base,
      units: {
        'u-cloak': makeUnit({
          id: 'u-cloak',
          ownerId: 'p1',
          type: 'cloak',
          x: 3,
          z: 5,
          hp: 5,
          maxHp: 5,
          attack: 0,
          defense: 0.5,
          movement: 2,
        }),
        'u-mb': makeUnit({
          id: 'u-mb',
          ownerId: 'p2',
          type: 'mind_bender',
          x: 5,
          z: 5,
          attack: 0,
          defense: 1,
          movement: 1,
        }),
      },
    };

    const movedAdjacent = moveUnit(state, 'u-cloak', 4, 5);
    expect(movedAdjacent.units['u-cloak'].isHidden).toBeFalsy();
  });
});

describe('Dinghy embarkation, Infiltrate, Dagger & Pirate', () => {
  it('embarks Cloak onto an owned Port as a non-upgradeable Dinghy and disembarks back to Cloak', () => {
    const base = makeFlatPlainsGame();
    const tiles = {
      ...base.tiles,
      [tileKey(3, 2)]: {
        ...base.tiles[tileKey(3, 2)],
        terrain: 'water' as const,
        improvement: 'port' as const,
        territoryCityId: 'city-1',
      },
    };
    const state: GameState = {
      ...base,
      tiles,
      units: {
        'u-cloak': makeUnit({
          id: 'u-cloak',
          ownerId: 'p1',
          type: 'cloak',
          x: 2,
          z: 2,
          hp: 5,
          maxHp: 5,
          attack: 0,
          defense: 0.5,
          movement: 2,
        }),
      },
    };

    const embarked = moveUnit(state, 'u-cloak', 3, 2);
    expect(embarked.units['u-cloak'].shipType).toBe('dinghy');
    expect(embarked.units['u-cloak'].isHidden).toBe(true);
    expect(canUpgradeShip(embarked, 'u-cloak', 'rammer').ok).toBe(false);

    const nextTurn = endTurn(endTurn(embarked));
    const disembarked = moveUnit(nextTurn, 'u-cloak', 4, 2);
    expect(disembarked.units['u-cloak'].shipType).toBeUndefined();
  });

  it('Infiltrates an enemy city to steal full income, trigger 1-turn Riot, and spawn spread spent Daggers & Pirates', () => {
    const base = makeFlatPlainsGame();
    // Make city-2 a Lv.3 capital with Workshop -> income = 3 + 1 (capital) + 1 (workshop) = 5 ★
    const city2 = { ...base.cities['city-2'], level: 3, isCapital: true, hasWorkshop: true };
    const tiles = {
      ...base.tiles,
      // Surround half of city-2 (7,7) with shallow water so spread spawn hits both land & water
      [tileKey(6, 6)]: { ...base.tiles[tileKey(6, 6)], terrain: 'water' as const },
      [tileKey(6, 7)]: { ...base.tiles[tileKey(6, 7)], terrain: 'water' as const },
      [tileKey(7, 6)]: { ...base.tiles[tileKey(7, 6)], terrain: 'water' as const },
      [tileKey(8, 8)]: { ...base.tiles[tileKey(8, 8)], terrain: 'water' as const },
    };
    const state: GameState = {
      ...base,
      tiles,
      cities: {
        ...base.cities,
        'city-2': city2,
      },
      units: {
        'u-cloak': makeUnit({
          id: 'u-cloak',
          ownerId: 'p1',
          type: 'cloak',
          x: 7,
          z: 8,
          hp: 5,
          maxHp: 5,
          attack: 0,
          defense: 0.5,
          movement: 2,
        }),
        'u-guard': makeUnit({
          id: 'u-guard',
          ownerId: 'p2',
          type: 'warrior',
          x: 7,
          z: 7,
          hp: 10,
          maxHp: 10,
          attack: 2,
          defense: 2,
          movement: 1,
        }),
      },
    };

    expect(getValidAttackTargets(state, 'u-cloak')).toContain(tileKey(7, 7));
    expect(previewInfiltrate(state, 'u-cloak', 7, 7)).toMatchObject({
      isInfiltrate: true,
      stealStars: 5,
      maxRebels: 3,
    });

    const infiltrated = attackUnit(state, 'u-cloak', 7, 7);
    // Cloak consumed, full city income (5 ★) gained by p1, city-2 enters 1-turn Riot
    expect(infiltrated.units['u-cloak']).toBeUndefined();
    expect(infiltrated.players.p1.stars).toBe(25);
    expect(infiltrated.cities['city-2'].isRioting).toBe(true);

    const p1Rebels = Object.values(infiltrated.units).filter((u) => u.ownerId === 'p1');
    expect(p1Rebels.length).toBe(3);
    const daggers = p1Rebels.filter((u) => u.type === 'dagger');
    const pirates = p1Rebels.filter((u) => u.type === 'pirate');
    expect(daggers.length).toBeGreaterThanOrEqual(1);
    expect(pirates.length).toBeGreaterThanOrEqual(1);

    // Spawned rebels start exhausted (spent on spawn turn) and are Independent (0 city slots)
    expect(p1Rebels.every((u) => u.hasMoved && u.hasAttacked)).toBe(true);
    expect(getCityUnitCount(infiltrated, 'city-1')).toBe(0);

    // When p2's turn starts, rioting city-2 produces 0 Stars, and the Riot then clears
    const p2Turn = endTurn(infiltrated);
    expect(p2Turn.players.p2.stars).toBe(12); // +0 ★ from rioting city-2
    expect(p2Turn.cities['city-2'].isRioting).toBe(false);

    // On p1's next turn, spawned rebels wake up ready to strike with Surprise (0 retaliation)
    const p1NextTurn = endTurn(p2Turn);
    const activeDagger = Object.values(p1NextTurn.units).find((u) => u.type === 'dagger')!;
    expect(activeDagger.hasMoved).toBe(false);
    expect(activeDagger.hasAttacked).toBe(false);
    const preview = previewCombat(p1NextTurn, activeDagger.id, 'u-guard');
    expect(preview?.damageToDefender).toBeGreaterThan(0);
    expect(preview?.damageToAttacker).toBe(0);

    // Pirate stays water-only (cannot walk onto plains)
    const activePirate = Object.values(p1NextTurn.units).find((u) => u.type === 'pirate')!;
    const pirateMoves = getValidMoveTiles(p1NextTurn, activePirate.id);
    expect(
      pirateMoves.every(
        (k) =>
          p1NextTurn.tiles[k].terrain === 'water' ||
          p1NextTurn.tiles[k].terrain === 'ocean',
      ),
    ).toBe(true);
    expect(getUnitAt(p1NextTurn, activePirate.x, activePirate.z)?.type).toBe('pirate');
  });

  it('transforms a Dagger stepping onto an owned Port into a Pirate', () => {
    const base = makeFlatPlainsGame();
    const tiles = {
      ...base.tiles,
      [tileKey(3, 2)]: {
        ...base.tiles[tileKey(3, 2)],
        terrain: 'water' as const,
        improvement: 'port' as const,
        territoryCityId: 'city-1',
      },
    };
    const state: GameState = {
      ...base,
      tiles,
      units: {
        'u-dagger': makeUnit({
          id: 'u-dagger',
          ownerId: 'p1',
          type: 'dagger',
          x: 2,
          z: 2,
          hp: 10,
          maxHp: 10,
          attack: 2,
          defense: 2,
          movement: 1,
        }),
      },
    };

    const embarked = moveUnit(state, 'u-dagger', 3, 2);
    expect(embarked.units['u-dagger'].type).toBe('pirate');
    expect(embarked.units['u-dagger'].movement).toBe(2);
    expect(embarked.units['u-dagger'].shipType).toBeUndefined();
  });
});
