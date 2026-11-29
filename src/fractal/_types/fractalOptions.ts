export interface FractalOptions {
  /**
   * Integer. Selects the lattice gradients and each octave's offset. Gradient
   * selection only sees the low 32 bits, so seeds 2^32 apart share gradients but
   * not octave offsets.
   */
  seed: number;
  /**
   * Amplitude multiplier from one octave to the next, in [0, 1]. Output is scaled
   * by the sum of all amplitudes, so raising this or adding octaves narrows the
   * spread of values around 0.5.
   */
  persistence: number;
  /** Number of layers summed. Integer in [1, 32]. Cost grows linearly with it. */
  octaves: number;
}
