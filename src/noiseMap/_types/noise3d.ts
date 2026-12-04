import type { Brand } from '@cult-frog/types';

/**
 * A 3D noise map: one `Float32Array` holding a three-number header, then every
 * cell's value with x varying fastest, then y, then z, so each z layer is one
 * contiguous 2D slice.
 *
 * @example [width, height, depth, value, value, value, value, value, value, ...]
 *
 * It is a plain typed array, so it can be posted to a worker, transferred, or
 * uploaded without copying. The brand stops an arbitrary `Float32Array` being
 * passed where a map is expected; make maps with `Noise3D.create` or a
 * generator. Never write to the header: every helper reads the size from it, so
 * changing it makes `get`, `set` and `forEach` index the wrong cells. Use
 * `Noise3D.getValues` for a view of the cells alone.
 */
export type Noise3D = Brand<Float32Array, 'Noise3D'> & {
  /** Width in cells. Part of the header: read-only by contract. */
  0: number;
  /** Height in cells. Part of the header: read-only by contract. */
  1: number;
  /** Depth in cells. Part of the header: read-only by contract. */
  2: number;
};
