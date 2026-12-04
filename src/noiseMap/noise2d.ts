import type { Noise2D } from './_types/noise2d.js';

const HEADER_LENGTH = 2;

function validateBounds(noise: Noise2D, x: number, y: number): void {
  const [width, height] = noise;
  if (!(Number.isInteger(x) && Number.isInteger(y))) throw new RangeError('Invalid x or y');
  if (x < 0 || x >= width || y < 0 || y >= height) throw new RangeError('Invalid bounds');
}

function getIndex(noise: Noise2D, x: number, y: number): number {
  /** @todo - should validation have an opt out? */
  validateBounds(noise, x, y);
  const [width] = noise;
  return y * width + x + HEADER_LENGTH;
}

/**
 * Allocates a zero-filled `width` × `height` map. The caller owns it; every
 * generator returns a map made here and keeps no reference to it.
 *
 * Throws a `RangeError` unless both sizes are positive integers. The sizes are
 * stored in the map's Float32 header, which holds integers exactly only up to
 * 2^24, so larger sizes are not supported.
 */
export function create(width: number, height: number): Noise2D {
  if (!(Number.isInteger(width) && Number.isInteger(height)))
    throw new RangeError('Invalid width or height');
  if (width <= 0 || height <= 0) throw new RangeError('Invalid width or height');

  const noise = new Float32Array(width * height + HEADER_LENGTH) as Noise2D;
  noise[0] = width;
  noise[1] = height;
  return noise;
}

/** Number of columns, read from the map's header. */
export function width(noise: Noise2D): number {
  return noise[0];
}

/** Number of rows, read from the map's header. */
export function height(noise: Noise2D): number {
  return noise[1];
}

/**
 * The map's cells as a row-major view over the same buffer, without the header:
 * cell (x, y) is at `y * width + x`. Writes through it change the map, and it
 * stays valid as long as the map does. There are no bounds checks, unlike
 * `get`/`set`, so it suits whole-map passes whose loops already stay in range.
 * Each call allocates a small view object, so take it once per pass, not per cell.
 */
export function getValues(noise: Noise2D): Float32Array {
  return noise.subarray(HEADER_LENGTH);
}

/**
 * Writes `value` to cell (`x`, `y`), rounded to Float32 like every map value.
 * Throws a `RangeError` unless both coordinates are integers inside the map.
 * The check runs on every call; for whole-map passes use {@link getValues}.
 */
export function set(noise: Noise2D, x: number, y: number, value: number): void {
  noise[getIndex(noise, x, y)] = value;
}

/**
 * Reads cell (`x`, `y`). Throws a `RangeError` unless both coordinates are
 * integers inside the map. The check runs on every call; for whole-map passes
 * use {@link getValues}.
 */
export function get(noise: Noise2D, x: number, y: number): number {
  return noise[getIndex(noise, x, y)] as number;
}

/**
 * Calls `callback` once per cell in row-major order (x fastest), with the
 * cell's value and coordinates. Writing to the map from the callback is safe:
 * each value is read just before its call. Each read is bounds-checked like
 * {@link get}, so hot loops should use {@link getValues} instead.
 */
export function forEach(
  noise: Noise2D,
  callback: (value: number, x: number, y: number) => void
): void {
  const [width, height] = noise;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      callback(get(noise, x, y), x, y);
    }
  }
}

/**
 * A new greyscale RGBA image of the map: 4 bytes per cell in row-major order,
 * with each channel set to `value * 255` truncated and alpha 255.
 *
 * Expects values in [0, 1], which every generator produces. Values outside it
 * wrap around rather than clamp (1.5 becomes 126, not 255), because `Uint8Array`
 * stores numbers modulo 256. For `ImageData`, wrap the result's bytes in a
 * `Uint8ClampedArray`; no copy is needed.
 */
export function toPixelBuffer(noise: Noise2D): Uint8Array {
  const [width, height] = noise;
  const pixelBuffer = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      const value = get(noise, x, y);
      pixelBuffer[index] = value * 255;
      pixelBuffer[index + 1] = value * 255;
      pixelBuffer[index + 2] = value * 255;
      pixelBuffer[index + 3] = 255;
    }
  }
  return pixelBuffer;
}
