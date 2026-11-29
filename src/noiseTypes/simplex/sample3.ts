import { cubeEdge3 } from '../../gradient/index.js';

/** Skews (x, y, z) onto the tetrahedral lattice: cell (i, j, k) is `floor(x + (x + y + z) * F3)`. */
const F3 = 1 / 3;

/** Unskews lattice point (i, j, k) back to input space: `i - (i + j + k) * G3`. */
const G3 = 1 / 6;

/**
 * Brings the sum inside [-1, 1]. The worst case, with every corner's gradient
 * pointing at the sample, is about 1 / 76.8808 of the raw sum. 76.88 is that
 * reciprocal rounded down, so the result stays within ±1.
 */
const SAMPLE3_SCALE = 76.88;

/** One corner's kernel-weighted contribution: (0.5 − d²)⁴ · (g · d), or 0 outside radius √0.5. */
function contribution(
  ci: number,
  cj: number,
  ck: number,
  dx: number,
  dy: number,
  dz: number,
  seed: number
): number {
  const t = 0.5 - dx * dx - dy * dy - dz * dz;
  if (t <= 0) return 0;
  const t2 = t * t;
  return t2 * t2 * cubeEdge3(ci, cj, ck, dx, dy, dz, seed);
}

/**
 * One octave of 3D simplex noise at (`x`, `y`, `z`), in [-1, 1].
 *
 * Space is split into tetrahedra and each sample sums kernels from its
 * tetrahedron's four corners, against eight for 3D Perlin, so it costs roughly
 * half as much per octave.
 *
 * The kernel radius is √0.5. The commonly published 0.6 lets corners outside the
 * tetrahedron reach the sample, and since those are never summed the output
 * jumps at tetrahedron faces. At 0.5 no outside corner can reach, so the result
 * is continuous with a continuous gradient.
 *
 * Gradients are the same twelve cube edges as 3D Perlin, all of length √2. The
 * value is 0 at the lattice corners, not at integer points. Corner indices are
 * truncated to int32 by the hash, so the pattern repeats beyond ±2^31 cells.
 * Like `sample2`, this may only use exact operations.
 */
export function sample3(x: number, y: number, z: number, seed: number): number {
  const skew = (x + y + z) * F3;
  const i = Math.floor(x + skew);
  const j = Math.floor(y + skew);
  const k = Math.floor(z + skew);

  const unskew = (i + j + k) * G3;
  const x0 = x - (i - unskew);
  const y0 = y - (j - unskew);
  const z0 = z - (k - unskew);

  // The tetrahedron is picked by ranking x0, y0, z0: the walk from (i, j, k) to
  // (i + 1, j + 1, k + 1) steps along the largest offset first, then the next.
  let i1: number;
  let j1: number;
  let k1: number;
  let i2: number;
  let j2: number;
  let k2: number;
  if (x0 >= y0) {
    if (y0 >= z0) {
      i1 = 1;
      j1 = 0;
      k1 = 0;
      i2 = 1;
      j2 = 1;
      k2 = 0;
    } else if (x0 >= z0) {
      i1 = 1;
      j1 = 0;
      k1 = 0;
      i2 = 1;
      j2 = 0;
      k2 = 1;
    } else {
      i1 = 0;
      j1 = 0;
      k1 = 1;
      i2 = 1;
      j2 = 0;
      k2 = 1;
    }
  } else if (y0 < z0) {
    i1 = 0;
    j1 = 0;
    k1 = 1;
    i2 = 0;
    j2 = 1;
    k2 = 1;
  } else if (x0 < z0) {
    i1 = 0;
    j1 = 1;
    k1 = 0;
    i2 = 0;
    j2 = 1;
    k2 = 1;
  } else {
    i1 = 0;
    j1 = 1;
    k1 = 0;
    i2 = 1;
    j2 = 1;
    k2 = 0;
  }

  const n0 = contribution(i, j, k, x0, y0, z0, seed);
  const n1 = contribution(i + i1, j + j1, k + k1, x0 - i1 + G3, y0 - j1 + G3, z0 - k1 + G3, seed);
  const n2 = contribution(
    i + i2,
    j + j2,
    k + k2,
    x0 - i2 + 2 * G3,
    y0 - j2 + 2 * G3,
    z0 - k2 + 2 * G3,
    seed
  );
  const n3 = contribution(i + 1, j + 1, k + 1, x0 - 0.5, y0 - 0.5, z0 - 0.5, seed);

  return (n0 + n1 + n2 + n3) * SAMPLE3_SCALE;
}
