import {
  MOUNTAIN_VISION_RADIUS,
  SCOUT_VISION_RADIUS,
  STARFISH_REWARD_STARS,
  TERRAIN_PASSABLE,
  UNIT_STATS,
  VISION_RADIUS,
} from '../config/constants';
import type { Coord, GameState, TerrainType, TileKey, Unit } from '../types/game';
import { chebyshevDistance, getNeighbors8, tileKey } from './coords';
import { getEffectiveUnitStats } from './naval';
import {
  getCityAt,
  getTerritoryOwnerId,
  getTile,
  getUnitAt,
  isUnitVisibleToPlayer,
} from './queries';
import { hasTech } from './tech';
import { evaluateTasksForPlayer, syncTradeNetworkPopulations } from './tasks';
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

/**
 * Reveals any hidden enemy units within Chebyshev distance 1 of (x, z).
 */
export function revealHiddenEnemiesNear(
  units: Record<string, Unit>,
  observerOwnerId: string,
  x: number,
  z: number,
): Record<string, Unit> {
  let changed = false;
  const nextUnits: Record<string, Unit> = { ...units };
  for (const [id, other] of Object.entries(units)) {
    if (
      other.ownerId !== observerOwnerId &&
      other.isHidden &&
      chebyshevDistance(other, { x, z }) <= 1
    ) {
      nextUnits[id] = { ...other, isHidden: false };
      changed = true;
    }
  }
  return changed ? nextUnits : units;
}

function hasAdjacentEnemyDetector(
  units: Record<string, Unit>,
  ownerId: string,
  x: number,
  z: number,
): boolean {
  for (const other of Object.values(units)) {
    if (other.ownerId === ownerId) continue;
    if (chebyshevDistance(other, { x, z }) <= 1 && getEffectiveUnitStats(other).detect) {
      return true;
    }
  }
  return false;
}

export function getValidMoveTiles(state: GameState, unitId: string): TileKey[] {
  if (state.winnerId) return [];
  const unit = state.units[unitId];
  if (!unit) return [];
  if (unit.ownerId !== state.activePlayerId) return [];

  const eff = getEffectiveUnitStats(unit);
  if (unit.hasMoved || eff.movement <= 0) return [];

  const isShip = Boolean(unit.shipType);
  const isSeaUnit = isShip || eff.floatOnly;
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
    const fromRoad = !isSeaUnit && tileHasRoadOrCity(state, current.coord.x, current.coord.z);

    for (const next of getNeighbors8(current.coord.x, current.coord.z, state.mapSize)) {
      const nextKey = tileKey(next.x, next.z);
      const tile = getTile(state, next.x, next.z);
      if (!tile) continue;

      // Visible units block movement; hidden enemy units remain secret until bumped
      const occupant = getUnitAt(state, next.x, next.z);
      if (occupant && isUnitVisibleToPlayer(occupant, unit.ownerId)) continue;

      let canEnter = false;
      let stopsMovement = false;

      if (isSeaUnit) {
        if (tile.terrain === 'water') {
          canEnter = true;
        } else if (tile.terrain === 'ocean') {
          canEnter = hasTech(state, unit.ownerId, 'sailing');
        } else if (isShip && !eff.floatOnly) {
          // Carrying ships disembark onto passable land (ends movement on landing)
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

      const toRoad = !isSeaUnit && tileHasRoadOrCity(state, next.x, next.z);
      const stepCost = fromRoad && toRoad ? 1 : 2;
      const nextCost = current.cost + stepCost;
      if (nextCost > maxCost) continue;

      const prevCost = bestCost.get(nextKey);
      if (prevCost !== undefined && prevCost <= nextCost) continue;

      bestCost.set(nextKey, nextCost);
      reachable.add(nextKey);

      // Hidden enemy unit stops further BFS expansion silently only when bumped on move;
      // Creep ignores rough-terrain stop on forests/mountains.
      if (!isSeaUnit && !eff.creep && tile.terrain !== 'plains' && !(fromRoad && toRoad)) {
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
  const eff = getEffectiveUnitStats(unit);
  const destinationTile = getTile(state, targetX, targetZ);
  if (!destinationTile) return state;

  // Bump-reveal if a hidden enemy Cloak/Dinghy occupies the destination tile
  const hiddenBlocker = getUnitAt(state, targetX, targetZ);
  if (hiddenBlocker && hiddenBlocker.ownerId !== unit.ownerId && hiddenBlocker.isHidden) {
    const usedEscape = unit.hasAttacked && eff.escape;
    return {
      ...state,
      units: {
        ...state.units,
        [hiddenBlocker.id]: {
          ...hiddenBlocker,
          isHidden: false,
        },
        [unitId]: {
          ...unit,
          hasMoved: true,
          hasEscaped: usedEscape ? true : unit.hasEscaped,
        },
      },
    };
  }

  // Determine embark / disembark transition (Dagger on Port becomes Pirate!)
  let nextType = unit.type;
  let nextMovement = unit.movement;
  let nextShipType = unit.shipType;
  if (
    !unit.shipType &&
    !eff.floatOnly &&
    destinationTile.terrain === 'water' &&
    destinationTile.improvement === 'port'
  ) {
    if (unit.type === 'giant') {
      nextShipType = 'juggernaut';
    } else if (unit.type === 'cloak') {
      nextShipType = 'dinghy';
    } else if (unit.type === 'dagger') {
      nextType = 'pirate';
      nextMovement = UNIT_STATS.pirate.movement;
      nextShipType = undefined;
    } else {
      nextShipType = 'raft';
    }
  } else if (unit.shipType && !isSeaTerrain(destinationTile.terrain)) {
    nextShipType = undefined;
  }

  const hasScoutVision =
    eff.scout || nextShipType === 'scout' || nextShipType === 'dinghy';
  const visionRadius =
    destinationTile.terrain === 'mountain'
      ? MOUNTAIN_VISION_RADIUS
      : hasScoutVision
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

  const usedEscape = unit.hasAttacked && eff.escape;
  const canCloak = eff.hide || nextShipType === 'dinghy';
  const nextIsHidden = canCloak
    ? !hasAdjacentEnemyDetector(state.units, unit.ownerId, targetX, targetZ)
    : false;

  const updatedUnits: Record<string, Unit> = {
    ...state.units,
    [unitId]: {
      ...unit,
      type: nextType,
      movement: nextMovement,
      shipType: nextShipType,
      isHidden: nextIsHidden || undefined,
      x: targetX,
      z: targetZ,
      hasMoved: true,
      hasEscaped: usedEscape ? true : unit.hasEscaped,
    },
  };

  // Moving adjacent to any hidden enemy unit detects and reveals them
  const revealedUnits = revealHiddenEnemiesNear(
    updatedUnits,
    unit.ownerId,
    targetX,
    targetZ,
  );

  const nextState: GameState = {
    ...state,
    players: nextPlayers,
    tiles: nextTiles,
    units: revealedUnits,
  };

  const revealedState = revealTilesAround(
    nextState,
    unit.ownerId,
    targetX,
    targetZ,
    visionRadius,
  );
  return evaluateTasksForPlayer(
    syncTradeNetworkPopulations(revealedState),
    unit.ownerId,
  );
}
