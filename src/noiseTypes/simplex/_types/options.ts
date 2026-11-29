import type { FractalOptions } from '../../../fractal/index.js';

/**
 * Options for 2D simplex noise. A map is a pure function of its size and these
 * options, so the same options reproduce it exactly on any JS engine.
 *
 * Besides each field's own contract, `scale`, `lacunarity` and `octaves` are
 * rejected together when the finest octave's frequency is so high that sample
 * coordinates would overflow. That takes extreme values (lacunarity 2 stays far
 * inside the limit even at 32 octaves), and the check does not depend on the
 * offsets, so options that work for one chunk work for every chunk.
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
   * Frequency multiplier from one octave to the next; 2 halves the feature size
   * each octave. Finite and greater than 0.
   */
  lacunarity: number;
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
