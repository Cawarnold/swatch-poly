import { describe, expect, it } from 'vitest';
import { MAP_SIZE, STARTING_STARS, TERRAIN_PASSABLE } from '../../config/constants';
import { getNeighbors8, tileKey } from '../coords';
import { canTrainUnit, endTurn, trainUnit } from '../economy';
import { createInitialGame } from '../mapGen';
import { getValidMoveTiles, moveUnit } from '../movement';
import { getCityAt, getPlayerIncome, getUnitAt, isTileExplored } from '../queries';
import { revealTilesAround } from '../visibility';

describe('mapGen & visibility', () => {
  it('is completely deterministic for the same seed', () => {
    const gameA = createInitialGame(12345);
    const gameB = createInitialGame(12345);
    expect(gameA).toEqual(gameB);
  });

  it('generates an 11x11 island with water edges, 1 capital, 1 warrior, and 3x3 reveal', () => {
    const game = createInitialGame(2026);
    expect(game.mapSize).toBe(MAP_SIZE);
    expect(Object.keys(game.tiles)).toHaveLength(MAP_SIZE * MAP_SIZE);

    // All outer border tiles must be water
    for (let i = 0; i < MAP_SIZE; i++) {
      expect(game.tiles[tileKey(i, 0)].terrain).toBe('water');
      expect(game.tiles[tileKey(i, MAP_SIZE - 1)].terrain).toBe('water');
      expect(game.tiles[tileKey(0, i)].terrain).toBe('water');
      expect(game.tiles[tileKey(MAP_SIZE - 1, i)].terrain).toBe('water');
    }

    const player = game.players[game.activePlayerId];
    expect(player.stars).toBe(STARTING_STARS);
    expect(getPlayerIncome(game, player.id)).toBe(2);
    expect(Object.keys(player.exploredTiles)).toHaveLength(9);

    const capital = Object.values(game.cities)[0];
    const warrior = Object.values(game.units)[0];
    expect(capital.x).toBe(warrior.x);
    expect(capital.z).toBe(warrior.z);
    expect(game.tiles[tileKey(capital.x, capital.z)].terrain).toBe('plains');

    const passableNeighbors = getNeighbors8(capital.x, capital.z, game.mapSize).filter(
      (n) => TERRAIN_PASSABLE[game.tiles[tileKey(n.x, n.z)].terrain],
    );
    expect(passableNeighbors.length).toBeGreaterThanOrEqual(3);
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
    const warrior = Object.values(game.units)[0];
    const validMoves = getValidMoveTiles(game, warrior.id);
    expect(validMoves.length).toBeGreaterThanOrEqual(3);

    const [tx, tz] = validMoves[0].split(',').map(Number);
    const afterMove = moveUnit(game, warrior.id, tx, tz);

    // Immutability check
    expect(game.units[warrior.id].hasMoved).toBe(false);
    expect(afterMove.units[warrior.id].hasMoved).toBe(true);
    expect(afterMove.units[warrior.id].x).toBe(tx);
    expect(afterMove.units[warrior.id].z).toBe(tz);
    expect(getValidMoveTiles(afterMove, warrior.id)).toEqual([]);

    // Fog of war expanded beyond initial 3x3
    expect(Object.keys(afterMove.players.p1.exploredTiles).length).toBeGreaterThan(9);
  });

  it('blocks moving onto water or mountain tiles', () => {
    const game = createInitialGame(55);
    const warrior = Object.values(game.units)[0];
    const invalidMove = moveUnit(game, warrior.id, 0, 0); // water corner
    expect(invalidMove).toBe(game);
  });
});

describe('economy & turns', () => {
  it('prevents training on an occupied city, allows after moving off, and resolves End Turn', () => {
    const game = createInitialGame(314);
    const city = Object.values(game.cities)[0];
    const warrior = Object.values(game.units)[0];

    // City is occupied by starting warrior
    expect(getCityAt(game, city.x, city.z)?.id).toBe(city.id);
    expect(getUnitAt(game, city.x, city.z)?.id).toBe(warrior.id);
    expect(canTrainUnit(game, city.id, 'warrior').ok).toBe(false);

    // Move warrior off city
    const [tx, tz] = getValidMoveTiles(game, warrior.id)[0].split(',').map(Number);
    const afterMove = moveUnit(game, warrior.id, tx, tz);
    expect(canTrainUnit(afterMove, city.id, 'warrior').ok).toBe(true);

    // Train second warrior for 2 Stars (5 -> 3)
    const afterTrain = trainUnit(afterMove, city.id, 'warrior');
    expect(afterTrain.players.p1.stars).toBe(3);
    expect(Object.keys(afterTrain.units)).toHaveLength(2);
    const trainedUnit = getUnitAt(afterTrain, city.x, city.z);
    expect(trainedUnit).toBeDefined();
    expect(trainedUnit?.hasMoved).toBe(true);
    expect(trainedUnit?.hasAttacked).toBe(true);

    // End Turn adds +2 Stars (3 -> 5), increments turn (1 -> 2), resets all unit flags
    const nextTurn = endTurn(afterTrain);
    expect(nextTurn.turn).toBe(2);
    expect(nextTurn.players.p1.stars).toBe(5);
    for (const unit of Object.values(nextTurn.units)) {
      expect(unit.hasMoved).toBe(false);
      expect(unit.hasAttacked).toBe(false);
    }
  });
});
