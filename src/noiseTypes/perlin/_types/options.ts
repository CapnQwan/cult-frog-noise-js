import type { FractalOptions } from '../../../fractal/index.js';

/**
 * Options for 2D Perlin noise: the shared {@link FractalOptions} plus the map's
 * world offset. A map is a pure function of its size and these options, so the
 * same options reproduce it exactly on any JS engine.
 */
export interface Perlin2dOptions extends FractalOptions {
  /**
   * World x of the map's first column, in map cells. A safe integer (|v| < 2^53),
   * so `x + offsetX` is exact and a chunk at offset 64 reproduces column 64 of a
   * chunk at offset 0 bit for bit. Larger integers would round when added to.
   */
  offsetX: number;
  /** World y of the map's first row. Same contract as {@link offsetX}. */
  offsetY: number;
}

/** Options for 3D Perlin noise: the 2D options plus a z offset. */
export interface Perlin3dOptions extends Perlin2dOptions {
  /** World z of the map's first layer. Same contract as {@link Perlin2dOptions.offsetX}. */
  offsetZ: number;
}
