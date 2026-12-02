/**
 * Options for 2D cellular noise. A map is a pure function of its size and these
 * options, so the same options reproduce it exactly on any JS engine.
 */
export interface Cellular2dOptions {
  /**
   * Selects which point each grid cell gets. An integer; only its low 32 bits
   * take part, so seeds 2^32 apart give the same map.
   */
  seed: number;
  /**
   * Width of one grid cell in map cells. Each grid cell holds one point, so this
   * sets the spacing of the pattern. A positive safe integer: whole cells keep
   * the grid's edges on map cells, which lets each sample's position inside its
   * grid cell be tracked exactly, and the lower bound of 1 keeps the number of
   * grid cells a map stores no larger than the map itself.
   */
  cellWidth: number;
  /** Height of one grid cell. Same contract as {@link cellWidth}. */
  cellHeight: number;
  /**
   * World x of the map's first column, in map cells. A safe integer (|v| < 2^53),
   * so `x + offsetX` is exact and a chunk at offset 64 reproduces column 64 of a
   * chunk at offset 0 bit for bit. Larger integers would round when added to.
   */
  offsetX: number;
  /** World y of the map's first row. Same contract as {@link offsetX}. */
  offsetY: number;
}

/** Options for 3D cellular noise: the 2D options plus a depth and a z offset. */
export interface Cellular3dOptions extends Cellular2dOptions {
  /** Depth of one grid cell. Same contract as {@link Cellular2dOptions.cellWidth}. */
  cellDepth: number;
  /** World z of the map's first layer. Same contract as {@link Cellular2dOptions.offsetX}. */
  offsetZ: number;
}
