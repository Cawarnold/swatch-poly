import {
  CITY_NAMES,
  MAP_SIZE,
  PLAYER_COLORS,
  STARTING_STARS,
  TERRAIN_PASSABLE,
  UNIT_STATS,
  VISION_RADIUS,
} from '../config/constants';
import type {
  City,
  Coord,
  GameMode,
  GameState,
  Player,
  TerrainType,
  Tile,
  Unit,
} from '../types/game';
import { claimTerritory } from './cities';
import { chebyshevDistance, getNeighbors8, getTilesInRadius, tileKey } from './coords';
import { createRng, randomInt } from './rng';
import { revealTilesAround } from './visibility';

function createValueNoise2D(seed: number, gridSize: number): (x: number, z: number) => number {
  const rng = createRng(seed);
  const grid: number[][] = [];
  for (let z = 0; z <= gridSize; z++) {
    const row: number[] = [];
    for (let x = 0; x <= gridSize; x++) {
      row.push(rng());
    }
    grid.push(row);
  }

  return (u: number, v: number) => {
    const gx = u * gridSize;
    const gz = v * gridSize;
    const x0 = Math.min(Math.floor(gx), gridSize - 1);
    const z0 = Math.min(Math.floor(gz), gridSize - 1);
    const tx = gx - x0;
    const tz = gz - z0;
    const sx = tx * tx * (3 - 2 * tx);
    const sz = tz * tz * (3 - 2 * tz);

    const n00 = grid[z0][x0];
    const n10 = grid[z0][x0 + 1];
    const n01 = grid[z0 + 1][x0];
    const n11 = grid[z0 + 1][x0 + 1];

    const nx0 = n00 * (1 - sx) + n10 * sx;
    const nx1 = n01 * (1 - sx) + n11 * sx;
    return nx0 * (1 - sz) + nx1 * sz;
  };
}

function ensurePassableSpawn(
  tiles: Record<string, Tile>,
  coord: Coord,
  mapSize: number,
): void {
  tiles[tileKey(coord.x, coord.z)] = {
    x: coord.x,
    z: coord.z,
    terrain: 'plains',
  };

  const neighbors = getNeighbors8(coord.x, coord.z, mapSize);
  let passableCount = neighbors.filter(
    (n) => TERRAIN_PASSABLE[tiles[tileKey(n.x, n.z)].terrain],
  ).length;

  for (const n of neighbors) {
    if (passableCount >= 3) break;
    const isEdge = n.x === 0 || n.z === 0 || n.x === mapSize - 1 || n.z === mapSize - 1;
    if (isEdge) continue;
    const key = tileKey(n.x, n.z);
    if (!TERRAIN_PASSABLE[tiles[key].terrain]) {
      tiles[key] = { x: n.x, z: n.z, terrain: 'plains' };
      passableCount++;
    }
  }
}

function pickSpawnInBox(
  tiles: Record<string, Tile>,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  fallback: Coord,
  rng: () => number,
): Coord {
  const candidates: Coord[] = [];
  for (let z = minZ; z <= maxZ; z++) {
    for (let x = minX; x <= maxX; x++) {
      const tile = tiles[tileKey(x, z)];
      if (tile && (tile.terrain === 'plains' || tile.terrain === 'forest')) {
        candidates.push({ x, z });
      }
    }
  }
  if (candidates.length === 0) return fallback;
  return candidates[randomInt(rng, 0, candidates.length - 1)];
}

export function createInitialGame(
  seed: number,
  mapSize = MAP_SIZE,
  mode: GameMode = 'vs-ai',
): GameState {
  const normalizedSeed = seed >>> 0;
  const rng = createRng(normalizedSeed);
  const elevationNoise = createValueNoise2D(normalizedSeed ^ 0x9e3779b9, 4);
  const biomeNoise = createValueNoise2D(normalizedSeed ^ 0x85ebca6b, 5);

  const center = (mapSize - 1) / 2;
  const maxRadius = Math.max(1, center);
  const tiles: Record<string, Tile> = {};

  for (let z = 0; z < mapSize; z++) {
    for (let x = 0; x < mapSize; x++) {
      const isEdge = x === 0 || z === 0 || x === mapSize - 1 || z === mapSize - 1;
      let terrain: TerrainType = 'water';

      if (!isEdge) {
        const dx = (x - center) / maxRadius;
        const dz = (z - center) / maxRadius;
        const dist = Math.sqrt(dx * dx + dz * dz);
        const elevation = elevationNoise(x / (mapSize - 1), z / (mapSize - 1));
        const islandScore = 1 - dist * 0.85 + (elevation - 0.5) * 0.5;

        if (islandScore > 0.28) {
          const biome = biomeNoise(x / (mapSize - 1), z / (mapSize - 1));
          const roll = rng();
          if (biome > 0.74 || (biome > 0.64 && roll > 0.68)) {
            terrain = 'mountain';
          } else if (biome > 0.42 && roll > 0.34) {
            terrain = 'forest';
          } else {
            terrain = 'plains';
          }
        }
      }

      tiles[tileKey(x, z)] = { x, z, terrain };
    }
  }

  // Spawn Player 1 (top-left interior) and Player 2 (bottom-right interior)
  // Keeping spawns near opposite corners leaves clean non-overlapping room for villages.
  const p1Spawn = pickSpawnInBox(
    tiles,
    2,
    Math.min(3, mapSize - 3),
    2,
    Math.min(3, mapSize - 3),
    { x: 2, z: 2 },
    rng,
  );
  const p2Spawn = pickSpawnInBox(
    tiles,
    Math.max(2, mapSize - 4),
    mapSize - 3,
    Math.max(2, mapSize - 4),
    mapSize - 3,
    { x: mapSize - 3, z: mapSize - 3 },
    rng,
  );

  ensurePassableSpawn(tiles, p1Spawn, mapSize);
  ensurePassableSpawn(tiles, p2Spawn, mapSize);

  const p1: Player = {
    id: 'p1',
    name: 'Player 1',
    color: PLAYER_COLORS[0],
    stars: STARTING_STARS,
    isAI: false,
    exploredTiles: {},
    unlockedTechs: { organization: true },
  };

  const p2: Player = {
    id: 'p2',
    name: mode === 'vs-ai' ? 'Player 2 (AI)' : 'Player 2',
    color: PLAYER_COLORS[1],
    stars: STARTING_STARS,
    isAI: mode === 'vs-ai',
    exploredTiles: {},
    unlockedTechs: { hunting: true },
  };

  const c1: City = {
    id: 'city-1',
    ownerId: 'p1',
    originalOwnerId: 'p1',
    name: CITY_NAMES[0],
    level: 1,
    population: 0,
    isCapital: true,
    hasWorkshop: false,
    hasWall: false,
    borderRadius: 1,
    parks: 0,
    pendingRewards: [],
    x: p1Spawn.x,
    z: p1Spawn.z,
  };

  const c2: City = {
    id: 'city-2',
    ownerId: 'p2',
    originalOwnerId: 'p2',
    name: CITY_NAMES[1],
    level: 1,
    population: 0,
    isCapital: true,
    hasWorkshop: false,
    hasWall: false,
    borderRadius: 1,
    parks: 0,
    pendingRewards: [],
    x: p2Spawn.x,
    z: p2Spawn.z,
  };

  const warriorStats = UNIT_STATS.warrior;
  const u1: Unit = {
    id: 'unit-1',
    ownerId: 'p1',
    homeCityId: c1.id,
    type: 'warrior',
    hp: warriorStats.maxHp,
    maxHp: warriorStats.maxHp,
    attack: warriorStats.attack,
    defense: warriorStats.defense,
    movement: warriorStats.movement,
    range: warriorStats.range,
    kills: 0,
    isVeteran: false,
    hasMoved: false,
    hasAttacked: false,
    x: p1Spawn.x,
    z: p1Spawn.z,
  };

  const u2: Unit = {
    id: 'unit-2',
    ownerId: 'p2',
    homeCityId: c2.id,
    type: 'warrior',
    hp: warriorStats.maxHp,
    maxHp: warriorStats.maxHp,
    attack: warriorStats.attack,
    defense: warriorStats.defense,
    movement: warriorStats.movement,
    range: warriorStats.range,
    kills: 0,
    isVeteran: false,
    hasMoved: false,
    hasAttacked: false,
    x: p2Spawn.x,
    z: p2Spawn.z,
  };

  // Place up to 3 neutral villages strictly spaced so their 3x3 territories (the village
  // + its 8 surrounding tiles) NEVER overlap any Capital's or other village's 3x3 territory.
  // Two 3x3 squares are disjoint iff their Chebyshev distance is >= 3.
  const MIN_SITE_SPACING = 3;
  const placedSites: Coord[] = [p1Spawn, p2Spawn];
  const landCandidates: Coord[] = [];
  const interiorCandidates: Coord[] = [];
  for (let z = 2; z <= mapSize - 3; z++) {
    for (let x = 2; x <= mapSize - 3; x++) {
      const tile = tiles[tileKey(x, z)];
      if (tile.terrain !== 'water') {
        landCandidates.push({ x, z });
      } else {
        interiorCandidates.push({ x, z });
      }
    }
  }

  const shuffle = (arr: Coord[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randomInt(rng, 0, i);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
  };
  shuffle(landCandidates);
  shuffle(interiorCandidates);

  let villagesPlaced = 0;
  const tryPlaceFrom = (pool: Coord[], targetCount: number) => {
    for (const candidate of pool) {
      if (villagesPlaced >= targetCount) break;
      const farEnough = placedSites.every(
        (site) => chebyshevDistance(site, candidate) >= MIN_SITE_SPACING,
      );
      if (!farEnough) continue;

      const key = tileKey(candidate.x, candidate.z);
      tiles[key] = {
        x: candidate.x,
        z: candidate.z,
        terrain: 'plains',
        hasVillage: true,
      };
      placedSites.push(candidate);
      villagesPlaced++;
    }
  };

  tryPlaceFrom(landCandidates, 3);
  if (villagesPlaced < 2) {
    tryPlaceFrom(interiorCandidates, 2);
  }

  // Classify sea tiles: coastal tiles touching land stay shallow 'water'; deep sea becomes 'ocean'
  for (const tile of Object.values(tiles)) {
    if (tile.terrain !== 'water') continue;
    const touchesLand = getNeighbors8(tile.x, tile.z, mapSize).some((n) => {
      const nt = tiles[tileKey(n.x, n.z)].terrain;
      return nt !== 'water' && nt !== 'ocean';
    });
    if (!touchesLand) {
      tiles[tileKey(tile.x, tile.z)] = { ...tile, terrain: 'ocean' };
    }
  }

  // Scatter harvestable resources on non-city, non-village tiles
  const reservedKeys = new Set(placedSites.map((c) => tileKey(c.x, c.z)));
  let oreCount = 0;
  let starfishCount = 0;
  const mountainTiles: Tile[] = [];
  const oceanTiles: Tile[] = [];
  for (const tile of Object.values(tiles)) {
    const key = tileKey(tile.x, tile.z);
    if (reservedKeys.has(key)) continue;
    if (tile.terrain === 'plains') {
      const roll = rng();
      if (roll < 0.22) {
        tiles[key] = { ...tile, resource: 'fruit' };
      } else if (roll < 0.45) {
        tiles[key] = { ...tile, resource: 'crop' };
      }
    } else if (tile.terrain === 'forest' && rng() < 0.34) {
      tiles[key] = { ...tile, resource: 'game' };
    } else if (tile.terrain === 'mountain') {
      mountainTiles.push(tile);
      if (rng() < 0.5) {
        tiles[key] = { ...tile, resource: 'ore' };
        oreCount++;
      }
    } else if (tile.terrain === 'water') {
      if (rng() < 0.32) {
        tiles[key] = { ...tile, resource: 'fish' };
      }
    } else if (tile.terrain === 'ocean') {
      oceanTiles.push(tile);
      if (rng() < 0.35) {
        tiles[key] = { ...tile, resource: 'starfish' };
        starfishCount++;
      }
    }
  }
  // Guarantee at least 1 mountain has Metal Ore if any mountains exist
  if (oreCount === 0 && mountainTiles.length > 0) {
    const chosen = mountainTiles[randomInt(rng, 0, mountainTiles.length - 1)];
    tiles[tileKey(chosen.x, chosen.z)] = { ...chosen, resource: 'ore' };
  }
  // Guarantee at least 1 ocean tile has a Starfish if any ocean tiles exist
  if (starfishCount === 0 && oceanTiles.length > 0) {
    const chosen = oceanTiles[randomInt(rng, 0, oceanTiles.length - 1)];
    tiles[tileKey(chosen.x, chosen.z)] = { ...chosen, resource: 'starfish' };
  }

  // Guarantee each Capital starts with at least 2 resources matching its starting tech:
  // P1 (Organization) -> 2 Fruit; P2 (Hunting) -> 2 Wild Game.
  const ensureStarterResources = (
    spawn: Coord,
    targetTerrain: 'plains' | 'forest',
    targetResource: 'fruit' | 'game',
  ) => {
    const radiusTiles = getTilesInRadius(spawn.x, spawn.z, 1, mapSize);
    let count = radiusTiles.filter(
      (c) => tiles[tileKey(c.x, c.z)].resource === targetResource,
    ).length;

    // Pass 1: use existing matching terrain without a resource
    for (const c of radiusTiles) {
      if (count >= 2) break;
      const key = tileKey(c.x, c.z);
      if (reservedKeys.has(key)) continue;
      const tile = tiles[key];
      if (tile.terrain === targetTerrain && !tile.resource) {
        tiles[key] = { ...tile, resource: targetResource };
        count++;
      }
    }

    // Pass 2: convert a non-edge plains/forest tile if still under 2
    for (const c of radiusTiles) {
      if (count >= 2) break;
      const isEdge = c.x === 0 || c.z === 0 || c.x === mapSize - 1 || c.z === mapSize - 1;
      if (isEdge) continue;
      const key = tileKey(c.x, c.z);
      if (reservedKeys.has(key)) continue;
      const tile = tiles[key];
      if (tile.resource === targetResource) continue;
      if (tile.terrain === 'plains' || tile.terrain === 'forest') {
        tiles[key] = { ...tile, terrain: targetTerrain, resource: targetResource };
        count++;
      }
    }
  };

  ensureStarterResources(p1Spawn, 'plains', 'fruit');
  ensureStarterResources(p2Spawn, 'forest', 'game');

  let state: GameState = {
    seed: normalizedSeed,
    mapSize,
    mode,
    turn: 1,
    activePlayerId: 'p1',
    playerOrder: ['p1', 'p2'],
    nextEntityId: 3,
    winnerId: null,
    players: { p1, p2 },
    tiles,
    units: { [u1.id]: u1, [u2.id]: u2 },
    cities: { [c1.id]: c1, [c2.id]: c2 },
  };

  state = claimTerritory(state, c1.id);
  state = claimTerritory(state, c2.id);
  state = revealTilesAround(state, 'p1', p1Spawn.x, p1Spawn.z, VISION_RADIUS);
  state = revealTilesAround(state, 'p2', p2Spawn.x, p2Spawn.z, VISION_RADIUS);

  return state;
}
