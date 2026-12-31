import { describe, expect, it } from 'vitest';
import type { GameState } from '../../types/game';
import { applyAiAction, chooseNextAiAction } from '../ai';
import { tileKey } from '../coords';
import { endTurn } from '../economy';
import { applyTileAction, getAvailableTileActions } from '../improvements';
import { createInitialGame } from '../mapGen';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  deserializeGameState,
  serializeGameState,
} from '../saveLoad';
import { evaluateTasksForPlayer, getReadyMonuments, getTaskProgress } from '../tasks';
import { researchTech } from '../tech';

describe('Save schemaVersion & enum validation', () => {
  it('embeds schemaVersion v2 on serialize and round-trips cleanly', () => {
    const game = createInitialGame(2026);
    const json = serializeGameState(game);
    const parsed = JSON.parse(json) as { schemaVersion?: number };
    expect(parsed.schemaVersion).toBe(CURRENT_SAVE_SCHEMA_VERSION);

    const result = deserializeGameState(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state).toEqual(game);
    }
  });

  it('rejects unsupported future schema versions and invalid enum values', () => {
    const game = createInitialGame(2026);
    const futureJson = JSON.stringify({ ...game, schemaVersion: 99 });
    expect(deserializeGameState(futureJson).ok).toBe(false);

    const badTerrain = structuredClone(game);
    (badTerrain.tiles[tileKey(0, 0)] as { terrain: string }).terrain = 'lava';
    expect(deserializeGameState(JSON.stringify(badTerrain)).ok).toBe(false);

    const badUnit = structuredClone(game);
    (badUnit.units['unit-1'] as { type: string }).type = 'dragon';
    expect(deserializeGameState(JSON.stringify(badUnit)).ok).toBe(false);
  });

  it('migrates legacy v1 saves (without schemaVersion or stats) cleanly', () => {
    const game = createInitialGame(2026);
    const legacy = JSON.parse(JSON.stringify(game)) as Record<string, unknown>;
    delete legacy.schemaVersion;
    const res = deserializeGameState(JSON.stringify(legacy));
    expect(res.ok).toBe(true);
  });
});

describe('Tasks & Monuments', () => {
  it('unlocks Altar of Peace after 5 peaceful turns with Meditation and places it once for +3 Pop', () => {
    const base = createInitialGame(2026);
    const c1 = base.cities['city-1'];
    let state: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: {
          ...base.players.p1,
          unlockedTechs: {
            organization: true,
            climbing: true,
            meditation: true,
          },
        },
      },
    };

    // Pass 5 full turns peacefully without attacking
    for (let i = 0; i < 5; i++) {
      state = endTurn(endTurn(state));
    }

    expect(getReadyMonuments(state, 'p1')).toContain('altar_of_peace');

    // Find an empty land tile inside city-1 territory to place Altar of Peace
    const openTile = Object.values(state.tiles).find(
      (t) =>
        t.territoryCityId === 'city-1' &&
        t.terrain === 'plains' &&
        !(t.x === c1.x && t.z === c1.z),
    )!;
    expect(openTile).toBeDefined();

    const actions = getAvailableTileActions(state, openTile.x, openTile.z);
    const monumentAction = actions.find((a) => a.id === 'monument:altar_of_peace');
    expect(monumentAction?.ok).toBe(true);
    expect(monumentAction?.cost).toBe(0);

    const beforeLevel = state.cities['city-1'].level;
    const afterPlace = applyTileAction(
      state,
      openTile.x,
      openTile.z,
      'monument:altar_of_peace',
    );
    expect(afterPlace.tiles[tileKey(openTile.x, openTile.z)].improvement).toBe('monument');
    expect(afterPlace.tiles[tileKey(openTile.x, openTile.z)].monument).toBe('altar_of_peace');
    // +3 Pop immediately levels up a Lv.1 city (needs 2 pop -> Lv.2 with 1 pop leftover!)
    expect(afterPlace.cities['city-1'].level).toBe(beforeLevel + 1);
    // Cannot be placed a second time
    expect(getReadyMonuments(afterPlace, 'p1')).not.toContain('altar_of_peace');
  });

  it('tracks Wealth (50★), Genius (10 techs), Killer (5 kills), Explorer (100%), and Network (5 roads)', () => {
    const base = createInitialGame(2026);
    const allExplored: Record<string, true> = {};
    for (const k of Object.keys(base.tiles)) allExplored[k] = true;

    const richState: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: {
          ...base.players.p1,
          stars: 55,
          exploredTiles: allExplored,
          unlockedTechs: {
            organization: true,
            climbing: true,
            meditation: true,
            philosophy: true,
            riding: true,
            roads: true,
            trade: true,
            hunting: true,
            forestry: true,
          },
          stats: {
            kills: 5,
            peacefulTurns: 0,
            attackedThisTurn: false,
            roadsBuilt: 5,
          },
        },
      },
    };

    // Research 10th tech (archery) -> triggers Genius (Tower of Wisdom) + evaluates all others
    const evaluated = evaluateTasksForPlayer(researchTech(richState, 'p1', 'archery'), 'p1');
    const ready = getReadyMonuments(evaluated, 'p1');
    expect(ready).toContain('gate_of_power');
    expect(ready).toContain('eye_of_god');
    expect(ready).toContain('grand_bazaar');
    expect(ready).toContain('emperors_tomb');
    expect(ready).toContain('tower_of_wisdom');

    const progress = getTaskProgress(evaluated, 'p1');
    expect(progress).toHaveLength(6);
  });

  it('Smarter Builder AI places earned Monuments, Lumber Huts, and Ports inside its borders', () => {
    const base = createInitialGame(2026);
    const c2 = base.cities['city-2'];
    const tiles = { ...base.tiles };
    const explored: Record<string, true> = { ...base.players.p2.exploredTiles };
    // Put an open plains tile + a coastal water tile inside city-2 borders
    const openKey = tileKey(c2.x - 1, c2.z);
    const waterKey = tileKey(c2.x + 1, c2.z);
    tiles[openKey] = {
      ...tiles[openKey],
      terrain: 'plains',
      resource: undefined,
      improvement: undefined,
      hasVillage: false,
      territoryCityId: 'city-2',
    };
    tiles[waterKey] = {
      ...tiles[waterKey],
      terrain: 'water',
      resource: undefined,
      improvement: undefined,
      hasVillage: false,
      territoryCityId: 'city-2',
    };
    explored[openKey] = true;
    explored[waterKey] = true;

    const aiState: GameState = {
      ...base,
      activePlayerId: 'p2',
      tiles,
      players: {
        ...base.players,
        p2: {
          ...base.players.p2,
          stars: 15,
          exploredTiles: explored,
          unlockedTechs: { hunting: true, forestry: true, fishing: true },
          unlockedMonuments: { gate_of_power: true },
        },
      },
      units: {},
    };

    // First action: AI should immediately place its free earned Monument!
    const a1 = chooseNextAiAction(aiState);
    expect(a1.type).toBe('tileAction');
    if (a1.type === 'tileAction') {
      expect(a1.actionId).toBe('monument:gate_of_power');
    }
    const afterMonument = applyAiAction(aiState, a1);
    expect(afterMonument.players.p2.placedMonuments?.gate_of_power).toBe(true);

    // Clear pending reward from leveling up, then verify AI builds the Port on coastal water!
    const readyForPort: GameState = {
      ...afterMonument,
      cities: {
        ...afterMonument.cities,
        'city-2': { ...afterMonument.cities['city-2'], pendingRewards: [] },
      },
    };
    // Run up to 5 AI actions (might harvest or build lumber hut first, then builds Port!)
    let cur = readyForPort;
    let builtPort = false;
    for (let i = 0; i < 6; i++) {
      const act = chooseNextAiAction(cur);
      if (act.type === 'tileAction' && act.actionId === 'port') {
        builtPort = true;
        cur = applyAiAction(cur, act);
        break;
      }
      cur = applyAiAction(cur, act);
    }
    expect(builtPort).toBe(true);
    expect(cur.tiles[waterKey].improvement).toBe('port');
  });
});
