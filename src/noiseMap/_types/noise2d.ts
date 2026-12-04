import type { Brand } from '@cult-frog/types';

/**
 * A 2D noise map: one `Float32Array` holding a two-number header, then every
 * cell's value in row-major order (x fastest).
 *
 * @example [width, height, value, value, value, value, ...]
 *
 * It is a plain typed array, so it can be posted to a worker, transferred, or
 * uploaded without copying. The brand stops an arbitrary `Float32Array` being
 * passed where a map is expected; make maps with `Noise2D.create` or a
 * generator. Never write to the header: every helper reads the size from it, so
 * changing it makes `get`, `set` and `forEach` index the wrong cells. Use
 * `Noise2D.getValues` for a view of the cells alone.
 */
export type Noise2D = Brand<Float32Array, 'Noise2D'> & {
  /** Width in cells. Part of the header: read-only by contract. */
  0: number;
  /** Height in cells. Part of the header: read-only by contract. */
  1: number;
};
