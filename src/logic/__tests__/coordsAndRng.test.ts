import { describe, expect, it } from 'vitest';
import {
  chebyshevDistance,
  getNeighbors8,
  getTilesInRadius,
  inBounds,
  parseTileKey,
  tileKey,
} from '../coords';
import { createRng } from '../rng';

describe('coords', () => {
  it('round-trips tileKey and parseTileKey', () => {
    const key = tileKey(3, 7);
    expect(key).toBe('3,7');
    expect(parseTileKey(key)).toEqual({ x: 3, z: 7 });
  });

  it('computes 8-directional neighbors with edge clamping', () => {
    expect(getNeighbors8(5, 5, 11)).toHaveLength(8);
    expect(getNeighbors8(0, 0, 11)).toHaveLength(3);
    expect(getNeighbors8(0, 5, 11)).toHaveLength(5);
  });

  it('computes 3x3 radius area and Chebyshev distance', () => {
    expect(getTilesInRadius(5, 5, 1, 11)).toHaveLength(9);
    expect(getTilesInRadius(0, 0, 1, 11)).toHaveLength(4);
    expect(chebyshevDistance({ x: 2, z: 2 }, { x: 3, z: 3 })).toBe(1);
    expect(chebyshevDistance({ x: 2, z: 2 }, { x: 4, z: 3 })).toBe(2);
    expect(inBounds(10, 10, 11)).toBe(true);
    expect(inBounds(11, 10, 11)).toBe(false);
  });
});

describe('rng', () => {
  it('produces identical sequences for identical seeds', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).toEqual(seqB);
    expect(seqA.every((n) => n >= 0 && n < 1)).toBe(true);
  });

  it('produces different sequences for different seeds', () => {
    const a = createRng(1);
    const b = createRng(2);
    expect(a()).not.toBe(b());
  });
});
