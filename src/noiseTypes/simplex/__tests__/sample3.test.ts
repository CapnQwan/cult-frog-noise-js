import { Random } from '@cult-frog/random';
import { describe, expect, it } from 'vitest';

import { cubeEdge3 } from '../../../gradient/index.js';
import { sample3 } from '../sample3.js';

const G3 = 1 / 6;

/** Min and max of `sample3` over `count` seeded random points, so every run sees the same inputs. */
function sampleRange(count: number, noiseSeed: number): [number, number] {
  const rng = new Random(1);
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < count; i++) {
    const value = sample3(
      rng.float(-10_000, 10_000),
      rng.float(-10_000, 10_000),
      rng.float(-10_000, 10_000),
      noiseSeed
    );
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return [min, max];
}

/**
 * Unscaled sum of every lattice corner's kernel within two cells of the sample,
 * without choosing a tetrahedron first. `sample3` sums only four corners, so the
 * two agree only if no other corner can reach the sample.
 */
function bruteForceSum(x: number, y: number, z: number, seed: number): number {
  const skew = (x + y + z) / 3;
  const i = Math.floor(x + skew);
  const j = Math.floor(y + skew);
  const k = Math.floor(z + skew);
  let sum = 0;
  for (let ck = k - 2; ck <= k + 2; ck++) {
    for (let cj = j - 2; cj <= j + 2; cj++) {
      for (let ci = i - 2; ci <= i + 2; ci++) {
        const unskew = (ci + cj + ck) * G3;
        const dx = x - (ci - unskew);
        const dy = y - (cj - unskew);
        const dz = z - (ck - unskew);
        const t = 0.5 - dx * dx - dy * dy - dz * dz;
        if (t > 0) sum += t ** 4 * cubeEdge3(ci, cj, ck, dx, dy, dz, seed);
      }
    }
  }
  return sum;
}

describe('simplex/sample3', () => {
  it('should be zero at every lattice corner', () => {
    for (let k = -6; k <= 6; k++) {
      for (let j = -6; j <= 6; j++) {
        for (let i = -6; i <= 6; i++) {
          const unskew = (i + j + k) * G3;
          expect(Math.abs(sample3(i - unskew, j - unskew, k - unskew, 0))).toBeLessThan(1e-12);
        }
      }
    }
  });

  it('should stay within [-1, 1]', () => {
    const [min, max] = sampleRange(100_000, 0);
    expect(min).toBeGreaterThanOrEqual(-1);
    expect(max).toBeLessThanOrEqual(1);
  });

  it('should use most of the [-1, 1] range', () => {
    const [min, max] = sampleRange(100_000, 0);
    expect(min).toBeLessThan(-0.95);
    expect(max).toBeGreaterThan(0.95);
  });

  /**
   * The brute-force sum is continuous by construction, so matching it at random
   * points shows the tetrahedron selection is right and the √0.5 kernel never
   * reaches a corner outside the tetrahedron, which is what would cause seams.
   * The tolerance only absorbs rounding: the two compute corner offsets in a
   * different order, while a dropped corner would be off by orders of magnitude more.
   */
  it('should equal the sum over every nearby lattice corner', () => {
    const ratio = sample3(0.3, 0.4, 0.2, 5) / bruteForceSum(0.3, 0.4, 0.2, 5);
    const rng = new Random(2);
    for (let n = 0; n < 5_000; n++) {
      const x = rng.float(-1_000, 1_000);
      const y = rng.float(-1_000, 1_000);
      const z = rng.float(-1_000, 1_000);
      expect(sample3(x, y, z, 5)).toBeCloseTo(bruteForceSum(x, y, z, 5) * ratio, 9);
    }
  });

  it('should return the same value for the same point and seed', () => {
    expect(sample3(12.34, -56.78, 9.01, 9)).toBe(sample3(12.34, -56.78, 9.01, 9));
  });

  it('should produce different noise for different seeds', () => {
    let differing = 0;
    for (let i = 0; i < 64; i++) {
      const x = i * 0.37 + 0.11;
      if (sample3(x, 0.5, 0.25, 0) !== sample3(x, 0.5, 0.25, 1)) differing++;
    }
    expect(differing).toBeGreaterThan(56);
  });

  /**
   * Pins the exact output for fixed inputs. Seeded noise promises the same
   * world for the same seed, so any change to these values breaks every
   * caller's existing seeds and must be deliberate.
   */
  it('should match the golden values', () => {
    expect(sample3(3.25, 7.75, 1.5, 0)).toBe(0.11773439509387786);
    expect(sample3(-12.4, 5.6, 0.3, 1)).toBe(-0.29084061001613054);
    expect(sample3(1000.1, -2000.3, 55.5, 42)).toBe(-0.3005047000000818);

    let sum = 0;
    for (let z = 0; z < 16; z++) {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          sum += sample3(x * 0.37 + 0.11, y * 0.29 + 0.07, z * 0.23 + 0.05, 7);
        }
      }
    }
    expect(sum).toBe(-40.52538692560474);
  });
});
