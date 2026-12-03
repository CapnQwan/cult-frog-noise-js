import { describe, expect, it } from 'vitest';

import * as api from '../index.js';
import {
  Cellular2,
  Cellular3,
  Perlin2,
  Perlin3,
  Simplex2,
  Simplex3,
  White2,
  White3,
} from '../index.js';

// The package's public runtime surface. Adding a name is a minor release and
// removing or renaming one is a breaking release, so a change here should be
// deliberate. Types are erased at runtime and are covered by the typecheck.
describe('public API', () => {
  it('should export exactly the documented namespaces', () => {
    expect(Object.keys(api).sort()).toEqual([
      'Cellular2',
      'Cellular3',
      'Noise2D',
      'Noise3D',
      'Perlin2',
      'Perlin3',
      'Simplex2',
      'Simplex3',
      'White2',
      'White3',
    ]);
  });

  it.each([
    ['Cellular2', Cellular2],
    ['Cellular3', Cellular3],
    ['Perlin2', Perlin2],
    ['Perlin3', Perlin3],
    ['Simplex2', Simplex2],
    ['Simplex3', Simplex3],
    ['White2', White2],
    ['White3', White3],
  ])('should expose only create on %s', (_name, generator) => {
    expect(Object.keys(generator)).toEqual(['create']);
  });
});
