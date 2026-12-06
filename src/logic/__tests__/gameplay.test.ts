import { describe, expect, it } from 'vitest';
import { MAP_SIZE, STARTING_STARS, TERRAIN_PASSABLE } from '../../config/constants';
import { chebyshevDistance, getNeighbors8, tileKey } from '../coords';
import { canTrainUnit, endTurn, trainUnit } from '../economy';
import { createInitialGame } from '../mapGen';
import { getValidMoveTiles, moveUnit } from '../movement';
import {
  getCityAt,
  getCityUnitCapacity,
  getCityUnitCount,
  getPlayerIncome,
  getUnitAt,
  isTileExplored,
} from '../queries';
import { revealTilesAround } from '../visibility';

describe('mapGen & visibility', () => {
  it('is completely deterministic for the same seed', () => {
    const gameA = createInitialGame(12345);
    const gameB = createInitialGame(12345);
    expect(gameA).toEqual(gameB);
  });

  it('generates an 11x11 2-player island with water edges, spaced capitals, villages, and resources', () => {
    const game = createInitialGame(2026);
    expect(game.mapSize).toBe(MAP_SIZE);
    expect(Object.keys(game.tiles)).toHaveLength(MAP_SIZE * MAP_SIZE);
    expect(game.playerOrder).toEqual(['p1', 'p2']);

    for (let i = 0; i < MAP_SIZE; i++) {
      expect(['water', 'ocean']).toContain(game.tiles[tileKey(i, 0)].terrain);
      expect(['water', 'ocean']).toContain(game.tiles[tileKey(i, MAP_SIZE - 1)].terrain);
      expect(['water', 'ocean']).toContain(game.tiles[tileKey(0, i)].terrain);
      expect(['water', 'ocean']).toContain(game.tiles[tileKey(MAP_SIZE - 1, i)].terrain);
    }

    const c1 = game.cities['city-1'];
    const c2 = game.cities['city-2'];
    expect(chebyshevDistance(c1, c2)).toBeGreaterThanOrEqual(4);

    for (const playerId of ['p1', 'p2']) {
      const player = game.players[playerId];
      expect(player.stars).toBe(STARTING_STARS);
      expect(getPlayerIncome(game, player.id)).toBe(2);
      expect(Object.keys(player.exploredTiles)).toHaveLength(9);
    }

    const capital = game.cities['city-1'];
    const warrior = game.units['unit-1'];
    expect(capital.x).toBe(warrior.x);
    expect(capital.z).toBe(warrior.z);
    expect(game.tiles[tileKey(capital.x, capital.z)].terrain).toBe('plains');

    const passableNeighbors = getNeighbors8(capital.x, capital.z, game.mapSize).filter(
      (n) => TERRAIN_PASSABLE[game.tiles[tileKey(n.x, n.z)].terrain],
    );
    expect(passableNeighbors.length).toBeGreaterThanOrEqual(3);

    const villages = Object.values(game.tiles).filter((t) => t.hasVillage);
    expect(villages.length).toBeGreaterThanOrEqual(2);

    // Every village + its 8 surrounding tiles must have ZERO overlap with any Capital or other village 3x3
    const allSites = [c1, c2, ...villages];
    for (let i = 0; i < allSites.length; i++) {
      for (let j = i + 1; j < allSites.length; j++) {
        expect(chebyshevDistance(allSites[i], allSites[j])).toBeGreaterThanOrEqual(3);
      }
    }

    const p1Resources = Object.values(game.tiles).filter(
      (t) => t.territoryCityId === 'city-1' && Boolean(t.resource),
    );
    expect(p1Resources.length).toBeGreaterThanOrEqual(2);
  });

  it('never overlaps village and capital 3x3 territories across 25 different seeds', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const game = createInitialGame(seed);
      const sites = [
        ...Object.values(game.cities),
        ...Object.values(game.tiles).filter((t) => t.hasVillage),
      ];
      expect(sites.length).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < sites.length; i++) {
        for (let j = i + 1; j < sites.length; j++) {
          expect(chebyshevDistance(sites[i], sites[j])).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it('reveals new tiles without mutating the previous state', () => {
    const game = createInitialGame(77);
    const beforeCount = Object.keys(game.players.p1.exploredTiles).length;
    const revealed = revealTilesAround(game, 'p1', 1, 1, 1);
    expect(Object.keys(game.players.p1.exploredTiles)).toHaveLength(beforeCount);
    expect(isTileExplored(revealed, 'p1', 0, 0)).toBe(true);
    expect(isTileExplored(game, 'p1', 0, 0)).toBe(false);
  });
});

describe('movement', () => {
  it('computes valid 8-way moves onto passable unoccupied tiles and updates fog on move', () => {
    const game = createInitialGame(99);
    const warrior = game.units['unit-1'];
    const validMoves = getValidMoveTiles(game, warrior.id);
    expect(validMoves.length).toBeGreaterThanOrEqual(3);

    const [tx, tz] = validMoves[0].split(',').map(Number);
    const afterMove = moveUnit(game, warrior.id, tx, tz);

    expect(game.units[warrior.id].hasMoved).toBe(false);
    expect(afterMove.units[warrior.id].hasMoved).toBe(true);
    expect(afterMove.units[warrior.id].hasAttacked).toBe(false);
    expect(afterMove.units[warrior.id].x).toBe(tx);
    expect(afterMove.units[warrior.id].z).toBe(tz);
    expect(getValidMoveTiles(afterMove, warrior.id)).toEqual([]);

    expect(Object.keys(afterMove.players.p1.exploredTiles).length).toBeGreaterThan(9);
  });

  it('blocks moving onto water or mountain tiles', () => {
    const game = createInitialGame(55);
    const warrior = game.units['unit-1'];
    const invalidMove = moveUnit(game, warrior.id, 0, 0);
    expect(invalidMove).toBe(game);
  });
});

describe('economy & 2-player hotseat turns', () => {
  it('trains on unoccupied city and alternates turns between Player 1 and Player 2', () => {
    const game = createInitialGame(314);
    const city = game.cities['city-1'];
    const warrior = game.units['unit-1'];

    expect(getCityAt(game, city.x, city.z)?.id).toBe(city.id);
    expect(getUnitAt(game, city.x, city.z)?.id).toBe(warrior.id);
    expect(canTrainUnit(game, city.id, 'warrior').ok).toBe(false);

    const [tx, tz] = getValidMoveTiles(game, warrior.id)[0].split(',').map(Number);
    const afterMove = moveUnit(game, warrior.id, tx, tz);
    expect(canTrainUnit(afterMove, city.id, 'warrior').ok).toBe(true);

    const afterTrain = trainUnit(afterMove, city.id, 'warrior');
    expect(afterTrain.players.p1.stars).toBe(3);
    const trainedUnit = getUnitAt(afterTrain, city.x, city.z);
    expect(trainedUnit).toBeDefined();
    expect(trainedUnit?.hasMoved).toBe(true);
    expect(trainedUnit?.hasAttacked).toBe(true);

    // End Turn 1 (p1 -> p2): turn stays 1, p2 receives +2 income (5 -> 7)
    const p2Turn = endTurn(afterTrain);
    expect(p2Turn.activePlayerId).toBe('p2');
    expect(p2Turn.turn).toBe(1);
    expect(p2Turn.players.p2.stars).toBe(7);

    // End Turn (p2 -> p1): turn wraps to 2, p1 receives +2 income (3 -> 5) and units refresh
    const p1Turn2 = endTurn(p2Turn);
    expect(p1Turn2.activePlayerId).toBe('p1');
    expect(p1Turn2.turn).toBe(2);
    expect(p1Turn2.players.p1.stars).toBe(5);
    for (const unit of Object.values(p1Turn2.units)) {
      if (unit.ownerId === 'p1') {
        expect(unit.hasMoved).toBe(false);
        expect(unit.hasAttacked).toBe(false);
      }
    }
  });

  it('enforces Polytopia per-city unit capacity (level + 1) and frees slots on level-up or unit death', () => {
    const game = createInitialGame(314);
    const city = game.cities['city-1'];
    const warrior = game.units['unit-1'];

    // Level 1 Capital starts with 1/2 units
    expect(getCityUnitCapacity(city)).toBe(2);
    expect(getCityUnitCount(game, city.id)).toBe(1);

    // Move starting warrior off city and train a 2nd warrior (now 2/2)
    const [tx1, tz1] = getValidMoveTiles(game, warrior.id)[0].split(',').map(Number);
    const afterMove1 = moveUnit(game, warrior.id, tx1, tz1);
    const afterTrain2 = trainUnit(afterMove1, city.id, 'warrior');
    expect(getCityUnitCount(afterTrain2, city.id)).toBe(2);

    // Advance a full round so the 2nd warrior can step off the city
    const turn2 = endTurn(endTurn(afterTrain2));
    const unit2 = getUnitAt(turn2, city.x, city.z)!;
    const [tx2, tz2] = getValidMoveTiles(turn2, unit2.id)[0].split(',').map(Number);
    const vacated = moveUnit(turn2, unit2.id, tx2, tz2);

    // City is empty and player has enough stars, but unit cap (2/2) blocks training a 3rd unit
    const capCheck = canTrainUnit(vacated, city.id, 'warrior');
    expect(capCheck.ok).toBe(false);
    expect(capCheck.reason).toContain('2/2');

    // Leveling city up to Lv.2 increases capacity to 3 and immediately allows a 3rd unit
    const leveledUp = {
      ...vacated,
      cities: {
        ...vacated.cities,
        [city.id]: { ...vacated.cities[city.id], level: 2 },
      },
    };
    expect(getCityUnitCapacity(leveledUp.cities[city.id])).toBe(3);
    expect(canTrainUnit(leveledUp, city.id, 'warrior').ok).toBe(true);

    // Removing one unit belonging to city-1 frees a slot even at Lv.1
    const unitsWithoutUnit2 = { ...vacated.units };
    delete unitsWithoutUnit2[unit2.id];
    const afterLoss = { ...vacated, units: unitsWithoutUnit2 };
    expect(getCityUnitCount(afterLoss, city.id)).toBe(1);
    expect(canTrainUnit(afterLoss, city.id, 'warrior').ok).toBe(true);
  });
});
