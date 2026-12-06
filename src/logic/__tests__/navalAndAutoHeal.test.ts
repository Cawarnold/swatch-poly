import { describe, expect, it } from 'vitest';
import type { GameState } from '../../types/game';
import { attackUnit, getDefenseBonus, previewCombat } from '../combat';
import { tileKey } from '../coords';
import { endTurn } from '../economy';
import { applyTileAction, getAvailableTileActions } from '../improvements';
import { createInitialGame } from '../mapGen';
import { getValidMoveTiles, moveUnit } from '../movement';
import { canUpgradeShip, upgradeShip } from '../naval';
import { isResourceVisibleToPlayer, isTileExplored } from '../queries';

describe('end-of-turn auto-heal', () => {
  it('automatically heals damaged units that took no action when ending the turn', () => {
    const base = createInitialGame(2026);
    const c1 = base.cities['city-1'];

    // Wounded idle unit in owned territory (+4 HP) + wounded unit that already moved (0 HP)
    const setup: GameState = {
      ...base,
      units: {
        ...base.units,
        'unit-1': {
          ...base.units['unit-1'],
          x: c1.x,
          z: c1.z,
          hp: 5,
          hasMoved: false,
          hasAttacked: false,
        },
        'unit-acted': {
          ...base.units['unit-1'],
          id: 'unit-acted',
          x: c1.x + 1,
          z: c1.z,
          hp: 5,
          hasMoved: true,
          hasAttacked: false,
        },
      },
    };

    const afterTurn = endTurn(setup);
    expect(afterTurn.units['unit-1'].hp).toBe(9); // auto-healed +4 in friendly territory!
    expect(afterTurn.units['unit-acted'].hp).toBe(5); // moved this turn -> did NOT auto-heal
  });
});

describe('Phase B Naval Overhaul', () => {
  it('builds a Port, embarks Warrior into Raft & Giant into Juggernaut, upgrades ships, navigates ocean, harvests Starfish, and disembarks', () => {
    const base = createInitialGame(2026);
    const c1 = base.cities['city-1'];
    const wx = c1.x + 1;
    const wz = c1.z;
    const ox = c1.x + 2;
    const oz = c1.z;
    const lx = c1.x + 1;
    const lz = c1.z + 1;

    let state: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: {
          ...base.players.p1,
          stars: 40,
          unlockedTechs: {
            organization: true,
            fishing: true,
            sailing: true,
            ramming: true,
            navigation: true,
            aquatism: true,
          },
        },
      },
      tiles: {
        ...base.tiles,
        [tileKey(wx, wz)]: { x: wx, z: wz, terrain: 'water', territoryCityId: c1.id },
        [tileKey(ox, oz)]: { x: ox, z: oz, terrain: 'ocean', resource: 'starfish' },
        [tileKey(lx, lz)]: { x: lx, z: lz, terrain: 'plains' },
      },
      units: {
        'unit-1': { ...base.units['unit-1'], x: c1.x, z: c1.z, hp: 10 },
        'unit-giant': {
          ...base.units['unit-1'],
          id: 'unit-giant',
          type: 'giant',
          hp: 40,
          maxHp: 40,
          attack: 5,
          defense: 4,
          x: lx,
          z: lz,
        },
      },
    };

    // Starfish is visible with Fishing
    expect(isResourceVisibleToPlayer(state, 'p1', 'starfish')).toBe(true);

    // Build Port on shallow water (7 stars -> +1 pop)
    const waterActions = getAvailableTileActions(state, wx, wz);
    expect(waterActions.find((a) => a.id === 'port')?.ok).toBe(true);
    state = applyTileAction(state, wx, wz, 'port');
    expect(state.tiles[tileKey(wx, wz)].improvement).toBe('port');
    expect(state.cities['city-1'].population).toBe(1);

    // Embark Warrior onto Port -> becomes Raft
    state = moveUnit(state, 'unit-1', wx, wz);
    expect(state.units['unit-1'].shipType).toBe('raft');

    // Upgrade Raft -> Scout (5 stars), verify 5x5 vision + ocean access + Starfish (+10 stars)
    expect(canUpgradeShip(state, 'unit-1', 'scout').ok).toBe(true);
    state = upgradeShip(state, 'unit-1', 'scout');
    expect(state.units['unit-1'].shipType).toBe('scout');
    // Refresh move for next turn
    state = {
      ...state,
      units: {
        ...state.units,
        'unit-1': { ...state.units['unit-1'], hasMoved: false, hasAttacked: false },
      },
    };

    // Aquatism grants 1.5x defense bonus on water/ocean
    expect(getDefenseBonus(state, state.units['unit-1'])).toBe(1.5);

    // Move Scout onto deep ocean with Starfish -> harvests +10 stars and reveals 5x5!
    const starsBefore = state.players.p1.stars;
    expect(getValidMoveTiles(state, 'unit-1')).toContain(tileKey(ox, oz));
    state = moveUnit(state, 'unit-1', ox, oz);
    expect(state.players.p1.stars).toBe(starsBefore + 10);
    expect(state.tiles[tileKey(ox, oz)].resource).toBeUndefined();
    expect(isTileExplored(state, 'p1', ox + 2, oz)).toBe(true);

    // Embark Giant onto Port -> becomes Juggernaut automatically
    state = moveUnit(state, 'unit-giant', wx, wz);
    expect(state.units['unit-giant'].shipType).toBe('juggernaut');

    // Disembark back onto dry land -> reverts to land Giant
    state = {
      ...state,
      units: {
        ...state.units,
        'unit-giant': { ...state.units['unit-giant'], hasMoved: false, hasAttacked: false },
      },
    };
    state = moveUnit(state, 'unit-giant', lx, lz);
    expect(state.units['unit-giant'].shipType).toBeUndefined();
    expect(state.units['unit-giant'].type).toBe('giant');
  });

  it('applies Bomber Stiff (no retaliation) and Splash damage (50% to adjacent enemies)', () => {
    const base = createInitialGame(2026);
    const kBomber = tileKey(3, 4);
    const kTarget = tileKey(5, 4);
    const kBystander = tileKey(6, 4);

    const state: GameState = {
      ...base,
      players: {
        ...base.players,
        p1: {
          ...base.players.p1,
          exploredTiles: {
            ...base.players.p1.exploredTiles,
            [kBomber]: true,
            [kTarget]: true,
            [kBystander]: true,
          },
        },
      },
      tiles: {
        ...base.tiles,
        [kBomber]: { x: 3, z: 4, terrain: 'water' },
        [kTarget]: { x: 5, z: 4, terrain: 'plains' },
        [kBystander]: { x: 6, z: 4, terrain: 'plains' },
      },
      units: {
        'unit-1': {
          ...base.units['unit-1'],
          shipType: 'bomber',
          x: 3,
          z: 4,
          hp: 10,
          hasMoved: false,
          hasAttacked: false,
        },
        'unit-2': { ...base.units['unit-2'], x: 5, z: 4, hp: 10 },
        'unit-3': { ...base.units['unit-2'], id: 'unit-3', x: 6, z: 4, hp: 10 },
      },
    };

    const preview = previewCombat(state, 'unit-1', 'unit-2');
    expect(preview?.damageToDefender).toBeGreaterThan(0);
    expect(preview?.splashDamage).toBe(Math.floor(preview!.damageToDefender / 2));

    const after = attackUnit(state, 'unit-1', 5, 4);
    expect(after.units['unit-2'].hp).toBe(10 - preview!.damageToDefender);
    expect(after.units['unit-3'].hp).toBe(10 - preview!.splashDamage!);

    // Stiff check: attacking a Bomber deals 0 retaliation damage even at distance 1
    const adjacentCheck = previewCombat(
      {
        ...state,
        activePlayerId: 'p2',
        units: {
          'unit-1': { ...state.units['unit-1'], x: 4, z: 4 },
          'unit-2': { ...state.units['unit-2'], x: 5, z: 4 },
        },
      },
      'unit-2',
      'unit-1',
    );
    expect(adjacentCheck?.damageToAttacker).toBe(0);
  });
});
