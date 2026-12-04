# Changelog

All notable changes to this package are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this package follows [Semantic Versioning](https://semver.org).

## [Unreleased]

## [0.1.1] - 2026-12-04

### Fixed

- The date of the 0.1.0 entry in this changelog.

### Changed

- Releases are now published from CI with npm provenance.

## [0.1.0] - 2026-12-04

### Added

- Noise map types `Noise2D` and `Noise3D`, and the `Noise2D` and `Noise3D` namespaces with `create`, `width`, `height`, `get`, `set`, `forEach`, `getValues` and `toPixelBuffer`, plus `depth` and `toPixelBuffers` on `Noise3D`. A map is a branded `Float32Array` holding its size in a two- or three-value header, then every cell in row-major order with x fastest, so it can be transferred or uploaded without conversion. `get` and `set` throw a `RangeError` for coordinates that are not integers inside the map; `getValues` returns a view of the cells without the header and without bounds checks, sharing the map's memory. `toPixelBuffer` returns a new greyscale RGBA buffer, and values outside [0, 1] wrap rather than clamp. Sizes must be positive integers up to 2^24.
- White noise: `White2.create` and `White3.create`. Every cell gets an independent, uniformly distributed value in [0, 1), taken from the top 24 bits of the hash of its world cell and the seed.
- Fractal Perlin noise: `Perlin2.create` and `Perlin3.create`, summing `octaves` layers controlled by `scale`, `lacunarity` and `persistence`. Gradients are picked by integer hash and blended with a smootherstep fade, so the value and its first two derivatives are continuous.
- Fractal simplex noise: `Simplex2.create` and `Simplex3.create`, with the same options as Perlin. It fills more of [0, 1] than Perlin at the same options and shows no grid alignment. 3D simplex uses a kernel radius of √0.5 rather than the commonly published 0.6, so it has no discontinuities at tetrahedron faces.
- Cellular (Worley) noise: `Cellular2.create` and `Cellular3.create`. Each value is the distance to the nearest feature point (F1), one point per `cellWidth` × `cellHeight` (× `cellDepth`) grid cell, divided by the cell's diagonal. Only neighbouring grid cells are searched, which is effectively exact for square or cube-shaped cells but leaves visible seams when one side of the cell is much longer than another.
- Option types `White2dOptions`, `White3dOptions`, `Perlin2dOptions`, `Perlin3dOptions`, `Simplex2dOptions`, `Simplex3dOptions`, `Cellular2dOptions` and `Cellular3dOptions`, and `FractalOptions` for the options Perlin and simplex share. Every option is optional in `create` and falls back to a documented default.
- Every generator returns values in [0, 1] through a fixed mapping set by the options, never stretched per map, so chunks stay consistent. Values depend only on the world cell (`x + offsetX` and so on) and the options, never on the map's size, so chunks of any size created with their world position as the offset agree bit for bit where they overlap.
- Seeded output is identical on every JavaScript engine: generators use only operations that ECMAScript defines exactly, never engine-approximated functions such as `sin` or `exp`. Only the low 32 bits of a seed take part, and patterns repeat every 2^32 cells along each axis.
- Every `create` throws a `RangeError` when the size is not a positive integer or an option breaks its documented contract: a non-integer seed, an offset that is not a safe integer, `octaves` outside 1–32, `persistence` outside [0, 1], a non-positive or non-finite `scale` or `lacunarity`, a cell size that is not a positive safe integer, or a combination of `scale`, `lacunarity` and `octaves` whose finest octave would overflow.
