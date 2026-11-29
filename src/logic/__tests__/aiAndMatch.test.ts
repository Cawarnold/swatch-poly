import { describe, expect, it } from 'vitest';
import type { GameState } from '../../types/game';
import { chooseNextAiAction, runAiTurn } from '../ai';
import { captureAtUnit } from '../cities';
import { tileKey } from '../coords';
import { endTurn, trainUnit } from '../economy';
import { createInitialGame } from '../mapGen';
import { evaluateWinner } from '../match';
import { moveUnit } from '../movement';

describe('match victory & winner guards', () => {
  it('triggers Domination victory when capturing the enemy Capital and locks further actions', () => {
    const game = createInitialGame(2026, 11, 'vs-ai');
    expect(game.winnerId).toBeNull();
    expect(evaluateWinner(game)).toBeNull();

    const p2Cap = game.cities['city-2'];
    const readyToCapture: GameState = {
      ...game,
      units: {
        'unit-1': {
          ...game.units['unit-1'],
          x: p2Cap.x,
          z: p2Cap.z,
          hasMoved: false,
          hasAttacked: false,
        },
      },
    };

    const won = captureAtUnit(readyToCapture, 'unit-1');
    expect(won.winnerId).toBe('p1');

    // All state-mutating actions become no-ops after victory
    expect(endTurn(won)).toBe(won);
    expect(trainUnit(won, 'city-1', 'warrior')).toBe(won);
    expect(moveUnit(won, 'unit-1', p2Cap.x - 1, p2Cap.z)).toBe(won);
  });
});

describe('headless AI engine', () => {
  it('prioritizes capturing a village when standing on it', () => {
    const base = endTurn(createInitialGame(2026, 11, 'vs-ai')); // p2 active
    const u2 = base.units['unit-2'];
    const setup: GameState = {
      ...base,
      tiles: {
        ...base.tiles,
        [tileKey(u2.x, u2.z)]: {
          x: u2.x,
          z: u2.z,
          terrain: 'plains',
          hasVillage: true,
        },
      },
      cities: {
        'city-1': base.cities['city-1'],
        'city-2': { ...base.cities['city-2'], x: 9, z: 9 },
      },
    };

    const action = chooseNextAiAction(setup);
    expect(action).toEqual({ type: 'capture', unitId: 'unit-2' });
  });

  it('prefers lethal attacks over non-lethal trades and avoids suicidal non-lethal attacks', () => {
    const base = endTurn(createInitialGame(2026, 11, 'vs-ai'));
    const k1 = tileKey(5, 5);
    const k2 = tileKey(6, 5);

    // Lethal attack opportunity
    const lethalState: GameState = {
      ...base,
      players: {
        ...base.players,
        p2: {
          ...base.players.p2,
          stars: 0, // skip harvest so attack priority is tested directly
          exploredTiles: { ...base.players.p2.exploredTiles, [k1]: true, [k2]: true },
        },
      },
      tiles: {
        ...base.tiles,
        [k1]: { x: 5, z: 5, terrain: 'plains' },
        [k2]: { x: 6, z: 5, terrain: 'plains' },
      },
      units: {
        'unit-1': { ...base.units['unit-1'], x: 5, z: 5, hp: 3 },
        'unit-2': { ...base.units['unit-2'], x: 6, z: 5, hp: 10, hasMoved: false, hasAttacked: false },
      },
    };

    expect(chooseNextAiAction(lethalState)).toEqual({
      type: 'attack',
      attackerId: 'unit-2',
      targetX: 5,
      targetZ: 5,
    });

    // Suicidal non-lethal attack (2 HP AI vs 10 HP defender) should be skipped
    const suicidalState: GameState = {
      ...lethalState,
      units: {
        'unit-1': { ...base.units['unit-1'], x: 5, z: 5, hp: 10 },
        'unit-2': { ...base.units['unit-2'], x: 6, z: 5, hp: 2, hasMoved: true, hasAttacked: false },
      },
    };
    expect(chooseNextAiAction(suicidalState)).toEqual({ type: 'endTurn' });
  });

  it('executes a full AI turn deterministically, scouting fog and passing turn back to Player 1', () => {
    const start = createInitialGame(2026, 11, 'vs-ai');
    const p2Start = endTurn(start);
    expect(p2Start.activePlayerId).toBe('p2');

    const afterAiA = runAiTurn(p2Start);
    const afterAiB = runAiTurn(p2Start);
    expect(afterAiA).toEqual(afterAiB);
    expect(afterAiA.activePlayerId).toBe('p1');
    expect(afterAiA.turn).toBe(2);
    expect(Object.keys(afterAiA.players.p2.exploredTiles).length).toBeGreaterThan(9);
  });

  it('runs a multi-turn headless AI-vs-AI match cleanly with zero stalls or errors', () => {
    let state = createInitialGame(777, 11, 'vs-ai');
    for (let halfTurn = 0; halfTurn < 20; halfTurn++) {
      if (state.winnerId) break;
      state = runAiTurn(state);
    }

    expect(state.turn).toBeGreaterThanOrEqual(5);
    expect(Object.keys(state.players.p1.exploredTiles).length).toBeGreaterThan(15);
    expect(Object.keys(state.players.p2.exploredTiles).length).toBeGreaterThan(15);
    expect(Object.keys(state.units).length).toBeGreaterThanOrEqual(2);
  });
});
