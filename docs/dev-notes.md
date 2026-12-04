## Dev Notes

Here you will find notes from my development process, whether that be notes for future improvements
or just details about attempted or tried concepts.

### Sampling Points

The package probably needs a way to sample specific points. Say we don't want to create a whole map, but we want
to sample a selection of locations across a map, `(50, 50)` and `(100, 50)`. So adding some sort of predefined
structure that contains the pre-validated config, a PRNG seed, and all of the precalculated octave items would
circumvent this issue. This way you create one config structure and pass it into something like

```
const config = new Perlin2.Config({
  persistence: 0.5,
  ...
})
const point = Perlin2.sample(50, 50, config);
const point2 = Perlin2.sample(100, 50, config);
```

Something roughly like that. So in hot paths the config is already validated, and the values stay across calls.
