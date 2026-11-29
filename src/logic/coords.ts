import type { Coord, TileKey } from '../types/game';

export function tileKey(x: number, z: number): TileKey {
  return `${x},${z}`;
}

export function parseTileKey(key: TileKey): Coord {
  const [xs, zs] = key.split(',');
  return { x: Number(xs), z: Number(zs) };
}

export function inBounds(x: number, z: number, mapSize: number): boolean {
  return x >= 0 && z >= 0 && x < mapSize && z < mapSize;
}

export function chebyshevDistance(a: Coord, b: Coord): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
}

export function getNeighbors8(x: number, z: number, mapSize: number): Coord[] {
  const neighbors: Coord[] = [];
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dz === 0) continue;
      const nx = x + dx;
      const nz = z + dz;
      if (inBounds(nx, nz, mapSize)) {
        neighbors.push({ x: nx, z: nz });
      }
    }
  }
  return neighbors;
}

export function getTilesInRadius(
  x: number,
  z: number,
  radius: number,
  mapSize: number,
): Coord[] {
  const coords: Coord[] = [];
  for (let dz = -radius; dz <= radius; dz++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const nx = x + dx;
      const nz = z + dz;
      if (inBounds(nx, nz, mapSize)) {
        coords.push({ x: nx, z: nz });
      }
    }
  }
  return coords;
}
