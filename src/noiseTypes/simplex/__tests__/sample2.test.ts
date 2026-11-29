import { Random } from '@cult-frog/random';
import { describe, expect, it } from 'vitest';

import { corner2, sample2 } from '../sample2.js';

const G2 = (3 - Math.sqrt(3)) / 6;
const S = Math.sqrt(3) / 2;

/** Offsets chosen so all twelve gradient dot products are distinct values. */
const DX = 1;
const DY = 10;
const GRADIENT_DOTS = [
  DX,
  S * DX + 0.5 * DY,
  0.5 * DX + S * DY,
  DY,
  -0.5 * DX + S * DY,
  -S * DX + 0.5 * DY,
  -DX,
  -S * DX - 0.5 * DY,
  -0.5 * DX - S * DY,
  -DY,
  0.5 * DX - S * DY,
  S * DX - 0.5 * DY,
];

/** Min and max of `sample2` over `count` seeded random points, so every run sees the same inputs. */
function sampleRange(count: number, noiseSeed: number): [number, number] {
  const rng = new Random(1);
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < count; i++) {
    const value = sample2(rng.float(-10_000, 10_000), rng.float(-10_000, 10_000), noiseSeed);
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return [min, max];
}

/**
 * Unscaled sum of every lattice corner's kernel within two cells of (`x`, `y`),
 * without choosing a triangle first. `sample2` sums only three corners, so the two
 * agree only if no other corner can reach the sample.
 */
function bruteForceSum(x: number, y: number, seed: number): number {
  const skew = (x + y) * ((Math.sqrt(3) - 1) / 2);
  const i = Math.floor(x + skew);
  const j = Math.floor(y + skew);
  let sum = 0;
  for (let cj = j - 2; cj <= j + 2; cj++) {
    for (let ci = i - 2; ci <= i + 2; ci++) {
      const unskew = (ci + cj) * G2;
      const dx = x - (ci - unskew);
      const dy = y - (cj - unskew);
      const t = 0.5 - dx * dx - dy * dy;
      if (t > 0) sum += t ** 4 * corner2(ci, cj, dx, dy, seed);
    }
  }
  return sum;
}

describe('simplex/sample2', () => {
  describe('corner2', () => {
    it('should return the dot product with one of the twelve gradients', () => {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          expect(GRADIENT_DOTS).toContain(corner2(x, y, DX, DY, 0));
        }
      }
    });

    it('should pick each gradient about equally often', () => {
      const size = 128;
      const counts = new Array<number>(GRADIENT_DOTS.length).fill(0);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const bucket = GRADIENT_DOTS.indexOf(corner2(x, y, DX, DY, 0));
          counts[bucket] = (counts[bucket] ?? 0) + 1;
        }
      }

      const expected = size ** 2 / GRADIENT_DOTS.length;
      for (const count of counts) {
        expect(count).toBeGreaterThan(expected * 0.9);
        expect(count).toBeLessThan(expected * 1.1);
      }
    });

    it('should depend on the seed', () => {
      let differing = 0;
      for (let x = 0; x < 64; x++) {
        if (corner2(x, 0, DX, DY, 0) !== corner2(x, 0, DX, DY, 1)) differing++;
      }
      expect(differing).toBeGreaterThan(48);
    });
  });

  describe('sample2', () => {
    it('should be zero at every lattice corner', () => {
      for (let j = -10; j <= 10; j++) {
        for (let i = -10; i <= 10; i++) {
          const unskew = (i + j) * G2;
          expect(Math.abs(sample2(i - unskew, j - unskew, 0))).toBeLessThan(1e-12);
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
     * points shows the triangle selection is right and no corner outside the
     * triangle is ever dropped, which is what would cause seams.
     * The tolerance only absorbs rounding: the two compute corner offsets in a
     * different order, while a dropped corner would be off by orders of magnitude more.
     */
    it('should equal the sum over every nearby lattice corner', () => {
      const ratio = sample2(0.3, 0.4, 5) / bruteForceSum(0.3, 0.4, 5);
      const rng = new Random(2);
      for (let n = 0; n < 5_000; n++) {
        const x = rng.float(-1_000, 1_000);
        const y = rng.float(-1_000, 1_000);
        expect(sample2(x, y, 5)).toBeCloseTo(bruteForceSum(x, y, 5) * ratio, 9);
      }
    });

    it('should return the same value for the same point and seed', () => {
      expect(sample2(12.34, -56.78, 9)).toBe(sample2(12.34, -56.78, 9));
    });

    it('should produce different noise for different seeds', () => {
      let differing = 0;
      for (let i = 0; i < 64; i++) {
        const x = i * 0.37 + 0.11;
        if (sample2(x, 0.5, 0) !== sample2(x, 0.5, 1)) differing++;
      }
      expect(differing).toBeGreaterThan(56);
    });

    /**
     * Pins the exact output for fixed inputs. Seeded noise promises the same
     * world for the same seed, so any change to these values breaks every
     * caller's existing seeds and must be deliberate.
     */
    it('should match the golden values', () => {
      expect(sample2(3.25, 7.75, 0)).toBe(0.37139294634827186);
      expect(sample2(-12.4, 5.6, 1)).toBe(-0.13950121125678952);
      expect(sample2(1000.1, -2000.3, 42)).toBe(0.7207252947158914);

      let sum = 0;
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) sum += sample2(x * 0.37 + 0.11, y * 0.29 + 0.07, 7);
      }
      expect(sum).toBe(-10.313996804612227);
    });
  });
});
