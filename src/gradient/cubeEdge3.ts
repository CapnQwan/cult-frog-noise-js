import { Hashes } from '../hashes/index.js';

/**
 * Dot product of the gradient hashed for lattice corner (`cx`, `cy`, `cz`) with
 * the offset (`dx`, `dy`, `dz`) from that corner to the sample point.
 *
 * The twelve gradients are the cube's edge directions, (±1, ±1, 0), (±1, 0, ±1)
 * and (0, ±1, ±1), picked by integer hash rather than angle, so each dot product
 * is an exact sum and the same seed gives the same noise in every engine.
 * `Hashes.hash3` is unsigned, which keeps `% 12` in range.
 */
export function cubeEdge3(
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
  seed: number
) {
  switch (Hashes.hash3(cx, cy, cz, seed) % 12) {
    case 0:
      return dx + dy;
    case 1:
      return -dx + dy;
    case 2:
      return dx - dy;
    case 3:
      return -dx - dy;
    case 4:
      return dx + dz;
    case 5:
      return -dx + dz;
    case 6:
      return dx - dz;
    case 7:
      return -dx - dz;
    case 8:
      return dy + dz;
    case 9:
      return -dy + dz;
    case 10:
      return dy - dz;
    default:
      return -dy - dz;
  }
}
