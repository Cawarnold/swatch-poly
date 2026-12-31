import { describe, expect, it } from 'vitest';
import type { Coord, GameState, TechId, TrainableUnitType } from '../../types/game';
import { applyAiAction, chooseNextAiAction } from '../ai';
import { attackUnit, previewCombat } from '../combat';
import { tileKey } from '../coords';
import { endTurn, trainUnit } from '../economy';
import { createInitialGame } from '../mapGen';
import { getValidMoveTiles, moveUnit } from '../movement';
import { getCityAt, getUnitAt } from '../queries';
import { researchTech } from '../tech';

/**
 * Chess-style algebraic notation for SwatchPoly headless playtesting!
 * Columns: A..K -> x = 0..10
 * Rows:    1..11 -> z = 0..10
 *
 * Example commands:
 *   "tech diplomacy"
 *   "train C3 cloak"
 *   "move C3 -> E5"
 *   "attack E5 -> F6"
 *   "end"
 */
function parseSquare(sq: string): Coord {
  const match = /^([A-K])(\d{1,2})$/i.exec(sq.trim());
  if (!match) throw new Error(`Invalid square notation: "${sq}"`);
  const x = match[1].toUpperCase().charCodeAt(0) - 65;
  const z = Number(match[2]) - 1;
  return { x, z };
}

function playCommand(state: GameState, cmd: string): GameState {
  const trimmed = cmd.trim();
  if (trimmed === 'end') return endTurn(state);

  const techMatch = /^tech\s+([a-z_]+)$/i.exec(trimmed);
  if (techMatch) {
    return researchTech(state, state.activePlayerId, techMatch[1] as TechId);
  }

  const trainMatch = /^train\s+([A-K]\d{1,2})\s+([a-z_]+)$/i.exec(trimmed);
  if (trainMatch) {
    const { x, z } = parseSquare(trainMatch[1]);
    const city = getCityAt(state, x, z);
    if (!city) throw new Error(`No city at ${trainMatch[1]}`);
    return trainUnit(state, city.id, trainMatch[2] as TrainableUnitType);
  }

  const moveMatch = /^move\s+([A-K]\d{1,2})\s*->\s*([A-K]\d{1,2})$/i.exec(trimmed);
  if (moveMatch) {
    const from = parseSquare(moveMatch[1]);
    const to = parseSquare(moveMatch[2]);
    const unit = getUnitAt(state, from.x, from.z);
    if (!unit) throw new Error(`No unit at ${moveMatch[1]}`);
    return moveUnit(state, unit.id, to.x, to.z);
  }

  const attackMatch = /^attack\s+([A-K]\d{1,2})\s*->\s*([A-K]\d{1,2})$/i.exec(trimmed);
  if (attackMatch) {
    const from = parseSquare(attackMatch[1]);
    const to = parseSquare(attackMatch[2]);
    const unit = getUnitAt(state, from.x, from.z);
    if (!unit) throw new Error(`No unit at ${attackMatch[1]}`);
    return attackUnit(state, unit.id, to.x, to.z);
  }

  throw new Error(`Unknown command: "${cmd}"`);
}

function playTranscript(initial: GameState, transcript: string[]): GameState {
  return transcript.reduce((state, cmd) => playCommand(state, cmd), initial);
}

function renderAsciiBoard(state: GameState): string {
  const rows: string[] = [];
  for (let z = 0; z < state.mapSize; z++) {
    let row = '';
    for (let x = 0; x < state.mapSize; x++) {
      const unit = getUnitAt(state, x, z);
      const city = getCityAt(state, x, z);
      if (unit) {
        const ch = unit.shipType
          ? unit.shipType[0]
          : unit.type[0];
        row += unit.ownerId === 'p1' ? ch.toUpperCase() : ch.toLowerCase();
      } else if (city) {
        row += city.ownerId === 'p1' ? 'C' : 'c';
      } else {
        const t = state.tiles[tileKey(x, z)].terrain;
        row += t === 'water' ? '~' : t === 'ocean' ? '=' : '.';
      }
    }
    rows.push(row);
  }
  return rows.join('\n');
}

describe('Headless chess-notation match simulation (zero UI / browser)', () => {
  it('plays a multi-turn Rider Escape + Cloak Stealth + Dinghy + City Infiltrate game via text commands', () => {
    const base = createInitialGame(2026, 11, 'hotseat');
    const tiles = { ...base.tiles };
    const explored: Record<string, true> = {};
    for (const [k, tile] of Object.entries(tiles)) {
      tiles[k] = {
        ...tile,
        terrain: 'plains',
        resource: undefined,
        improvement: undefined,
        hasVillage: false,
        territoryCityId: undefined,
      };
      explored[k] = true;
    }

    // Coastal port next to P1 capital (C3 = 2,2) at D3 (3,2), and water tiles around P2 capital (H8 = 7,7)
    tiles[tileKey(3, 2)] = {
      ...tiles[tileKey(3, 2)],
      terrain: 'water',
      improvement: 'port',
      territoryCityId: 'city-1',
    };
    tiles[tileKey(6, 7)] = { ...tiles[tileKey(6, 7)], terrain: 'water' };
    tiles[tileKey(7, 6)] = { ...tiles[tileKey(7, 6)], terrain: 'water' };
    tiles[tileKey(8, 8)] = { ...tiles[tileKey(8, 8)], terrain: 'water' };

    const startState: GameState = {
      ...base,
      tiles,
      players: {
        p1: {
          ...base.players.p1,
          stars: 35,
          exploredTiles: explored,
          unlockedTechs: { organization: true, strategy: true, fishing: true },
        },
        p2: {
          ...base.players.p2,
          stars: 10,
          exploredTiles: explored,
          unlockedTechs: { hunting: true },
        },
      },
      cities: {
        'city-1': { ...base.cities['city-1'], x: 2, z: 2, level: 3, isCapital: true },
        'city-2': {
          ...base.cities['city-2'],
          x: 7,
          z: 7,
          level: 3,
          isCapital: true,
          hasWorkshop: true, // income = 3 + 1 + 1 = 5 ★
        },
      },
      units: {
        'p2-guard': {
          id: 'p2-guard',
          ownerId: 'p2',
          homeCityId: 'city-2',
          type: 'defender',
          hp: 15,
          maxHp: 15,
          attack: 1,
          defense: 3,
          movement: 1,
          range: 1,
          kills: 0,
          isVeteran: false,
          hasMoved: false,
          hasAttacked: false,
          x: 4, // E3
          z: 2,
        },
      },
    };

    // Play the entire opening + tactical sequence purely with chess-style notation!
    const afterTurn3 = playTranscript(startState, [
      // Turn 1 (P1): Unlock Riding & Diplomacy, train Rider at C3
      'tech riding',
      'tech diplomacy',
      'train C3 rider',
      'end',
      // Turn 1 (P2): Hold position
      'end',

      // Turn 2 (P1): Rider steps to D4, attacks Defender at E3, then ESCAPES back to B4! Train Cloak at C3
      'move C3 -> D4',
      'attack D4 -> E3',
      'move D4 -> B4',
      'train C3 cloak',
      'end',
      // Turn 2 (P2): Hold position
      'end',

      // Turn 3 (P1): Cloak embarks onto Port at D3 (becomes hidden Dinghy!), then wait next turn
      'move C3 -> D3',
      'end',
      'end',

      // Turn 4 (P1): Dinghy lands at E4 (disembarks to hidden Cloak), marches toward H8 (Solis)
      'move D3 -> E4',
      'end',
      'end',

      // Turn 5 (P1): Cloak advances to G6 (still hidden!), then Turn 6 infiltrates H8!
      'move E4 -> G6',
      'end',
      'end',

      // Turn 6 (P1): Move adjacent to H8 (G7) and INFILTRATE Solis (H8)!
      'move G6 -> G7',
      'attack G7 -> H8',
    ]);

    // Verify Rider Escape moved Rider safely to B4 (1,3)
    const rider = getUnitAt(afterTurn3, 1, 3);
    expect(rider?.type).toBe('rider');
    expect(rider?.ownerId).toBe('p1');

    // Verify Cloak was consumed infiltrating H8 (Solis), Solis is Rioting, and 3 spread rebels spawned spent
    expect(afterTurn3.cities['city-2'].isRioting).toBe(true);
    const rebels = Object.values(afterTurn3.units).filter(
      (u) => u.type === 'dagger' || u.type === 'pirate',
    );
    expect(rebels.length).toBe(3);
    expect(rebels.every((r) => r.hasMoved && r.hasAttacked)).toBe(true);

    // P2 starts Turn 6 -> gets 0 ★ from rioting Solis, Riot clears -> P1 starts Turn 7 -> rebels wake up ready!
    const p2Before = afterTurn3.players.p2.stars;
    const p2Turn = playCommand(afterTurn3, 'end');
    expect(p2Turn.players.p2.stars).toBe(p2Before); // 0 ★ from rioting Solis!
    expect(p2Turn.cities['city-2'].isRioting).toBe(false);

    const p1Turn7 = playCommand(p2Turn, 'end');
    const wokenRebels = Object.values(p1Turn7.units).filter(
      (u) => u.type === 'dagger' || u.type === 'pirate',
    );
    expect(wokenRebels.every((r) => !r.hasMoved && !r.hasAttacked)).toBe(true);

    // Confirm ASCII board snapshot renders cleanly for headless inspection
    const ascii = renderAsciiBoard(p1Turn7);
    expect(ascii.split('\n')).toHaveLength(11);
    expect(ascii).toContain('R'); // P1 Rider at B4
  });

  it('verifies Dinghy water-infiltration, Pirate water-only combat/movement, and Dagger->Pirate port embarkation (me vs me)', () => {
    const base = createInitialGame(2026, 11, 'hotseat');
    const tiles = { ...base.tiles };
    const explored: Record<string, true> = {};
    for (const [k, tile] of Object.entries(tiles)) {
      tiles[k] = {
        ...tile,
        terrain: 'plains',
        resource: undefined,
        improvement: undefined,
        hasVillage: false,
        territoryCityId: undefined,
      };
      explored[k] = true;
    }

    // Build a coastal sea channel between P1 capital (C3 = 2,2) and P2 coastal capital (H6 = 7,5)
    // Port at D3 (3,2), shallow water at E3..G5 & G6..H5, deep ocean at E4..F4
    const waterCoords: Array<[number, number]> = [
      [3, 2], [4, 2], [5, 2],
      [3, 3], [4, 3], [5, 3], [6, 3],
      [6, 4], [7, 4], [8, 4],
      [6, 5], [6, 6], [7, 6], [8, 6],
    ];
    for (const [wx, wz] of waterCoords) {
      tiles[tileKey(wx, wz)] = { ...tiles[tileKey(wx, wz)], terrain: 'water' };
    }
    tiles[tileKey(4, 3)] = { ...tiles[tileKey(4, 3)], terrain: 'ocean' };
    tiles[tileKey(5, 3)] = { ...tiles[tileKey(5, 3)], terrain: 'ocean' };
    tiles[tileKey(3, 2)] = {
      ...tiles[tileKey(3, 2)],
      terrain: 'water',
      improvement: 'port',
      territoryCityId: 'city-1',
    };

    const startState: GameState = {
      ...base,
      tiles,
      players: {
        p1: {
          ...base.players.p1,
          stars: 20,
          exploredTiles: explored,
          unlockedTechs: {
            organization: true,
            fishing: true,
            sailing: true,
            strategy: true,
            diplomacy: true,
          },
        },
        p2: {
          ...base.players.p2,
          stars: 10,
          exploredTiles: explored,
          unlockedTechs: { hunting: true, fishing: true },
        },
      },
      cities: {
        'city-1': { ...base.cities['city-1'], x: 2, z: 2, level: 2, isCapital: true },
        'city-2': {
          ...base.cities['city-2'],
          x: 7,
          z: 5, // H6 (coastal capital: surrounded by 6 water tiles + 2 land tiles H7/I6!)
          level: 4,
          isCapital: true,
        },
      },
      units: {
        'p1-cloak': {
          id: 'p1-cloak',
          ownerId: 'p1',
          homeCityId: 'city-1',
          type: 'cloak',
          hp: 5,
          maxHp: 5,
          attack: 0,
          defense: 0.5,
          movement: 2,
          range: 1,
          kills: 0,
          isVeteran: false,
          hasMoved: false,
          hasAttacked: false,
          x: 2,
          z: 2, // C3
        },
        'p1-dagger-port': {
          id: 'p1-dagger-port',
          ownerId: 'p1',
          homeCityId: 'city-1',
          type: 'dagger',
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
          z: 3, // C4 (adjacent to Port at D3)
        },
        'p2-raft': {
          id: 'p2-raft',
          ownerId: 'p2',
          homeCityId: 'city-2',
          type: 'warrior',
          shipType: 'raft',
          hp: 4, // low HP so Pirate sinks it cleanly on water
          maxHp: 10,
          attack: 2,
          defense: 2,
          movement: 1,
          range: 1,
          kills: 0,
          isVeteran: false,
          hasMoved: false,
          hasAttacked: false,
          x: 6,
          z: 3, // G4 (water tile north-west of Solis)
        },
        'p2-coastal-warrior': {
          id: 'p2-coastal-warrior',
          ownerId: 'p2',
          homeCityId: 'city-2',
          type: 'warrior',
          hp: 3, // low HP so Pirate kills it from water -> must NOT advance onto land!
          maxHp: 10,
          attack: 2,
          defense: 2,
          movement: 1,
          range: 1,
          kills: 0,
          isVeteran: false,
          hasMoved: false,
          hasAttacked: false,
          x: 9,
          z: 5, // J6 (land tile adjacent to water I5/I7)
        },
      },
    };

    // Turn 1: Cloak embarks onto Port D3 -> hidden Dinghy
    const t1 = playTranscript(startState, ['move C3 -> D3', 'end', 'end']);
    const dinghy = getUnitAt(t1, 3, 2);
    expect(dinghy?.shipType).toBe('dinghy');
    expect(dinghy?.isHidden).toBe(true);

    // Turn 2: Dinghy sails across deep ocean (E4/F4) to F4 (5,3)
    const t2 = playTranscript(t1, ['move D3 -> F4', 'end', 'end']);
    expect(getUnitAt(t2, 5, 3)?.shipType).toBe('dinghy');

    // Turn 3: Dinghy sails to G5 (6,4) adjacent to Solis (H6) and INFILTRATES FROM WATER!
    const t3 = playTranscript(t2, ['move F4 -> G5', 'attack G5 -> H6']);
    expect(t3.cities['city-2'].isRioting).toBe(true);
    expect(t3.players.p1.stars).toBeGreaterThanOrEqual(25); // stole Lv.4 capital income (5 ★)

    const spawnedRebels = Object.values(t3.units).filter(
      (u) => u.id !== 'p1-dagger-port' && u.ownerId === 'p1',
    );
    expect(spawnedRebels.length).toBe(4);
    const spawnedPirates = spawnedRebels.filter((u) => u.type === 'pirate');
    expect(spawnedPirates.length).toBeGreaterThanOrEqual(2); // mostly water around H6!

    // Also test Dagger at C4 stepping onto owned Port D3 -> transforms into Pirate!
    const afterDaggerEmbark = playCommand(t3, 'move C4 -> D3');
    const convertedPirate = getUnitAt(afterDaggerEmbark, 3, 2);
    expect(convertedPirate?.type).toBe('pirate');
    expect(convertedPirate?.movement).toBe(2);
    expect(convertedPirate?.shipType).toBeUndefined();

    // Advance to P1's next turn so spawned Pirates wake up
    const t4 = playTranscript(afterDaggerEmbark, ['end', 'end']);

    // Check every Pirate's valid moves are STRICTLY sea tiles (never land!)
    const activePirates = Object.values(t4.units).filter(
      (u) => u.ownerId === 'p1' && u.type === 'pirate',
    );
    for (const p of activePirates) {
      const moves = getValidMoveTiles(t4, p.id);
      expect(
        moves.every(
          (k) => t4.tiles[k].terrain === 'water' || t4.tiles[k].terrain === 'ocean',
        ),
      ).toBe(true);
    }

    // Set p2-raft to 4 HP & p2-coastal-warrior to 3 HP right before combat (since idle turns auto-healed them!)
    const combatReady: GameState = {
      ...t4,
      units: {
        ...t4.units,
        'p2-raft': { ...t4.units['p2-raft'], hp: 4 },
        'p2-coastal-warrior': { ...t4.units['p2-coastal-warrior'], hp: 3 },
      },
    };

    // Pick a Pirate already adjacent to (6,3) or move one onto an open valid tile adjacent to (6,3)
    const isAdjToRaft = (c: { x: number; z: number }) =>
      Math.max(Math.abs(c.x - 6), Math.abs(c.z - 3)) <= 1;
    let hunter = activePirates.find(isAdjToRaft);
    let beforeSink = combatReady;
    if (!hunter) {
      for (const p of activePirates) {
        const adjMove = getValidMoveTiles(combatReady, p.id).find((k) => {
          const [mx, mz] = k.split(',').map(Number);
          return isAdjToRaft({ x: mx, z: mz });
        });
        if (adjMove) {
          const [mx, mz] = adjMove.split(',').map(Number);
          hunter = p;
          beforeSink = moveUnit(combatReady, p.id, mx, mz);
          break;
        }
      }
    }
    expect(hunter).toBeDefined();
    const previewVsRaft = previewCombat(beforeSink, hunter!.id, 'p2-raft');
    expect(previewVsRaft?.damageToAttacker).toBe(0); // Surprise!
    expect(previewVsRaft?.defenderDies).toBe(true);

    const afterSink = attackUnit(beforeSink, hunter!.id, 6, 3);
    // Sinking an enemy on water -> Pirate advances onto water tile (6,3)
    expect(afterSink.units['p2-raft']).toBeUndefined();
    expect(afterSink.units[hunter!.id].x).toBe(6);
    expect(afterSink.units[hunter!.id].z).toBe(3);

    // Next turn: test Pirate killing a coastal land Warrior at (9,5) from water (8,4) -> stays on water!
    const t5 = playTranscript(afterSink, ['end', 'end']);
    const t5LowCoast: GameState = {
      ...t5,
      units: {
        ...t5.units,
        'p2-coastal-warrior': { ...t5.units['p2-coastal-warrior'], hp: 3 },
      },
    };
    const isAdjToCoast = (c: { x: number; z: number }) =>
      Math.max(Math.abs(c.x - 9), Math.abs(c.z - 5)) <= 1;
    const t5Pirates = Object.values(t5LowCoast.units).filter(
      (u) => u.ownerId === 'p1' && u.type === 'pirate',
    );
    let coastHunter = t5Pirates.find(isAdjToCoast);
    let movedCoast = t5LowCoast;
    if (!coastHunter) {
      for (const p of t5Pirates) {
        const adjMove = getValidMoveTiles(t5LowCoast, p.id).find((k) => {
          const [mx, mz] = k.split(',').map(Number);
          return isAdjToCoast({ x: mx, z: mz });
        });
        if (adjMove) {
          const [mx, mz] = adjMove.split(',').map(Number);
          coastHunter = p;
          movedCoast = moveUnit(t5LowCoast, p.id, mx, mz);
          break;
        }
      }
    }
    expect(coastHunter).toBeDefined();
    const startWaterPos = {
      x: movedCoast.units[coastHunter!.id].x,
      z: movedCoast.units[coastHunter!.id].z,
    };
    const previewVsLand = previewCombat(movedCoast, coastHunter!.id, 'p2-coastal-warrior');
    expect(previewVsLand?.damageToAttacker).toBe(0);
    expect(previewVsLand?.defenderDies).toBe(true);

    const afterCoastKill = attackUnit(movedCoast, coastHunter!.id, 9, 5);
    expect(afterCoastKill.units['p2-coastal-warrior']).toBeUndefined();
    // Pirate MUST remain on its water tile and NOT advance onto land (9,5)!
    expect(afterCoastKill.units[coastHunter!.id].x).toBe(startWaterPos.x);
    expect(afterCoastKill.units[coastHunter!.id].z).toBe(startWaterPos.z);
    expect(afterCoastKill.tiles[tileKey(startWaterPos.x, startWaterPos.z)].terrain).toBe('water');
  });

  it('runs a full headless AI vs AI match cleanly with zero state invariant violations', () => {
    let state = createInitialGame(2026, 11, 'vs-ai');
    let actionsExecuted = 0;

    while (!state.winnerId && state.turn <= 40 && actionsExecuted < 600) {
      const action = chooseNextAiAction(state);
      const next = applyAiAction(state, action);
      state = next === state ? endTurn(state) : next;
      actionsExecuted += 1;

      // Invariant check: no two units share the same tile & no negative stars
      const seenCoords = new Set<string>();
      for (const u of Object.values(state.units)) {
        const key = tileKey(u.x, u.z);
        expect(seenCoords.has(key)).toBe(false);
        seenCoords.add(key);
        expect(u.hp).toBeGreaterThan(0);
      }
      for (const p of Object.values(state.players)) {
        expect(p.stars).toBeGreaterThanOrEqual(0);
      }
    }

    expect(actionsExecuted).toBeGreaterThan(10);
    expect(state.winnerId).not.toBeNull();
  });
});
