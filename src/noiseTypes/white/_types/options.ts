/**
 * Options for 2D white noise. A map is a pure function of its size and these
 * options, so the same options reproduce it exactly on any JS engine.
 */
export interface White2dOptions {
  /**
   * Selects the value at every world cell. An integer; only its low 32 bits
   * take part, so seeds 2^32 apart give the same map.
   */
  seed: number;
  /**
   * World x of the map's first column, in map cells. A safe integer (|v| < 2^53),
   * so `x + offsetX` is exact and a chunk at offset 64 reproduces column 64 of a
   * chunk at offset 0 bit for bit. Larger integers would round when added to.
   *
   * The cell hash only sees the low 32 bits of each world coordinate, so the
   * pattern repeats every 2^32 cells along each axis.
   */
  offsetX: number;
  /** World y of the map's first row. Same contract as {@link offsetX}. */
  offsetY: number;
}

/** Options for 3D white noise: the 2D options plus a z offset. */
export interface White3dOptions extends White2dOptions {
  /** World z of the map's first layer. Same contract as {@link White2dOptions.offsetX}. */
  offsetZ: number;
}
