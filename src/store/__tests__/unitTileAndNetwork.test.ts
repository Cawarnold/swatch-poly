import { afterEach, describe, expect, it } from 'vitest';
import { tileKey } from '../../logic/coords';
import { createInitialGame } from '../../logic/mapGen';
import { applyTileAction } from '../../logic/improvements';
import type { City, GameState, Tile, Unit } from '../../types/game';
import { findPendingHumanReward, selectBoardProjection } from '../selectors';
import { useGameStore } from '../useGameStore';

describe('Unit-on-resource harvesting & Capital-first reward selection', () => {
  afterEach(() => {
    useGameStore.getState().newGame(2026, 'vs-ai');
  });

  it('lets a player harvest fruit under their own warrior via 1-tap action OR second-tap toggle', () => {
    const base = createInitialGame(2026, 11, 'hotseat');
    const c1 = base.cities['city-1'];
    const fruitX = c1.x + 1;
    const fruitZ = c1.z;
    const fKey = tileKey(fruitX, fruitZ);

    const warrior: Unit = {
      id: 'unit-fruit',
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
      x: fruitX,
      z: fruitZ,
    };

    const custom: GameState = {
      ...base,
      tiles: {
        ...base.tiles,
        [fKey]: {
          x: fruitX,
          z: fruitZ,
          terrain: 'plains',
          resource: 'fruit',
          territoryCityId: 'city-1',
        },
      },
      units: { [warrior.id]: warrior },
    };

    useGameStore.setState({ game: custom });

    // First tap selects the warrior and surfaces 1-tap harvest in UIState
    useGameStore.getState().clickTile(fruitX, fruitZ);
    expect(useGameStore.getState().ui.selectedUnitId).toBe(warrior.id);
    expect(useGameStore.getState().ui.selectedUnitTileHarvest.ok).toBe(true);
    expect(useGameStore.getState().ui.selectedUnitTileHarvest.resource).toBe('fruit');

    // Second tap on the same tile toggles cleanly to the tile underneath!
    useGameStore.getState().clickTile(fruitX, fruitZ);
    expect(useGameStore.getState().ui.selectedUnitId).toBeNull();
    expect(useGameStore.getState().ui.selectedTileKey).toBe(fKey);
    expect(useGameStore.getState().ui.canHarvest.ok).toBe(true);

    // Tapping a third time selects the warrior again, and 1-tap harvest works directly!
    useGameStore.getState().clickTile(fruitX, fruitZ);
    expect(useGameStore.getState().ui.selectedUnitId).toBe(warrior.id);
    const starsBefore = useGameStore.getState().game.players.p1.stars;
    const popBefore = useGameStore.getState().game.cities['city-1'].population;

    useGameStore.getState().harvestUnderSelectedUnit();
    expect(useGameStore.getState().game.tiles[fKey].resource).toBeUndefined();
    expect(useGameStore.getState().game.players.p1.stars).toBe(starsBefore - 2);
    expect(useGameStore.getState().game.cities['city-1'].population).toBe(popBefore + 1);
  });

  it('presents Capital level-up reward before connected village reward and projects isConnected + sea routes', () => {
    const base = createInitialGame(2026, 11, 'hotseat');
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
      population: 1,
      isCapital: true,
      hasWorkshop: false,
      hasWall: false,
      borderRadius: 1,
      parks: 0,
      pendingRewards: [],
      x: 2,
      z: 2,
    };
    const v1: City = {
      id: 'city-3',
      ownerId: 'p1',
      name: 'Vela',
      level: 1,
      population: 1,
      isCapital: false,
      hasWorkshop: false,
      hasWall: false,
      borderRadius: 1,
      parks: 0,
      pendingRewards: [],
      x: 6,
      z: 2,
    };
    for (let x = 3; x <= 5; x++) {
      tiles[tileKey(x, 2)] = {
        x,
        z: 2,
        terrain: 'water',
        territoryCityId: x === 3 ? 'city-1' : x === 5 ? 'city-3' : undefined,
      };
    }
    tiles[tileKey(2, 2)].territoryCityId = 'city-1';
    tiles[tileKey(6, 2)].territoryCityId = 'city-3';

    let state: GameState = {
      ...base,
      tiles,
      cities: { 'city-1': c1, 'city-3': v1 },
      units: {},
      players: {
        ...base.players,
        p1: {
          ...base.players.p1,
          stars: 30,
          exploredTiles: explored,
          unlockedTechs: { organization: true, fishing: true, sailing: true },
        },
      },
    };

    state = applyTileAction(state, 3, 2, 'port'); // Imperia Lv.1(1/2) +1 -> Lv.2(0/3), pending [2]
    // Clear Imperia's first reward and set both Imperia (2/3) & Vela (1/2) one pop away from leveling
    state = {
      ...state,
      cities: {
        ...state.cities,
        'city-1': { ...state.cities['city-1'], population: 2, pendingRewards: [] },
        'city-3': { ...state.cities['city-3'], population: 0, pendingRewards: [] },
      },
    };

    // Building Port 2 connects Vela -> Capital! Both Imperia (2+1 -> Lv.3) and Vela (0+1+1 -> Lv.2) level up!
    const linked = applyTileAction(state, 5, 2, 'port');
    expect(findPendingHumanReward(linked)?.cityId).toBe('city-1');

    const proj = selectBoardProjection(linked, 'p1');
    expect(proj.cityMetaById.get('city-1')?.isConnected).toBe(true);
    expect(proj.cityMetaById.get('city-3')?.isConnected).toBe(true);
    expect(proj.connectedPortRoutes).toHaveLength(1);
    expect(proj.connectedPortRoutes[0].path).toEqual([
      { x: 3, z: 2 },
      { x: 4, z: 2 },
      { x: 5, z: 2 },
    ]);
  });
});
