import { Hashes } from '../../hashes/index.js';
import { Noise2D } from '../../noiseMap/index.js';
import { DEFAULT_CELLULAR_2D_OPTIONS } from './defaultOptions.js';
import { floorDiv, floorMod } from './floorDiv.js';
import { validateOptions2 } from './options.js';

import type { Cellular2dOptions } from './_types/index.js';

/** Numbers stored per cell in the point grid: the point's x and y within its cell. */
const CELL_STRIDE = 2;
/**
 * Extra cells stored on each side of the cells the map covers. The 3×3 search
 * needs one; the second leaves room for a 5×5 search without resizing.
 */
const CELL_PADDING = 2;
const CELL_PADDING_TOTAL = CELL_PADDING * 2;

/** Scales a 32-bit hash into [0, 1). Exact, since it is a power of two. */
const INV_2_POW_32 = 2 ** -32;

/**
 * Creates a `width` × `height` map of cellular (Worley) noise in [0, 1]. Each
 * value is the distance from its cell to the nearest feature point (F1),
 * divided by the diagonal of one grid cell. The caller owns the returned map.
 *
 * The world is divided into `cellWidth` × `cellHeight` grid cells anchored at
 * world (0, 0), and each grid cell holds one point whose position depends only
 * on the cell's coordinates and the seed. Each value therefore depends only on
 * its world cell (`x + offsetX`, `y + offsetY`) and the other options, never on
 * the map's size, so chunks of any size created with the same options and their
 * world origin as the offset agree bit for bit wherever they overlap.
 *
 * The mapping to [0, 1] is fixed by the cell size rather than stretched per
 * map. The diagonal is the true upper bound but is almost never reached: 256²
 * maps span roughly 0–0.8 and average about 0.3, so the result reads darker
 * than gradient noise centred on 0.5.
 *
 * Distances are measured from the sample's position inside its own grid cell,
 * not from absolute world coordinates, so precision does not fall off far from
 * the origin. The point hash takes 32-bit cell coordinates, so the pattern
 * repeats every 2^32 grid cells along each axis.
 *
 * Known limitation: only the 3×3 block of grid cells around each sample is
 * searched, so the true nearest point is missed when it lies two cells over.
 * For square cells that is rare (about one value in a 256² map), but it grows
 * with the cell's aspect ratio and shows as visible seams: roughly 0.15% of
 * values at 10 × 20, 3% at 5 × 20 and 8% at 3 × 17. Searching
 * `ceil(diagonal / cellSize)` cells along each axis would make it exact.
 *
 * Throws if the size is not a positive integer or an option breaks its contract
 * in {@link Cellular2dOptions}.
 */
export function create(
  width: number,
  height: number,
  options: Partial<Cellular2dOptions> = {}
): Noise2D {
  const noise = Noise2D.create(width, height);

  const config = { ...DEFAULT_CELLULAR_2D_OPTIONS, ...options };
  validateOptions2(config);

  const values = Noise2D.getValues(noise);
  const { cellWidth, cellHeight, offsetX, offsetY, seed } = config;

  // Grid cell holding the map's first column / row, and how far into it that
  // column / row sits. Both are exact for any safe-integer offset.
  const firstCellX = floorDiv(offsetX, cellWidth);
  const firstCellY = floorDiv(offsetY, cellHeight);
  const firstLocalX = floorMod(offsetX, cellWidth);
  const firstLocalY = floorMod(offsetY, cellHeight);

  const gridSizeX = Math.ceil(width / cellWidth) + CELL_PADDING_TOTAL;
  const gridSizeY = Math.ceil(height / cellHeight) + CELL_PADDING_TOTAL;

  /**
   * Each grid cell's point, relative to the cell's own corner, interleaved
   * (x, y) and stored row by row. Slot (0, 0) is world grid cell
   * (`firstCellX - CELL_PADDING`, `firstCellY - CELL_PADDING`).
   */
  const cellPoints = new Float64Array(gridSizeX * gridSizeY * CELL_STRIDE);

  let index = 0;
  for (let slotY = 0; slotY < gridSizeY; slotY++) {
    const cellY = firstCellY - CELL_PADDING + slotY;
    for (let slotX = 0; slotX < gridSizeX; slotX++) {
      const cellX = firstCellX - CELL_PADDING + slotX;
      const hash = Hashes.hash2(cellX, cellY, seed);
      const xHash = Hashes.lowbias32(hash);
      const yHash = Hashes.lowbias32(xHash);
      cellPoints[index++] = xHash * INV_2_POW_32 * cellWidth;
      cellPoints[index++] = yHash * INV_2_POW_32 * cellHeight;
    }
  }

  /**
   * Distance from (`localX`, `localY`) inside grid slot (`slotX`, `slotY`) to
   * the nearest point in the 3×3 block of slots around it.
   */
  function getNearestDistance(slotX: number, slotY: number, localX: number, localY: number) {
    let minDistanceSq = Number.POSITIVE_INFINITY;

    for (let dy = -1; dy <= 1; dy++) {
      const rowStart = (slotY + dy) * gridSizeX + slotX;
      const cellOriginY = dy * cellHeight - localY;
      for (let dx = -1; dx <= 1; dx++) {
        const pointIndex = (rowStart + dx) * CELL_STRIDE;
        const distanceX = dx * cellWidth + (cellPoints[pointIndex] as number) - localX;
        const distanceY = cellOriginY + (cellPoints[pointIndex + 1] as number);
        const distanceSq = distanceX * distanceX + distanceY * distanceY;
        if (distanceSq < minDistanceSq) minDistanceSq = distanceSq;
      }
    }

    return Math.sqrt(minDistanceSq);
  }

  const invMaxDistance = 1 / Math.sqrt(cellWidth * cellWidth + cellHeight * cellHeight);

  // Walk the map tracking which slot each sample is in and where inside it,
  // stepping into the next slot when the local position reaches the cell size.
  index = 0;
  let slotY = CELL_PADDING;
  let localY = firstLocalY;
  for (let y = 0; y < height; y++) {
    let slotX = CELL_PADDING;
    let localX = firstLocalX;
    for (let x = 0; x < width; x++) {
      values[index++] = getNearestDistance(slotX, slotY, localX, localY) * invMaxDistance;
      if (++localX === cellWidth) {
        localX = 0;
        slotX++;
      }
    }
    if (++localY === cellHeight) {
      localY = 0;
      slotY++;
    }
  }

  return noise;
}
