import {
  MOUNTAIN_VISION_RADIUS,
  SCOUT_VISION_RADIUS,
  STARFISH_REWARD_STARS,
  TERRAIN_PASSABLE,
  VISION_RADIUS,
} from '../config/constants';
import type { Coord, GameState, TerrainType, TileKey } from '../types/game';
import { getNeighbors8, tileKey } from './coords';
import { getEffectiveUnitStats } from './naval';
import { getCityAt, getTerritoryOwnerId, getTile, getUnitAt } from './queries';
import { hasTech } from './tech';
import { revealTilesAround } from './visibility';

export function isTerrainPassableForPlayer(
  state: GameState,
  playerId: string,
  terrain: TerrainType,
): boolean {
  if (TERRAIN_PASSABLE[terrain]) return true;
  if (terrain === 'mountain') return hasTech(state, playerId, 'climbing');
  return false;
}

function tileHasRoadOrCity(state: GameState, x: number, z: number): boolean {
  const tile = getTile(state, x, z);
  return Boolean(tile?.hasRoad || getCityAt(state, x, z));
}

function isSeaTerrain(terrain: TerrainType): boolean {
  return terrain === 'water' || terrain === 'ocean';
}

export function getValidMoveTiles(state: GameState, unitId: string): TileKey[] {
  if (state.winnerId) return [];
  const unit = state.units[unitId];
  if (!unit) return [];
  if (unit.ownerId !== state.activePlayerId) return [];

  const eff = getEffectiveUnitStats(unit);
  if (unit.hasMoved || eff.movement <= 0) return [];

  const isShip = Boolean(unit.shipType);
  const maxCost = eff.movement * 2;
  const startKey = tileKey(unit.x, unit.z);
  const bestCost = new Map<TileKey, number>([[startKey, 0]]);
  const queue: Array<{ coord: Coord; cost: number }> = [
    { coord: { x: unit.x, z: unit.z }, cost: 0 },
  ];
  const reachable = new Set<TileKey>();

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift()!;
    if (current.cost >= maxCost) continue;
    const fromRoad = !isShip && tileHasRoadOrCity(state, current.coord.x, current.coord.z);

    for (const next of getNeighbors8(current.coord.x, current.coord.z, state.mapSize)) {
      const nextKey = tileKey(next.x, next.z);
      const tile = getTile(state, next.x, next.z);
      if (!tile) continue;
      if (getUnitAt(state, next.x, next.z)) continue;

      let canEnter = false;
      let stopsMovement = false;

      if (isShip) {
        if (tile.terrain === 'water') {
          canEnter = true;
        } else if (tile.terrain === 'ocean') {
          canEnter = hasTech(state, unit.ownerId, 'sailing');
        } else {
          // Disembark onto passable land (ends movement on landing)
          canEnter = isTerrainPassableForPlayer(state, unit.ownerId, tile.terrain);
          stopsMovement = true;
        }
      } else {
        if (tile.terrain === 'water') {
          // Land units embark only by stepping onto an owned Port (ends movement)
          const isOwnedPort =
            tile.improvement === 'port' &&
            getTerritoryOwnerId(state, next.x, next.z) === unit.ownerId;
          canEnter = isOwnedPort;
          stopsMovement = true;
        } else if (tile.terrain === 'ocean') {
          canEnter = false;
        } else {
          canEnter = isTerrainPassableForPlayer(state, unit.ownerId, tile.terrain);
        }
      }

      if (!canEnter) continue;

      const toRoad = !isShip && tileHasRoadOrCity(state, next.x, next.z);
      const stepCost = fromRoad && toRoad ? 1 : 2;
      const nextCost = current.cost + stepCost;
      if (nextCost > maxCost) continue;

      const prevCost = bestCost.get(nextKey);
      if (prevCost !== undefined && prevCost <= nextCost) continue;

      bestCost.set(nextKey, nextCost);
      reachable.add(nextKey);

      if (!isShip && tile.terrain !== 'plains' && !(fromRoad && toRoad)) {
        stopsMovement = true;
      }

      if (!stopsMovement && nextCost < maxCost) {
        queue.push({ coord: next, cost: nextCost });
      }
    }
  }

  return [...reachable];
}

export function moveUnit(
  state: GameState,
  unitId: string,
  targetX: number,
  targetZ: number,
): GameState {
  const validMoves = getValidMoveTiles(state, unitId);
  const targetKey = tileKey(targetX, targetZ);
  if (!validMoves.includes(targetKey)) {
    return state;
  }

  const unit = state.units[unitId];
  const destinationTile = getTile(state, targetX, targetZ);
  if (!destinationTile) return state;

  // Determine embark / disembark transition
  let nextShipType = unit.shipType;
  if (!unit.shipType && destinationTile.terrain === 'water' && destinationTile.improvement === 'port') {
    nextShipType = unit.type === 'giant' ? 'juggernaut' : 'raft';
  } else if (unit.shipType && !isSeaTerrain(destinationTile.terrain)) {
    nextShipType = undefined;
  }

  const visionRadius =
    destinationTile.terrain === 'mountain'
      ? MOUNTAIN_VISION_RADIUS
      : nextShipType === 'scout'
        ? SCOUT_VISION_RADIUS
        : VISION_RADIUS;

  // Auto-harvest Starfish when a unit with Navigation enters a Starfish tile
  let nextPlayers = state.players;
  let nextTiles = state.tiles;
  if (
    destinationTile.resource === 'starfish' &&
    hasTech(state, unit.ownerId, 'navigation')
  ) {
    const owner = state.players[unit.ownerId];
    nextPlayers = {
      ...state.players,
      [owner.id]: {
        ...owner,
        stars: owner.stars + STARFISH_REWARD_STARS,
      },
    };
    nextTiles = {
      ...state.tiles,
      [targetKey]: {
        ...destinationTile,
        resource: undefined,
      },
    };
  }

  const nextState: GameState = {
    ...state,
    players: nextPlayers,
    tiles: nextTiles,
    units: {
      ...state.units,
      [unitId]: {
        ...unit,
        shipType: nextShipType,
        x: targetX,
        z: targetZ,
        hasMoved: true,
      },
    },
  };

  return revealTilesAround(nextState, unit.ownerId, targetX, targetZ, visionRadius);
}
