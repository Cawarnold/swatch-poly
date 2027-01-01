import { describe, expect, it } from 'vitest';
import type { City, GameState, Tile, Unit } from '../../types/game';
import { captureAtUnit } from '../cities';
import { tileKey } from '../coords';
import { applyTileAction } from '../improvements';
import { createInitialGame } from '../mapGen';
import { getCityUnitCount } from '../queries';
import {
  getConnectedCityIds,
  getConnectedPortRoutes,
  syncTradeNetworkPopulations,
} from '../tasks';

function buildOpenGridState(seed = 2027): GameState {
  const base = createInitialGame(seed, 11, 'hotseat');
  const tiles: Record<string, Tile> = {};
  const explored: Record<string, true> = {};
  for (let x = 0; x < 11; x++) {
    for (let z = 0; z < 11; z++) {
      const k = tileKey(x, z);
      tiles[k] = { x, z, terrain: 'plains' };
      explored[k] = true;
    }
  }

  const c1: City = {
    id: 'city-1',
    ownerId: 'p1',
    originalOwnerId: 'p1',
    name: 'Imperia',
    level: 1,
    population: 0,
    isCapital: true,
    hasWorkshop: false,
    hasWall: false,
    borderRadius: 1,
    parks: 0,
    pendingRewards: [],
    x: 2,
    z: 2,
  };
  const c2: City = {
    id: 'city-2',
    ownerId: 'p2',
    originalOwnerId: 'p2',
    name: 'Barduria',
    level: 1,
    population: 0,
    isCapital: true,
    hasWorkshop: false,
    hasWall: false,
    borderRadius: 1,
    parks: 0,
    pendingRewards: [],
    x: 8,
    z: 8,
  };

  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      tiles[tileKey(2 + dx, 2 + dz)].territoryCityId = 'city-1';
      tiles[tileKey(8 + dx, 8 + dz)].territoryCityId = 'city-2';
    }
  }

  return {
    ...base,
    tiles,
    cities: { 'city-1': c1, 'city-2': c2 },
    units: {},
    players: {
      ...base.players,
      p1: {
        ...base.players.p1,
        stars: 30,
        exploredTiles: { ...explored },
        unlockedTechs: {
          organization: true,
          riding: true,
          roads: true,
          fishing: true,
          sailing: true,
        },
      },
      p2: {
        ...base.players.p2,
        stars: 30,
        exploredTiles: { ...explored },
        unlockedTechs: { hunting: true },
      },
    },
  };
}

describe('Village capture homeCityId transfer', () => {
  it('moves capturing unit support slot from its original city to the newly captured village', () => {
    const state = buildOpenGridState();
    const vKey = tileKey(5, 2);
    state.tiles[vKey] = { ...state.tiles[vKey], hasVillage: true };

    const warrior: Unit = {
      id: 'unit-10',
      ownerId: 'p1',
      homeCityId: 'city-1',
      type: 'warrior',
      hp: 10,
      maxHp: 10,
      attack: 2,
      defense: 2,
      movement: 1,
      range: 1,
      kills: 0,
      isVeteran: false,
      hasMoved: false,
      hasAttacked: false,
      x: 5,
      z: 2,
    };
    state.units[warrior.id] = warrior;

    expect(getCityUnitCount(state, 'city-1')).toBe(1);

    const after = captureAtUnit(state, warrior.id);
    const newCity = Object.values(after.cities).find((c) => c.x === 5 && c.z === 2)!;
    expect(newCity).toBeDefined();
    expect(after.units[warrior.id].homeCityId).toBe(newCity.id);
    expect(getCityUnitCount(after, 'city-1')).toBe(0);
    expect(getCityUnitCount(after, newCity.id)).toBe(1);
  });
});

describe('Capital Trade Network (Roads, Sea Ports, Capital-First Pop & Capital Loss)', () => {
  it('adds +1 Pop to Capital first then +1 Pop to village, and does not reward non-capital-only links', () => {
    const state = buildOpenGridState();
    // Place two villages owned by p1: vA at (5,2) and vB at (7,2)
    const vA: City = {
      id: 'city-3',
      ownerId: 'p1',
      name: 'Vela',
      level: 1,
      population: 1, // 1/2 — will level up on +1 Pop
      isCapital: false,
      hasWorkshop: false,
      hasWall: false,
      borderRadius: 1,
      parks: 0,
      pendingRewards: [],
      x: 5,
      z: 2,
    };
    const vB: City = {
      id: 'city-4',
      ownerId: 'p1',
      name: 'Tora',
      level: 1,
      population: 0,
      isCapital: false,
      hasWorkshop: false,
      hasWall: false,
      borderRadius: 1,
      parks: 0,
      pendingRewards: [],
      x: 7,
      z: 2,
    };
    state.cities['city-1'] = { ...state.cities['city-1'], population: 1 }; // 1/2 — will also level up on +1 Pop
    state.cities['city-3'] = vA;
    state.cities['city-4'] = vB;
    state.tiles[tileKey(5, 2)].territoryCityId = 'city-3';
    state.tiles[tileKey(7, 2)].territoryCityId = 'city-4';

    // Connect vA <-> vB (neither touches Capital yet): NO pop bonus!
    const afterNonCapRoad = applyTileAction(state, 6, 2, 'road');
    expect(getConnectedCityIds(afterNonCapRoad, 'p1').size).toBe(1); // only Capital itself
    expect(afterNonCapRoad.cities['city-3'].population).toBe(1);
    expect(afterNonCapRoad.cities['city-4'].population).toBe(0);
    expect(afterNonCapRoad.cities['city-1'].level).toBe(1);

    // Build road (3,2) then (4,2) linking Capital (2,2) -> vA (5,2) -> vB (7,2)
    let linked = applyTileAction(afterNonCapRoad, 3, 2, 'road');
    linked = applyTileAction(linked, 4, 2, 'road');

    // Capital gained +2 Pop (one for vA, one for vB): 1 + 2 = 3 -> Lv.2 with 1/3 pop!
    expect(linked.cities['city-1'].level).toBe(2);
    expect(linked.cities['city-1'].population).toBe(1);
    expect(linked.cities['city-1'].networkPop).toBe(2);
    expect(linked.cities['city-1'].pendingRewards).toEqual([2]);

    // vA gained +1 Pop (1 + 1 = 2 -> Lv.2 with 0/3 pop!)
    expect(linked.cities['city-3'].level).toBe(2);
    expect(linked.cities['city-3'].population).toBe(0);
    expect(linked.cities['city-3'].networkPop).toBe(1);
    expect(linked.cities['city-3'].pendingRewards).toEqual([2]);

    // vB gained +1 Pop (0 + 1 = 1/2)
    expect(linked.cities['city-4'].level).toBe(1);
    expect(linked.cities['city-4'].population).toBe(1);
    expect(linked.cities['city-4'].networkPop).toBe(1);
  });

  it('strips all network population from villages when the player loses their Capital', () => {
    const state = buildOpenGridState();
    state.cities['city-3'] = {
      id: 'city-3',
      ownerId: 'p1',
      name: 'Vela',
      level: 1,
      population: 0,
      isCapital: false,
      hasWorkshop: false,
      hasWall: false,
      borderRadius: 1,
      parks: 0,
      pendingRewards: [],
      x: 5,
      z: 2,
    };
    state.tiles[tileKey(5, 2)].territoryCityId = 'city-3';
    state.tiles[tileKey(3, 2)].hasRoad = true;
    state.tiles[tileKey(4, 2)].hasRoad = true;

    const connected = syncTradeNetworkPopulations(state);
    expect(connected.cities['city-1'].population).toBe(1);
    expect(connected.cities['city-1'].networkPop).toBe(1);
    expect(connected.cities['city-3'].population).toBe(1);
    expect(connected.cities['city-3'].networkPop).toBe(1);

    // Now p2 unit captures p1's Capital (2,2)!
    const enemyUnit: Unit = {
      id: 'unit-99',
      ownerId: 'p2',
      homeCityId: 'city-2',
      type: 'warrior',
      hp: 10,
      maxHp: 10,
      attack: 2,
      defense: 2,
      movement: 1,
      range: 1,
      kills: 0,
      isVeteran: false,
      hasMoved: false,
      hasAttacked: false,
      x: 2,
      z: 2,
    };
    const readyCapture: GameState = {
      ...connected,
      activePlayerId: 'p2',
      units: { [enemyUnit.id]: enemyUnit },
    };

    const afterCapLost = captureAtUnit(readyCapture, enemyUnit.id);
    // p1 lost Capital -> ALL p1 villages lose their network population!
    expect(afterCapLost.cities['city-3'].population).toBe(0);
    expect(afterCapLost.cities['city-3'].networkPop).toBeUndefined();
    expect(getConnectedCityIds(afterCapLost, 'p1').size).toBe(0);
  });

  it('connects Ports over <=5 shallow water tiles, returns waterway route path, and grants Capital-first +1 Pop', () => {
    const state = buildOpenGridState();
    state.cities['city-3'] = {
      id: 'city-3',
      ownerId: 'p1',
      name: 'Portside',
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
    };
    // Shallow water channel from (3,2) to (7,2) (4 steps <= 5)
    for (let x = 3; x <= 7; x++) {
      state.tiles[tileKey(x, 2)] = {
        x,
        z: 2,
        terrain: 'water',
        territoryCityId: x === 3 ? 'city-1' : x === 7 ? 'city-3' : undefined,
      };
    }
    state.tiles[tileKey(8, 2)].territoryCityId = 'city-3';

    // Build Port 1 at (3,2) inside Capital borders (+1 Pop from Port itself -> 1/2)
    const afterPort1 = applyTileAction(state, 3, 2, 'port');
    expect(afterPort1.cities['city-1'].population).toBe(1);
    expect(getConnectedPortRoutes(afterPort1, 'p1')).toHaveLength(0);

    // Build Port 2 at (7,2) inside Portside borders:
    // - Portside gets +1 Pop from Port (1/2) + +1 Pop from Capital connection -> Lv.2 (0/3)!
    // - Capital gets +1 Pop FIRST (1 + 1 = 2 -> Lv.2 (0/3))!
    const afterPort2 = applyTileAction(afterPort1, 7, 2, 'port');

    expect(afterPort2.cities['city-1'].level).toBe(2);
    expect(afterPort2.cities['city-1'].networkPop).toBe(1);
    expect(afterPort2.cities['city-3'].level).toBe(2);
    expect(afterPort2.cities['city-3'].networkPop).toBe(1);

    const routes = getConnectedPortRoutes(afterPort2, 'p1');
    expect(routes).toHaveLength(1);
    expect(routes[0].path.length).toBe(5); // (3,2) -> (4,2) -> (5,2) -> (6,2) -> (7,2)
  });
});
