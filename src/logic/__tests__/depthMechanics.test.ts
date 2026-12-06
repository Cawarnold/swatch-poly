import { describe, expect, it } from 'vitest';
import type { GameState } from '../../types/game';
import { chooseNextAiAction } from '../ai';
import {
  canHarvestResource,
  claimCityReward,
  getRewardOptionsForLevel,
  harvestResource,
} from '../cities';
import {
  attackUnit,
  canPromoteUnit,
  canRecoverUnit,
  getDefenseBonus,
  promoteUnit,
  recoverUnit,
} from '../combat';
import { tileKey } from '../coords';
import { canTrainUnit } from '../economy';
import { createInitialGame } from '../mapGen';
import { getCityIncome, getCityUnitCount, getUnitAt } from '../queries';
import { researchTech } from '../tech';

describe('city level-up rewards', () => {
  it('queues Lv.2 reward on level-up and resolves Workshop (+1 star/turn) or Explorer (fog scout)', () => {
    const base = createInitialGame(2026);
    const resTiles = Object.values(base.tiles).filter(
      (t) => t.territoryCityId === 'city-1' && t.resource === 'fruit',
    );

    const after1 = harvestResource(base, resTiles[0].x, resTiles[0].z);
    expect(after1.cities['city-1'].pendingRewards).toEqual([]);

    const after2 = harvestResource(after1, resTiles[1].x, resTiles[1].z);
    expect(after2.cities['city-1'].level).toBe(2);
    expect(after2.cities['city-1'].pendingRewards).toEqual([2]);
    expect(getRewardOptionsForLevel(2)).toEqual(['workshop', 'explorer']);

    // Option A: Workshop adds +1 star/turn permanently (Lv.2 capital = 2+1+1 = 4)
    const withWorkshop = claimCityReward(after2, 'city-1', 'workshop');
    expect(withWorkshop.cities['city-1'].hasWorkshop).toBe(true);
    expect(withWorkshop.cities['city-1'].pendingRewards).toEqual([]);
    expect(getCityIncome(withWorkshop.cities['city-1'])).toBe(4);

    // Option B: Explorer deterministically reveals additional fog tiles
    const exploredBefore = Object.keys(after2.players.p1.exploredTiles).length;
    const withExplorerA = claimCityReward(after2, 'city-1', 'explorer');
    const withExplorerB = claimCityReward(after2, 'city-1', 'explorer');
    expect(withExplorerA).toEqual(withExplorerB);
    expect(Object.keys(withExplorerA.players.p1.exploredTiles).length).toBeGreaterThan(
      exploredBefore + 4,
    );
  });

  it('resolves Lv.3 City Wall (4x defense) vs Resources (+5 stars)', () => {
    const base = createInitialGame(2026);
    const lv3: GameState = {
      ...base,
      cities: {
        ...base.cities,
        'city-1': { ...base.cities['city-1'], level: 3, pendingRewards: [3] },
      },
    };

    const walled = claimCityReward(lv3, 'city-1', 'wall');
    expect(walled.cities['city-1'].hasWall).toBe(true);
    expect(getDefenseBonus(walled, walled.units['unit-1'])).toBe(4.0);

    const resourced = claimCityReward(lv3, 'city-1', 'resources');
    expect(resourced.players.p1.stars).toBe(base.players.p1.stars + 5);
  });

  it('resolves Lv.4 Border Growth (5x5 territory) vs Population Growth (+3 pop chaining into Lv.5)', () => {
    const base = createInitialGame(2026);
    const c1 = base.cities['city-1'];
    const lv4: GameState = {
      ...base,
      cities: {
        ...base.cities,
        'city-1': { ...c1, level: 4, population: 2, pendingRewards: [4] },
      },
    };

    const beforeTerritoryCount = Object.values(lv4.tiles).filter(
      (t) => t.territoryCityId === 'city-1',
    ).length;

    const grown = claimCityReward(lv4, 'city-1', 'border_growth');
    expect(grown.cities['city-1'].borderRadius).toBe(2);
    const afterTerritoryCount = Object.values(grown.tiles).filter(
      (t) => t.territoryCityId === 'city-1',
    ).length;
    expect(afterTerritoryCount).toBeGreaterThan(beforeTerritoryCount);

    // Pop Growth (+3 pop on 2/5 pop = 5/5 -> reaches Lv.5 and queues Lv.5 reward!)
    const popBoosted = claimCityReward(lv4, 'city-1', 'pop_growth');
    expect(popBoosted.cities['city-1'].level).toBe(5);
    expect(popBoosted.cities['city-1'].population).toBe(0);
    expect(popBoosted.cities['city-1'].pendingRewards).toEqual([5]);
  });

  it('resolves Lv.5 Giant (nudges occupant, exempt from unit cap, cannot be trained) vs Park (+1 star/turn)', () => {
    const base = createInitialGame(2026);
    const c1 = base.cities['city-1'];
    const lv5: GameState = {
      ...base,
      cities: {
        ...base.cities,
        'city-1': { ...c1, level: 5, pendingRewards: [5] },
      },
    };

    // Giant cannot be trained directly
    expect(canTrainUnit(lv5, 'city-1', 'giant').ok).toBe(false);

    // Spawning Giant pushes unit-1 off the Capital and does NOT increment unit capacity usage
    const withGiant = claimCityReward(lv5, 'city-1', 'giant');
    const giant = getUnitAt(withGiant, c1.x, c1.z);
    expect(giant?.type).toBe('giant');
    expect(giant?.maxHp).toBe(40);
    expect(withGiant.units['unit-1']).toBeDefined();
    expect(
      withGiant.units['unit-1'].x !== c1.x || withGiant.units['unit-1'].z !== c1.z,
    ).toBe(true);
    expect(getCityUnitCount(withGiant, 'city-1')).toBe(1); // Giant exempt from unit cap

    const withPark = claimCityReward(lv5, 'city-1', 'park');
    expect(withPark.cities['city-1'].parks).toBe(1);
    expect(getCityIncome(withPark.cities['city-1'])).toBe(7); // Lv5 + 1 cap + 1 park
  });

  it('spawns Metal Ore in mountains and allows building a Mine (Climbing reveals Ore, Mining builds Mine for 5 stars -> +2 pop)', () => {
    const base = createInitialGame(2026);
    const oreMountains = Object.values(base.tiles).filter(
      (t) => t.terrain === 'mountain' && t.resource === 'ore',
    );
    expect(oreMountains.length).toBeGreaterThanOrEqual(1);

    // Put an ore mountain inside Imperia's territory with 20 stars
    const c1 = base.cities['city-1'];
    const mx = c1.x + 1;
    const mz = c1.z;
    const mKey = tileKey(mx, mz);
    const setup: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: { ...base.players.p1, stars: 20 },
      },
      tiles: {
        ...base.tiles,
        [mKey]: {
          x: mx,
          z: mz,
          terrain: 'mountain',
          resource: 'ore',
          territoryCityId: 'city-1',
        },
      },
    };

    // Hidden / blocked without Climbing
    expect(canHarvestResource(setup, mx, mz).ok).toBe(false);

    // Research Climbing (reveals Ore, but still requires Mining to build Mine)
    const withClimbing = researchTech(setup, 'p1', 'climbing');
    const needsMining = canHarvestResource(withClimbing, mx, mz);
    expect(needsMining.ok).toBe(false);
    expect(needsMining.reason).toContain('Mining');

    // Research Mining (6 stars), then Build Mine (5 stars -> +2 Pop -> Lv.2!)
    const withMining = researchTech(withClimbing, 'p1', 'mining');
    expect(canHarvestResource(withMining, mx, mz).ok).toBe(true);
    const mined = harvestResource(withMining, mx, mz);
    expect(mined.players.p1.stars).toBe(4); // 20 - 5 - 6 - 5
    expect(mined.tiles[mKey].resource).toBeUndefined();
    expect(mined.tiles[mKey].improvement).toBe('mine');
    expect(mined.cities['city-1'].level).toBe(2);
    expect(mined.cities['city-1'].pendingRewards).toEqual([2]);
  });
});

describe('unit recover & veteran promotion', () => {
  it('recovers +4 HP in owned territory and +2 HP outside owned territory', () => {
    const base = createInitialGame(2026);
    const c1 = base.cities['city-1'];

    // Inside owned territory
    const woundedHome: GameState = {
      ...base,
      units: {
        ...base.units,
        'unit-1': { ...base.units['unit-1'], x: c1.x, z: c1.z, hp: 5 },
      },
    };
    expect(canRecoverUnit(woundedHome, 'unit-1')).toEqual({ ok: true, healAmount: 4 });
    const healedHome = recoverUnit(woundedHome, 'unit-1');
    expect(healedHome.units['unit-1'].hp).toBe(9);
    expect(healedHome.units['unit-1'].hasMoved).toBe(true);
    expect(healedHome.units['unit-1'].hasAttacked).toBe(true);

    // Outside owned territory (neutral tile)
    const neutralTile = Object.values(base.tiles).find(
      (t) => !t.territoryCityId && t.terrain === 'plains',
    )!;
    const woundedAway: GameState = {
      ...base,
      units: {
        ...base.units,
        'unit-1': { ...base.units['unit-1'], x: neutralTile.x, z: neutralTile.z, hp: 5 },
      },
    };
    expect(canRecoverUnit(woundedAway, 'unit-1')).toEqual({ ok: true, healAmount: 2 });
    const healedAway = recoverUnit(woundedAway, 'unit-1');
    expect(healedAway.units['unit-1'].hp).toBe(7);
  });

  it('tracks kills, unlocks Veteran promotion at 3 kills (+5 max HP + full heal without spending turn)', () => {
    const base = createInitialGame(2026);
    const k1 = tileKey(4, 4);
    const k2 = tileKey(5, 4);

    const setup: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: {
          ...base.players.p1,
          exploredTiles: { ...base.players.p1.exploredTiles, [k1]: true, [k2]: true },
        },
      },
      tiles: {
        ...base.tiles,
        [k1]: { x: 4, z: 4, terrain: 'plains' },
        [k2]: { x: 5, z: 4, terrain: 'plains' },
      },
      units: {
        'unit-1': { ...base.units['unit-1'], x: 4, z: 4, hp: 6, kills: 2, isVeteran: false },
        'unit-2': { ...base.units['unit-2'], x: 5, z: 4, hp: 2 },
      },
    };

    expect(canPromoteUnit(setup, 'unit-1')).toBe(false);

    // Landing 3rd kill unlocks Veteran promotion
    const afterKill = attackUnit(setup, 'unit-1', 5, 4);
    expect(afterKill.units['unit-1'].kills).toBe(3);
    expect(canPromoteUnit(afterKill, 'unit-1')).toBe(true);

    const promoted = promoteUnit(afterKill, 'unit-1');
    expect(promoted.units['unit-1'].isVeteran).toBe(true);
    expect(promoted.units['unit-1'].maxHp).toBe(15);
    expect(promoted.units['unit-1'].hp).toBe(15);
    expect(canPromoteUnit(promoted, 'unit-1')).toBe(false);
  });

  it('AI automatically claims pending city rewards and promotes veterans first', () => {
    const base = createInitialGame(2026);
    const aiTurnWithReward: GameState = {
      ...base,
      activePlayerId: 'p2',
      cities: {
        ...base.cities,
        'city-2': { ...base.cities['city-2'], level: 2, pendingRewards: [2] },
      },
    };
    expect(chooseNextAiAction(aiTurnWithReward)).toEqual({
      type: 'claimReward',
      cityId: 'city-2',
      reward: 'workshop',
    });

    const aiTurnWithVet: GameState = {
      ...base,
      activePlayerId: 'p2',
      units: {
        ...base.units,
        'unit-2': { ...base.units['unit-2'], kills: 3, isVeteran: false },
      },
    };
    expect(chooseNextAiAction(aiTurnWithVet)).toEqual({
      type: 'promote',
      unitId: 'unit-2',
    });
  });
});
