import type { FractalOptions } from '../../../fractal/index.js';

/**
 * Options for 2D simplex noise: the shared {@link FractalOptions} plus the map's
 * world offset. A map is a pure function of its size and these options, so the
 * same options reproduce it exactly on any JS engine.
 */
export interface Simplex2dOptions extends FractalOptions {
  /**
   * Size of one lattice cell of the first octave, in map cells. Larger values
   * zoom in. Finite and greater than 0.
   *
   * The lattice is skewed into triangles whose edges are about 0.82 × `scale`
   * long, so features come out slightly smaller than Perlin's at the same scale.
   */
  scale: number;
  /**
   * World x of the map's first column, in map cells. A safe integer (|v| < 2^53),
   * so `x + offsetX` is exact and a chunk at offset 64 reproduces column 64 of a
   * chunk at offset 0 bit for bit. Larger integers would round when added to.
   */
  offsetX: number;
  /** World y of the map's first row. Same contract as {@link offsetX}. */
  offsetY: number;
}

/**
 * Options for 3D simplex noise: the 2D options plus a z offset. In 3D the
 * tetrahedra's edges are 0.87–1 × `scale` long.
 */
export interface Simplex3dOptions extends Simplex2dOptions {
  /** World z of the map's first layer. Same contract as {@link Simplex2dOptions.offsetX}. */
  offsetZ: number;
}
