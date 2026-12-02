/**
 * `floor(value / divisor)` for a safe-integer `value` and a positive
 * safe-integer `divisor`, exact across the whole safe range.
 *
 * `Math.floor(value / divisor)` is not: the division rounds, so near ±2^53 the
 * floor can land one off, and multiplying the quotient back by `divisor` to
 * check it can leave the safe range and round again. `%` is exact, and
 * `value - remainder` keeps the sign of `value` with a smaller magnitude, so it
 * stays exact and divides evenly.
 */
export function floorDiv(value: number, divisor: number): number {
  const remainder = value % divisor;
  const quotient = (value - remainder) / divisor;
  return remainder < 0 ? quotient - 1 : quotient;
}

/**
 * `value - floorDiv(value, divisor) * divisor`, in [0, `divisor`), computed
 * without that product so it stays exact across the whole safe range. Same
 * argument contract as {@link floorDiv}.
 */
export function floorMod(value: number, divisor: number): number {
  const remainder = value % divisor;
  if (remainder < 0) return remainder + divisor;
  // `%` returns -0 for negative multiples of `divisor`; normalise it to 0.
  return remainder === 0 ? 0 : remainder;
}
