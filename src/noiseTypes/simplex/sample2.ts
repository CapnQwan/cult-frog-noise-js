import { Hashes } from '../../hashes/index.js';

/** Skews (x, y) onto the triangle lattice: cell (i, j) is `floor(x + (x + y) * F2)`. */
const F2 = 0.5 * (Math.sqrt(3) - 1);

/** Unskews lattice point (i, j) back to input space: `i - (i + j) * G2`. */
const G2 = (3 - Math.sqrt(3)) / 6;

/** cos 30° and sin 60°, for the gradient directions at 30° steps. */
const S = Math.sqrt(3) / 2;

/**
 * Brings the sum inside [-1, 1]. The worst case, with every corner's gradient
 * pointing at the sample, is about 1 / 101.6557 of the raw sum. 101.65 is that
 * reciprocal rounded down, so the result stays within ±1.
 */
const SAMPLE2_SCALE = 101.65;

/**
 * Dot product of the gradient hashed for lattice corner (`ci`, `cj`) with the
 * offset (`dx`, `dy`) from that corner, in input space.
 *
 * The twelve gradients are unit vectors 30° apart. Simplex sums radial kernels,
 * so unequal gradient lengths (Perlin's diagonals are √2) would show up as
 * brighter blobs along those directions; equal lengths keep it isotropic. The
 * √3/2 components are fixed constants, so each dot product is still exact
 * arithmetic and matches across engines. `% 12` relies on the hash being
 * unsigned.
 */
export function corner2(ci: number, cj: number, dx: number, dy: number, seed: number): number {
  switch (Hashes.hash2(ci, cj, seed) % 12) {
    case 0:
      return dx;
    case 1:
      return S * dx + 0.5 * dy;
    case 2:
      return 0.5 * dx + S * dy;
    case 3:
      return dy;
    case 4:
      return -0.5 * dx + S * dy;
    case 5:
      return -S * dx + 0.5 * dy;
    case 6:
      return -dx;
    case 7:
      return -S * dx - 0.5 * dy;
    case 8:
      return -0.5 * dx - S * dy;
    case 9:
      return -dy;
    case 10:
      return 0.5 * dx - S * dy;
    default:
      return S * dx - 0.5 * dy;
  }
}

/** One corner's kernel-weighted contribution: (0.5 − d²)⁴ · (g · d), or 0 outside radius √0.5. */
function contribution(ci: number, cj: number, dx: number, dy: number, seed: number): number {
  const t = 0.5 - dx * dx - dy * dy;
  if (t <= 0) return 0;
  const t2 = t * t;
  return t2 * t2 * corner2(ci, cj, dx, dy, seed);
}

/**
 * One octave of 2D simplex noise at (`x`, `y`), in [-1, 1].
 *
 * Space is split into equilateral triangles and each sample sums kernels from
 * its triangle's three corners, against four corners for 2D Perlin. The kernel
 * radius √0.5 equals the triangle's height, so no corner outside the triangle
 * can reach the sample and the result is continuous with a continuous gradient.
 * Features sit on a triangle lattice with no axis alignment, so the output
 * avoids Perlin's grid-aligned look.
 *
 * Unlike Perlin, the value is not 0 at integer points; it is 0 at the lattice
 * corners, which lie at `(i − (i + j)·G2, j − (i + j)·G2)`. Most values sit well
 * inside ±1, which is only reached with every gradient lined up. Corner indices
 * are truncated to int32 by the hash, so the pattern repeats beyond ±2^31 cells.
 *
 * Seeded output must match across engines, so this may only use exact
 * operations: + − × ÷, floor, sqrt, integer and bitwise ops.
 */
export function sample2(x: number, y: number, seed: number): number {
  const skew = (x + y) * F2;
  const i = Math.floor(x + skew);
  const j = Math.floor(y + skew);

  const unskew = (i + j) * G2;
  const x0 = x - (i - unskew);
  const y0 = y - (j - unskew);

  // Below the diagonal the middle corner is (i + 1, j), above it (i, j + 1).
  const i1 = x0 > y0 ? 1 : 0;
  const j1 = 1 - i1;

  const n0 = contribution(i, j, x0, y0, seed);
  const n1 = contribution(i + i1, j + j1, x0 - i1 + G2, y0 - j1 + G2, seed);
  const n2 = contribution(i + 1, j + 1, x0 - 1 + 2 * G2, y0 - 1 + 2 * G2, seed);

  return (n0 + n1 + n2) * SAMPLE2_SCALE;
}
