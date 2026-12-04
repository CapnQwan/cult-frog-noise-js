# @cult-frog/noise

Seeded procedural noise for games: white, Perlin, simplex and cellular, in 2D and 3D, built for chunked worlds.

Every generator returns its map as a single `Float32Array`, so it can be posted to a worker, uploaded to the GPU or read in a tight loop without conversion. Values depend only on the world position and the options, never on the map's size, so neighbouring chunks of a world line up exactly, and the same seed gives the same map on every JavaScript engine.

```ts
import { Noise2D, Simplex2 } from '@cult-frog/noise';

const map = Simplex2.create(256, 256, { seed: 42, scale: 64 });

const height = Noise2D.get(map, 10, 20); // a value in [0, 1]
const pixels = Noise2D.toPixelBuffer(map); // greyscale RGBA, ready for ImageData
```

## Features

- **Four kinds of noise:** white, Perlin, simplex and cellular (Worley), each in 2D and 3D.
- **Seamless chunks:** maps created with the world position of their corner as the offset agree bit for bit wherever they overlap, at any chunk size.
- **Deterministic everywhere:** the same seed and options give the same values on every engine. Gradients are picked by integer hash, not by `sin` and `cos`, which engines are allowed to round differently.
- **One flat buffer per map:** a map is a branded `Float32Array` with its size in a small header, so there is nothing to convert or copy before uploading or transferring it.
- **Fractal noise built in:** Perlin and simplex sum any number of octaves, with `scale`, `lacunarity` and `persistence` options.
- **Validated options:** an option outside its documented range throws a `RangeError` instead of quietly producing `NaN`.
- **Tree-shakeable:** ES modules with no side effects.

## Installation

```sh
pnpm add @cult-frog/noise
```

```sh
npm install @cult-frog/noise
```

### Requirements

- Node.js 20.19 or later, or any modern bundler.
- The package is published as ES modules only, with bundled type declarations.

## Quick start

### Generating a map

Each generator is a namespace with a single `create` function. Pass the size, then any options you want to change; the rest use their defaults.

```ts
import { Cellular2, Perlin3, White2 } from '@cult-frog/noise';

const grain = White2.create(128, 128, { seed: 7 });
const cells = Cellular2.create(128, 128, { cellWidth: 16, cellHeight: 16 });
const caves = Perlin3.create(64, 64, 64, { scale: 24, octaves: 3 });
```

### Reading values

`Noise2D.get` and `Noise3D.get` check their coordinates on every call, which suits occasional lookups. For a pass over the whole map, take the values once with `getValues`, a view of the cells without the header:

```ts
import { Noise2D, Perlin2 } from '@cult-frog/noise';

const map = Perlin2.create(256, 256, { seed: 1 });

let water = 0;
for (const value of Noise2D.getValues(map)) {
  if (value < 0.45) water++;
}
```

The values are in row-major order, so cell (x, y) is at index `y * width + x`. The view shares the map's memory, so writing to it changes the map.

### Chunked worlds

Use the world position of a chunk's first cell as its offset. Every chunk then samples the same continuous world, and chunks of different sizes still match where they overlap.

```ts
import { Simplex2 } from '@cult-frog/noise';

const CHUNK_SIZE = 64;
const options = { seed: 1234, scale: 80, octaves: 6 };

function createChunk(chunkX: number, chunkY: number) {
  return Simplex2.create(CHUNK_SIZE, CHUNK_SIZE, {
    ...options,
    offsetX: chunkX * CHUNK_SIZE,
    offsetY: chunkY * CHUNK_SIZE,
  });
}
```

Offsets are whole map cells and must be safe integers, so `x + offset` is always exact.

### Drawing a map

`toPixelBuffer` returns a new greyscale RGBA buffer. `ImageData` wants a `Uint8ClampedArray`, which can share the same bytes:

```ts
import { Noise2D, Perlin2 } from '@cult-frog/noise';

const map = Perlin2.create(256, 256);
const pixels = Noise2D.toPixelBuffer(map);
const image = new ImageData(new Uint8ClampedArray(pixels.buffer), 256, 256);
context.putImageData(image, 0, 0);
```

For a 3D map, `Noise3D.toPixelBuffer(map, z)` draws one layer and `Noise3D.toPixelBuffers(map)` draws them all.

## Conventions

**Values are in [0, 1].** Every generator maps its output into [0, 1] with a fixed mapping set by the options, never stretched to each map's own minimum and maximum. That is what keeps chunks consistent, at the cost of contrast: summed octaves rarely reach the extremes. If you need contrast more than tiling, stretch the result yourself. Typical spans with the default options:

| Generator | Typical span | Average |
| --- | --- | --- |
| `White2`, `White3` | the full [0, 1) | 0.5 |
| `Perlin2` | about 0.2–0.75 | 0.5 |
| `Perlin3` | about 0.25–0.75 | 0.5 |
| `Simplex2` | about 0.05–0.95 | 0.5 |
| `Simplex3` | about 0.1–0.9 | 0.5 |
| `Cellular2` | about 0–0.8 | 0.3 |
| `Cellular3` | about 0–0.65 | 0.3 |

Measured on 256² maps in 2D and 48³ to 64³ in 3D. A single octave spreads much wider than the default five.

A threshold such as a sea level tuned for one generator covers a different share of the map with another.

**Maps are row-major.** In 2D, x varies fastest. In 3D, x varies fastest, then y, then z, so each z layer is one contiguous slice.

**The caller owns every map.** Generators allocate a new map per call and keep no reference to it. Never write to the header (the first two values in 2D, three in 3D): every helper reads the size from it.

**Seeds are integers, and only their low 32 bits count,** so seeds 2^32 apart give the same map.

**Patterns repeat every 2^32 cells** along each axis, because cell coordinates are hashed as 32-bit integers. At one cell per metre, that is about 4.3 million kilometres.

## API

All options are optional; anything left out uses the default shown.

### Generators

| Namespace | Noise | `create` |
| --- | --- | --- |
| `White2`, `White3` | Independent uniform value per cell | `create(width, height, options?)`, `create(width, height, depth, options?)` |
| `Perlin2`, `Perlin3` | Fractal Perlin noise | same |
| `Simplex2`, `Simplex3` | Fractal simplex noise | same |
| `Cellular2`, `Cellular3` | Cellular (Worley) noise: distance to the nearest feature point | same |

Sizes must be positive integers. Every `create` throws a `RangeError` for an invalid size or option.

### Shared options

Every generator takes:

| Option | Default | Contract |
| --- | --- | --- |
| `seed` | `0` | An integer. |
| `offsetX`, `offsetY` | `0` | World position of the map's first column and row, in cells. Safe integers. |
| `offsetZ` (3D only) | `0` | World position of the first layer. A safe integer. |

### Fractal options: `Perlin2`, `Perlin3`, `Simplex2`, `Simplex3`

These are the `FractalOptions` type, which `Perlin2dOptions` and `Simplex2dOptions` extend.

| Option | Default | Contract |
| --- | --- | --- |
| `scale` | `20` | Width of one lattice cell of the first octave, in map cells. Larger values zoom in. Finite and above 0. |
| `octaves` | `5` | Number of layers summed. An integer from 1 to 32. Cost grows linearly with it. |
| `persistence` | `0.5` | Amplitude multiplier from one octave to the next, from 0 to 1. |
| `lacunarity` | `2` | Frequency multiplier from one octave to the next. Finite and above 0. |

Extreme combinations of `scale`, `lacunarity` and `octaves` whose finest octave would overflow are rejected together. Lacunarity 2 stays far inside the limit even at 32 octaves.

Simplex features come out slightly smaller than Perlin's at the same `scale`, because its triangles' edges are about 0.82 × `scale` long. 3D simplex costs about half as much per octave as 3D Perlin.

### Cellular options: `Cellular2`, `Cellular3`

| Option | Default | Contract |
| --- | --- | --- |
| `cellWidth`, `cellHeight` | `10` | Size of one grid cell, which holds one feature point, in map cells. Positive safe integers. |
| `cellDepth` (3D only) | `10` | Depth of one grid cell. A positive safe integer. |

Each value is the distance to the nearest feature point (F1), divided by the diagonal of one grid cell.

**Known limitation:** only the neighbouring grid cells are searched for the nearest point. For square or cube-shaped cells this is effectively exact, but cells much longer on one side than another show visible seams: roughly 0.15% of values are wrong at 10 × 20, 3% at 5 × 20 and 8% at 3 × 17.

### Noise maps: `Noise2D`, `Noise3D`

`Noise2D` and `Noise3D` are both the map types and namespaces of helpers for them.

| Function | Description |
| --- | --- |
| `create(width, height)`, `create(width, height, depth)` | A zero-filled map. Sizes up to 2^24. |
| `width`, `height`, `depth` (3D) | The map's size, read from its header. |
| `get(map, x, y)`, `get(map, x, y, z)` | One cell's value. Throws a `RangeError` outside the map. |
| `set(map, x, y, value)`, `set(map, x, y, z, value)` | Writes one cell. Throws a `RangeError` outside the map. |
| `forEach(map, callback)` | Calls `callback(value, x, y)` (or `x, y, z`) for every cell, in storage order. |
| `getValues(map)` | A view of the cells without the header, with no bounds checks, for whole-map passes. |
| `toPixelBuffer(map)`, `toPixelBuffer(map, z)` | A new greyscale RGBA buffer. Values outside [0, 1] wrap rather than clamp. |
| `toPixelBuffers(map)` (3D) | One RGBA buffer per layer. |

### Types

`Noise2D`, `Noise3D`, `FractalOptions`, `White2dOptions`, `White3dOptions`, `Perlin2dOptions`, `Perlin3dOptions`, `Simplex2dOptions`, `Simplex3dOptions`, `Cellular2dOptions` and `Cellular3dOptions`.

## License

[MIT](./LICENSE)
