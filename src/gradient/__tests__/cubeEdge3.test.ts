import { describe, expect, it } from 'vitest';

import { cubeEdge3 } from '../cubeEdge3.js';

/** Offsets chosen so all twelve gradient dot products are distinct values. */
const DX = 1;
const DY = 10;
const DZ = 100;
const GRADIENT_DOTS = [
  DX + DY,
  -DX + DY,
  DX - DY,
  -DX - DY,
  DX + DZ,
  -DX + DZ,
  DX - DZ,
  -DX - DZ,
  DY + DZ,
  -DY + DZ,
  DY - DZ,
  -DY - DZ,
];

describe('gradient/cubeEdge3', () => {
  it('should return the dot product with one of the twelve gradients', () => {
    for (let z = 0; z < 16; z++) {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          expect(GRADIENT_DOTS).toContain(cubeEdge3(x, y, z, DX, DY, DZ, 0));
        }
      }
    }
  });

  it('should pick each gradient about equally often', () => {
    const size = 32;
    const counts = new Array<number>(GRADIENT_DOTS.length).fill(0);
    for (let z = 0; z < size; z++) {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const bucket = GRADIENT_DOTS.indexOf(cubeEdge3(x, y, z, DX, DY, DZ, 0));
          counts[bucket] = (counts[bucket] ?? 0) + 1;
        }
      }
    }

    const expected = size ** 3 / GRADIENT_DOTS.length;
    for (const count of counts) {
      expect(count).toBeGreaterThan(expected * 0.9);
      expect(count).toBeLessThan(expected * 1.1);
    }
  });

  it('should depend on the seed', () => {
    let differing = 0;
    for (let x = 0; x < 64; x++) {
      if (cubeEdge3(x, 0, 0, DX, DY, DZ, 0) !== cubeEdge3(x, 0, 0, DX, DY, DZ, 1)) differing++;
    }
    expect(differing).toBeGreaterThan(32);
  });
});
