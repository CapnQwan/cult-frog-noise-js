/**
 * Options shared by every fractal (multi-octave) generator: how octaves are
 * spaced, weighted and seeded. Each generator's own options add its offsets.
 *
 * Besides each field's own contract, `scale`, `lacunarity` and `octaves` are
 * rejected together when the finest octave's frequency is so high that sample
 * coordinates would overflow. That takes extreme values (lacunarity 2 stays far
 * inside the limit even at 32 octaves), and the check does not depend on the
 * offsets, so options that work for one chunk work for every chunk.
 */
export interface FractalOptions {
  /**
   * Selects the lattice gradients and each octave's offset. An integer; only its
   * low 32 bits take part, so seeds 2^32 apart give the same map.
   */
  seed: number;
  /**
   * Width of one lattice cell of the first octave, in map cells. Larger values
   * zoom in. Finite and greater than 0.
   */
  scale: number;
  /**
   * Frequency multiplier from one octave to the next; 2 halves the feature size
   * each octave. Finite and greater than 0.
   */
  lacunarity: number;
  /**
   * Amplitude multiplier from one octave to the next, in [0, 1]. Output is scaled
   * by the sum of all amplitudes, so raising this or adding octaves narrows the
   * spread of values around 0.5.
   */
  persistence: number;
  /** Number of layers summed. Integer in [1, 32]. Cost grows linearly with it. */
  octaves: number;
}
