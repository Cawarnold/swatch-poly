import {
  CAPITAL_NAMES,
  MAP_SIZE,
  PLAYER_COLORS,
  STARTING_STARS,
  TERRAIN_PASSABLE,
  UNIT_STATS,
  VISION_RADIUS,
} from '../config/constants';
import type { City, GameState, Player, TerrainType, Tile, Unit } from '../types/game';
import { getNeighbors8, tileKey } from './coords';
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

export function createInitialGame(seed: number, mapSize = MAP_SIZE): GameState {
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
        const islandScore = 1 - dist * 0.92 + (elevation - 0.5) * 0.55;

        if (islandScore > 0.34) {
          const biome = biomeNoise(x / (mapSize - 1), z / (mapSize - 1));
          const roll = rng();
          if (biome > 0.72 || (biome > 0.62 && roll > 0.65)) {
            terrain = 'mountain';
          } else if (biome > 0.42 && roll > 0.32) {
            terrain = 'forest';
          } else {
            terrain = 'plains';
          }
        }
      }

      tiles[tileKey(x, z)] = { x, z, terrain };
    }
  }

  // Pick a starting Capital near the island interior
  const minSpawn = Math.max(2, Math.floor(mapSize * 0.25));
  const maxSpawn = Math.min(mapSize - 3, Math.ceil(mapSize * 0.75));
  const candidates: Tile[] = [];
  for (let z = minSpawn; z <= maxSpawn; z++) {
    for (let x = minSpawn; x <= maxSpawn; x++) {
      const tile = tiles[tileKey(x, z)];
      if (tile.terrain === 'plains' || tile.terrain === 'forest') {
        candidates.push(tile);
      }
    }
  }

  const spawnCoord =
    candidates.length > 0
      ? candidates[randomInt(rng, 0, candidates.length - 1)]
      : { x: Math.floor(center), z: Math.floor(center) };

  // Guarantee Capital stands on plains
  tiles[tileKey(spawnCoord.x, spawnCoord.z)] = {
    x: spawnCoord.x,
    z: spawnCoord.z,
    terrain: 'plains',
  };

  // Guarantee at least 3 passable neighbors around the Capital
  const neighbors = getNeighbors8(spawnCoord.x, spawnCoord.z, mapSize);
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

  const playerId = 'p1';
  const player: Player = {
    id: playerId,
    name: 'Player 1',
    color: PLAYER_COLORS[0],
    stars: STARTING_STARS,
    isAI: false,
    exploredTiles: {},
  };

  const capitalName = CAPITAL_NAMES[randomInt(rng, 0, CAPITAL_NAMES.length - 1)];
  const capital: City = {
    id: 'city-1',
    ownerId: playerId,
    name: capitalName,
    level: 1,
    population: 0,
    isCapital: true,
    x: spawnCoord.x,
    z: spawnCoord.z,
  };

  const warriorStats = UNIT_STATS.warrior;
  const startingWarrior: Unit = {
    id: 'unit-1',
    ownerId: playerId,
    type: 'warrior',
    hp: warriorStats.maxHp,
    maxHp: warriorStats.maxHp,
    attack: warriorStats.attack,
    defense: warriorStats.defense,
    movement: warriorStats.movement,
    hasMoved: false,
    hasAttacked: false,
    x: spawnCoord.x,
    z: spawnCoord.z,
  };

  const baseState: GameState = {
    seed: normalizedSeed,
    mapSize,
    turn: 1,
    activePlayerId: playerId,
    playerOrder: [playerId],
    nextEntityId: 2,
    players: { [playerId]: player },
    tiles,
    units: { [startingWarrior.id]: startingWarrior },
    cities: { [capital.id]: capital },
  };

  return revealTilesAround(baseState, playerId, spawnCoord.x, spawnCoord.z, VISION_RADIUS);
}
