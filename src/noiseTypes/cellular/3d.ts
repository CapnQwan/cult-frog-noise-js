import { Hashes } from '../../hashes/index.js';
import { Noise3D } from '../../noiseMap/index.js';
import { DEFAULT_CELLULAR_3D_OPTIONS } from './defaultOptions.js';
import { floorDiv, floorMod } from './floorDiv.js';
import { validateOptions3 } from './options.js';

import type { Cellular3dOptions } from './_types/index.js';

/** Numbers stored per cell in the point grid: the point's x, y and z within its cell. */
const CELL_STRIDE = 3;
/**
 * Extra cells stored on each side of the cells the map covers. The 3×3×3
 * search needs one; the second leaves room for a 5×5×5 search without resizing.
 */
const CELL_PADDING = 2;
const CELL_PADDING_TOTAL = CELL_PADDING * 2;

/** Scales a 32-bit hash into [0, 1). Exact, since it is a power of two. */
const INV_2_POW_32 = 2 ** -32;

/**
 * Creates a `width` × `height` × `depth` map of cellular (Worley) noise in
 * [0, 1]. Each value is the distance from its cell to the nearest feature point
 * (F1), divided by the diagonal of one grid cell. The caller owns the returned
 * map.
 *
 * Works like the 2D version with a third axis: grid cells of `cellWidth` ×
 * `cellHeight` × `cellDepth` anchored at world (0, 0, 0), one hashed point per
 * grid cell, and values that depend only on the world cell (`x + offsetX`,
 * `y + offsetY`, `z + offsetZ`), so chunks of any size agree bit for bit where
 * they overlap. Distances are measured from inside the sample's own grid cell,
 * so precision holds far from the origin, and the pattern repeats every 2^32
 * grid cells along each axis.
 *
 * The mapping to [0, 1] is fixed by the cell size, as in 2D. The 3D diagonal is
 * further from the typical nearest distance than the 2D one, so the top of the
 * range is used even less: 64³ maps span roughly 0–0.65 (2D reaches about 0.8)
 * and average about 0.3.
 *
 * Known limitation, as in 2D: only the 3×3×3 block of grid cells around each
 * sample is searched (27 points per value), so the true nearest point is missed
 * when it lies two cells over. Cube-shaped cells are effectively unaffected, but
 * misses grow with the cell's aspect ratio and show as visible seams: roughly
 * 0.05% of values at 10 × 10 × 20 and 2% at 5 × 10 × 20.
 *
 * Throws if the size is not a positive integer or an option breaks its contract
 * in {@link Cellular3dOptions}.
 */
export function create(
  width: number,
  height: number,
  depth: number,
  options: Partial<Cellular3dOptions> = {}
): Noise3D {
  const noise = Noise3D.create(width, height, depth);

  const config = { ...DEFAULT_CELLULAR_3D_OPTIONS, ...options };
  validateOptions3(config);

  const values = Noise3D.getValues(noise);
  const { cellWidth, cellHeight, cellDepth, offsetX, offsetY, offsetZ, seed } = config;

  // Grid cell holding the map's first column / row / layer, and how far into it
  // that column / row / layer sits. Exact for any safe-integer offset.
  const firstCellX = floorDiv(offsetX, cellWidth);
  const firstCellY = floorDiv(offsetY, cellHeight);
  const firstCellZ = floorDiv(offsetZ, cellDepth);
  const firstLocalX = floorMod(offsetX, cellWidth);
  const firstLocalY = floorMod(offsetY, cellHeight);
  const firstLocalZ = floorMod(offsetZ, cellDepth);

  const gridSizeX = Math.ceil(width / cellWidth) + CELL_PADDING_TOTAL;
  const gridSizeY = Math.ceil(height / cellHeight) + CELL_PADDING_TOTAL;
  const gridSizeZ = Math.ceil(depth / cellDepth) + CELL_PADDING_TOTAL;
  const gridLayerSize = gridSizeX * gridSizeY;

  /**
   * Each grid cell's point, relative to the cell's own corner, interleaved
   * (x, y, z) and stored row by row, then layer by layer. Slot (0, 0, 0) is
   * world grid cell (`firstCellX - CELL_PADDING`, `firstCellY - CELL_PADDING`,
   * `firstCellZ - CELL_PADDING`).
   */
  const cellPoints = new Float64Array(gridLayerSize * gridSizeZ * CELL_STRIDE);

  let index = 0;
  for (let slotZ = 0; slotZ < gridSizeZ; slotZ++) {
    const cellZ = firstCellZ - CELL_PADDING + slotZ;
    for (let slotY = 0; slotY < gridSizeY; slotY++) {
      const cellY = firstCellY - CELL_PADDING + slotY;
      for (let slotX = 0; slotX < gridSizeX; slotX++) {
        const cellX = firstCellX - CELL_PADDING + slotX;
        const hash = Hashes.hash3(cellX, cellY, cellZ, seed);
        const xHash = Hashes.lowbias32(hash);
        const yHash = Hashes.lowbias32(xHash);
        const zHash = Hashes.lowbias32(yHash);
        cellPoints[index++] = xHash * INV_2_POW_32 * cellWidth;
        cellPoints[index++] = yHash * INV_2_POW_32 * cellHeight;
        cellPoints[index++] = zHash * INV_2_POW_32 * cellDepth;
      }
    }
  }

  /**
   * Distance from (`localX`, `localY`, `localZ`) inside grid slot (`slotX`,
   * `slotY`, `slotZ`) to the nearest point in the 3×3×3 block of slots around it.
   */
  function getNearestDistance(
    slotX: number,
    slotY: number,
    slotZ: number,
    localX: number,
    localY: number,
    localZ: number
  ) {
    let minDistanceSq = Number.POSITIVE_INFINITY;

    for (let dz = -1; dz <= 1; dz++) {
      const layerStart = (slotZ + dz) * gridLayerSize;
      const cellOriginZ = dz * cellDepth - localZ;
      for (let dy = -1; dy <= 1; dy++) {
        const rowStart = layerStart + (slotY + dy) * gridSizeX + slotX;
        const cellOriginY = dy * cellHeight - localY;
        for (let dx = -1; dx <= 1; dx++) {
          const pointIndex = (rowStart + dx) * CELL_STRIDE;
          const distanceX = dx * cellWidth + (cellPoints[pointIndex] as number) - localX;
          const distanceY = cellOriginY + (cellPoints[pointIndex + 1] as number);
          const distanceZ = cellOriginZ + (cellPoints[pointIndex + 2] as number);
          const distanceSq = distanceX * distanceX + distanceY * distanceY + distanceZ * distanceZ;
          if (distanceSq < minDistanceSq) minDistanceSq = distanceSq;
        }
      }
    }

    return Math.sqrt(minDistanceSq);
  }

  const invMaxDistance =
    1 / Math.sqrt(cellWidth * cellWidth + cellHeight * cellHeight + cellDepth * cellDepth);

  // Walk the map tracking which slot each sample is in and where inside it,
  // stepping into the next slot when the local position reaches the cell size.
  index = 0;
  let slotZ = CELL_PADDING;
  let localZ = firstLocalZ;
  for (let z = 0; z < depth; z++) {
    let slotY = CELL_PADDING;
    let localY = firstLocalY;
    for (let y = 0; y < height; y++) {
      let slotX = CELL_PADDING;
      let localX = firstLocalX;
      for (let x = 0; x < width; x++) {
        values[index++] =
          getNearestDistance(slotX, slotY, slotZ, localX, localY, localZ) * invMaxDistance;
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
    if (++localZ === cellDepth) {
      localZ = 0;
      slotZ++;
    }
  }

  return noise;
}
