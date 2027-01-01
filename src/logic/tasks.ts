import { MONUMENT_DEFS, MONUMENT_IDS } from '../config/constants';
import type {
  City,
  Coord,
  GameState,
  MonumentId,
  Player,
  PlayerStats,
  TechId,
  TileKey,
} from '../types/game';
import { getNeighbors8, tileKey } from './coords';

export const PORT_CONNECTION_MAX_DISTANCE = 5;

export interface PortSeaRoute {
  fromKey: TileKey;
  toKey: TileKey;
  path: Coord[];
}

export interface TaskProgressItem {
  id: MonumentId;
  name: string;
  taskName: string;
  goalLabel: string;
  requiredTech?: TechId;
  hasRequiredTech: boolean;
  current: number;
  target: number;
  unlocked: boolean;
  placed: boolean;
  readyToPlace: boolean;
}

export function getPlayerStats(player: Player): PlayerStats {
  return (
    player.stats ?? {
      kills: 0,
      peacefulTurns: 0,
      attackedThisTurn: false,
      roadsBuilt: 0,
    }
  );
}

/**
 * Returns the player's own Capital if they currently control it.
 * If the player's original Capital has been lost to an enemy, returns undefined.
 */
export function getPlayerCapital(
  state: GameState,
  playerId: string,
): City | undefined {
  const ownedCities = Object.values(state.cities).filter(
    (c) => c.ownerId === playerId,
  );
  // Prefer the player's own original Capital; if a legacy save omitted originalOwnerId,
  // fall back to any owned capital city.
  return (
    ownedCities.find((c) => c.isCapital && c.originalOwnerId === playerId) ??
    ownedCities.find((c) => c.isCapital && !c.originalOwnerId)
  );
}

/**
 * Finds the shortest shallow-water route (<= PORT_CONNECTION_MAX_DISTANCE steps)
 * connecting two owned Ports. Every tile along the route must be:
 * - shallow 'water' (not deep 'ocean'),
 * - explored by playerId (not covered by clouds), and
 * - not owned by an enemy player.
 */
export function findSeaPortRoute(
  state: GameState,
  playerId: string,
  portA: Coord,
  portB: Coord,
): Coord[] | null {
  const player = state.players[playerId];
  if (!player) return null;

  const startKey = tileKey(portA.x, portA.z);
  const goalKey = tileKey(portB.x, portB.z);
  if (startKey === goalKey) return [portA];

  const isPassableSeaLink = (k: TileKey): boolean => {
    const tile = state.tiles[k];
    if (!tile || tile.terrain !== 'water') return false;
    if (!player.exploredTiles[k]) return false;
    if (tile.territoryCityId) {
      const ownerId = state.cities[tile.territoryCityId]?.ownerId;
      if (ownerId && ownerId !== playerId) return false;
    }
    return true;
  };

  if (!isPassableSeaLink(startKey) || !isPassableSeaLink(goalKey)) return null;

  const visited = new Set<TileKey>([startKey]);
  const parent = new Map<TileKey, { prevKey: TileKey | null; coord: Coord }>();
  parent.set(startKey, { prevKey: null, coord: portA });

  const queue: Array<{ coord: Coord; key: TileKey; dist: number }> = [
    { coord: portA, key: startKey, dist: 0 },
  ];

  while (queue.length > 0) {
    const { coord, key, dist } = queue.shift()!;
    if (dist >= PORT_CONNECTION_MAX_DISTANCE) continue;

    for (const n of getNeighbors8(coord.x, coord.z, state.mapSize)) {
      const nk = tileKey(n.x, n.z);
      if (visited.has(nk)) continue;
      if (!isPassableSeaLink(nk)) continue;
      visited.add(nk);
      parent.set(nk, { prevKey: key, coord: n });
      if (nk === goalKey) {
        const path: Coord[] = [];
        let cursor: TileKey | null = nk;
        while (cursor !== null) {
          const step: { prevKey: TileKey | null; coord: Coord } | undefined =
            parent.get(cursor);
          if (!step) break;
          path.push(step.coord);
          cursor = step.prevKey;
        }
        return path.reverse();
      }
      queue.push({ coord: n, key: nk, dist: dist + 1 });
    }
  }

  return null;
}

/**
 * Checks whether two Ports owned by playerId connect over shallow water within
 * PORT_CONNECTION_MAX_DISTANCE (5) steps.
 */
export function arePortsConnectedOverSea(
  state: GameState,
  playerId: string,
  portA: Coord,
  portB: Coord,
): boolean {
  return findSeaPortRoute(state, playerId, portA, portB) !== null;
}

/**
 * Returns every unique pair of Ports owned by playerId that are linked over
 * shallow water (within 5 explored, non-enemy water tiles), along with their
 * shortest tile coordinate path for rendering faint waterway lines.
 */
export function getConnectedPortRoutes(
  state: GameState,
  playerId: string,
): PortSeaRoute[] {
  const ownedPorts: Array<{ coord: Coord; key: TileKey; cityId: string }> = [];
  for (const [k, tile] of Object.entries(state.tiles)) {
    if (tile.improvement === 'port' && tile.territoryCityId) {
      const city = state.cities[tile.territoryCityId];
      if (city && city.ownerId === playerId) {
        ownedPorts.push({ coord: { x: tile.x, z: tile.z }, key: k, cityId: city.id });
      }
    }
  }

  const routes: PortSeaRoute[] = [];
  for (let i = 0; i < ownedPorts.length; i++) {
    for (let j = i + 1; j < ownedPorts.length; j++) {
      const a = ownedPorts[i];
      const b = ownedPorts[j];
      // Skip links between two ports belonging to the same city
      if (a.cityId === b.cityId) continue;
      const path = findSeaPortRoute(state, playerId, a.coord, b.coord);
      if (path && path.length >= 2) {
        const [fromKey, toKey] = a.key < b.key ? [a.key, b.key] : [b.key, a.key];
        routes.push({ fromKey, toKey, path });
      }
    }
  }
  return routes;
}

/**
 * Returns the set of city IDs owned by playerId connected to their Capital
 * via Roads and/or <=5-tile shallow-water Ports.
 * If the player does not currently control their Capital, returns an empty set.
 */
export function getConnectedCityIds(
  state: GameState,
  playerId: string,
): Set<string> {
  const capital = getPlayerCapital(state, playerId);
  if (!capital) return new Set();

  const ownedCities = Object.values(state.cities).filter(
    (c) => c.ownerId === playerId,
  );
  const cityByKey = new Map<TileKey, string>();
  for (const c of ownedCities) {
    cityByKey.set(tileKey(c.x, c.z), c.id);
  }

  // Collect all owned Ports (a port connects to its territory city + adjacent road/city tiles + ports within 5 shallow water tiles)
  const ownedPorts: Array<{ coord: Coord; key: TileKey; cityId: string }> = [];
  for (const [k, tile] of Object.entries(state.tiles)) {
    if (tile.improvement === 'port' && tile.territoryCityId) {
      const city = state.cities[tile.territoryCityId];
      if (city && city.ownerId === playerId) {
        ownedPorts.push({ coord: { x: tile.x, z: tile.z }, key: k, cityId: city.id });
      }
    }
  }

  const visitedTiles = new Set<TileKey>();
  const connectedCities = new Set<string>();
  const queue: Coord[] = [];

  const enqueueTile = (coord: Coord) => {
    const k = tileKey(coord.x, coord.z);
    if (visitedTiles.has(k)) return;
    visitedTiles.add(k);
    queue.push(coord);
    const cityId = cityByKey.get(k);
    if (cityId && !connectedCities.has(cityId)) {
      connectedCities.add(cityId);
      // Every owned Port inside a connected city joins the network
      for (const p of ownedPorts) {
        if (p.cityId === cityId) enqueueTile(p.coord);
      }
    }
  };

  enqueueTile({ x: capital.x, z: capital.z });

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const currKey = tileKey(curr.x, curr.z);
    const currTile = state.tiles[currKey];

    // If current tile is an owned Port, link its owning city AND jump to any other owned Port connected over <=5 shallow water tiles
    if (currTile?.improvement === 'port' && currTile.territoryCityId) {
      const portCity = state.cities[currTile.territoryCityId];
      if (portCity && portCity.ownerId === playerId) {
        enqueueTile({ x: portCity.x, z: portCity.z });
      }
      for (const other of ownedPorts) {
        if (!visitedTiles.has(other.key) && arePortsConnectedOverSea(state, playerId, curr, other.coord)) {
          enqueueTile(other.coord);
        }
      }
    }

    // Standard land road/city/port adjacency traversal
    for (const n of getNeighbors8(curr.x, curr.z, state.mapSize)) {
      const nk = tileKey(n.x, n.z);
      if (visitedTiles.has(nk)) continue;
      const nTile = state.tiles[nk];
      if (!nTile) continue;
      // Do not route land roads through enemy territory
      if (nTile.territoryCityId) {
        const ownerId = state.cities[nTile.territoryCityId]?.ownerId;
        if (ownerId && ownerId !== playerId) continue;
      }
      const isOwnedCity = cityByKey.has(nk);
      const isOwnedPort =
        nTile.improvement === 'port' &&
        Boolean(nTile.territoryCityId && state.cities[nTile.territoryCityId]?.ownerId === playerId);
      if (isOwnedCity || isOwnedPort || nTile.hasRoad) {
        enqueueTile(n);
      }
    }
  }

  return connectedCities;
}

function applyNetworkPopDelta(city: City, delta: number, nextNetworkPop: number): City {
  let nextLevel = city.level;
  let nextPopulation = city.population + delta;
  const nextPending = [...city.pendingRewards];

  if (delta > 0) {
    while (nextPopulation >= nextLevel + 1) {
      nextPopulation -= nextLevel + 1;
      nextLevel += 1;
      nextPending.push(nextLevel);
    }
  }

  const nextCity: City = {
    ...city,
    level: nextLevel,
    population: nextPopulation,
    pendingRewards: nextPending,
  };
  if (nextNetworkPop > 0) {
    nextCity.networkPop = nextNetworkPop;
  } else {
    delete nextCity.networkPop;
  }
  return nextCity;
}

/**
 * Synchronizes Capital Trade Network population across all players:
 * - Each village/city connected to the player's Capital via Roads or <=5-tile shallow-water Ports
 *   grants +1 Pop to the Capital FIRST, then +1 Pop to the connected village.
 * - If a route is broken or the player loses their Capital, all network population is removed
 *   (reducing population without de-leveling, matching Polytopia).
 */
export function syncTradeNetworkPopulations(state: GameState): GameState {
  let changed = false;
  const nextCities = { ...state.cities };

  for (const playerId of state.playerOrder) {
    const capital = getPlayerCapital(state, playerId);
    const connectedIds = getConnectedCityIds(state, playerId);
    const ownedCities = Object.values(nextCities).filter((c) => c.ownerId === playerId);

    // Always process Capital FIRST so its population & level-up rewards trigger before villages
    if (capital) {
      const desiredCapPop = Math.max(0, connectedIds.size - 1);
      const currentCapPop = capital.networkPop ?? 0;
      const capDelta = desiredCapPop - currentCapPop;
      if (capDelta !== 0) {
        nextCities[capital.id] = applyNetworkPopDelta(
          nextCities[capital.id],
          capDelta,
          desiredCapPop,
        );
        changed = true;
      }
    }

    // Then process every other owned city/village
    for (const city of ownedCities) {
      if (capital && city.id === capital.id) continue;
      const desiredPop = connectedIds.has(city.id) ? 1 : 0;
      const currentPop = city.networkPop ?? 0;
      const delta = desiredPop - currentPop;
      if (delta !== 0) {
        nextCities[city.id] = applyNetworkPopDelta(
          nextCities[city.id],
          delta,
          desiredPop,
        );
        changed = true;
      }
    }
  }

  if (!changed) return state;
  return {
    ...state,
    cities: nextCities,
  };
}

/**
 * Checks whether at least 2 cities owned by playerId are connected via Roads or <=5-tile shallow-water Ports.
 */
export function hasConnectedCities(state: GameState, playerId: string): boolean {
  return getConnectedCityIds(state, playerId).size >= 2;
}

export function getTaskProgress(
  state: GameState,
  playerId: string,
): TaskProgressItem[] {
  const player = state.players[playerId];
  if (!player) return [];

  const stats = getPlayerStats(player);
  const totalTiles = state.mapSize * state.mapSize;
  const exploredCount = Object.keys(player.exploredTiles).length;
  const exploredPct = Math.floor((exploredCount / totalTiles) * 100);
  const techCount = Object.keys(player.unlockedTechs).length;
  const connected = hasConnectedCities(state, playerId);

  return MONUMENT_IDS.map((id) => {
    const def = MONUMENT_DEFS[id];
    const hasRequiredTech =
      !def.requiredTech || Boolean(player.unlockedTechs[def.requiredTech]);
    const alreadyUnlocked = Boolean(player.unlockedMonuments?.[id]);
    const placed = Boolean(player.placedMonuments?.[id]);

    let current = 0;
    switch (id) {
      case 'gate_of_power':
        current = stats.kills;
        break;
      case 'eye_of_god':
        current = exploredCount >= totalTiles ? 100 : exploredPct;
        break;
      case 'altar_of_peace':
        current = stats.peacefulTurns;
        break;
      case 'grand_bazaar':
        current = connected ? def.target : stats.roadsBuilt;
        break;
      case 'emperors_tomb':
        current = player.stars;
        break;
      case 'tower_of_wisdom':
        current = techCount;
        break;
    }

    const met = hasRequiredTech && current >= def.target;
    const unlocked = alreadyUnlocked || met;

    return {
      id,
      name: def.name,
      taskName: def.taskName,
      goalLabel: def.goalLabel,
      requiredTech: def.requiredTech,
      hasRequiredTech,
      current: Math.min(current, def.target),
      target: def.target,
      unlocked,
      placed,
      readyToPlace: unlocked && !placed,
    };
  });
}

export function getReadyMonuments(
  state: GameState,
  playerId: string,
): MonumentId[] {
  return getTaskProgress(state, playerId)
    .filter((t) => t.readyToPlace)
    .map((t) => t.id);
}

/**
 * Permanently marks any newly completed tasks as unlocked monuments on the player.
 */
export function evaluateTasksForPlayer(
  state: GameState,
  playerId: string,
): GameState {
  const player = state.players[playerId];
  if (!player) return state;

  const progress = getTaskProgress(state, playerId);
  let changed = false;
  const nextUnlocked = { ...(player.unlockedMonuments ?? {}) };

  for (const item of progress) {
    if (item.unlocked && !nextUnlocked[item.id]) {
      nextUnlocked[item.id] = true;
      changed = true;
    }
  }

  if (!changed) return state;
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...player,
        unlockedMonuments: nextUnlocked,
      },
    },
  };
}
