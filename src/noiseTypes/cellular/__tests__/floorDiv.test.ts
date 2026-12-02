import { describe, expect, it } from 'vitest';

import { floorDiv, floorMod } from '../floorDiv.js';

/** Exact floor division and modulo using BigInt, as an independent reference. */
function reference(value: number, divisor: number): [number, number] {
  const v: bigint = BigInt(value);
  const d: bigint = BigInt(divisor);
  let quotient: bigint = v / d;
  if (v % d < 0n) quotient -= 1n;
  const remainder: bigint = v - quotient * d;
  return [Number(quotient), Number(remainder)];
}

describe('cellular/floorDiv', () => {
  it.each<[number, number, number, number]>([
    [0, 10, 0, 0],
    [9, 10, 0, 9],
    [10, 10, 1, 0],
    [-1, 10, -1, 9],
    [-10, 10, -1, 0],
    [-11, 10, -2, 9],
    [37, 1, 37, 0],
    [-37, 1, -37, 0],
  ])('should split %i by %i into %i remainder %i', (value, divisor, quotient, remainder) => {
    expect(floorDiv(value, divisor)).toBe(quotient);
    expect(floorMod(value, divisor)).toBe(remainder);
  });

  it('should be exact at the ends of the safe range', () => {
    // Includes cases such as -(2^53 - 1) / 5, where multiplying the floored
    // quotient back by the divisor leaves the safe range.
    const values: number[] = [];
    for (let k = 0; k < 64; k++)
      values.push(Number.MAX_SAFE_INTEGER - k, Number.MIN_SAFE_INTEGER + k);
    for (const divisor of [1, 2, 3, 5, 7, 10, 11, 13, 31, 37, 1000, 2 ** 40 + 1]) {
      for (const value of values) {
        const [quotient, remainder] = reference(value, divisor);
        expect(floorDiv(value, divisor)).toBe(quotient);
        expect(floorMod(value, divisor)).toBe(remainder);
      }
    }
  });
});
