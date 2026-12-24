# Cinnabar

![Cinnabar](og.jpg)

Freestyle flying over an endless inked world of pillars, floating islands and mist. No enemies, no end.
Play it at [cinnabar.marcastr0.com](https://cinnabar.marcastr0.com), or run `./play.sh` for a local copy. Needs a browser with WebGL 2, and a mouse, keyboard or gamepad.

| | |
|---|---|
| Mouse, WASD or arrows, gamepad stick | steer |
| Space, click, A | beat wings |
| Shift, right click, X or right trigger | fold wings and dive |
| Q / E, bumpers | roll, hold for more |
| Pull up hard and hold | loop |
| P photo (Enter saves), M sound, I swap up/down, H hide words, R restart, Esc title | |

Arches, skimming rock, loops, rolls, long dives and mist runs build a chain; variety raises the multiplier, a hard knock loses it.

| File | What |
|---|---|
| `src/shapes.js` | the 13 rock formations as distance fields, sun direction, holes that count as arches |
| `src/mesher.worker.js` | formation -> meshes, baked shade, trees, collision grid |
| `src/world.js` | endless placement by hash, opening layout `OPEN`, level of detail, collision lookup |
| `src/glsl.js` | the ink and gouache: hatching, cracks, foliage, feathers, contour lines, mist, sky, paper |
| `src/palettes.js` | the five regions; add one line for a new region |
| `src/flight.js`, `bird.js`, `tricks.js`, `audio.js` | flight and camera, creature, scoring, synthesised sound |

Pushing to `main` publishes the site through Netlify (`netlify.toml`).

Tests (Python with `playwright`, and Chrome): `tools/check.py fly`, `tools/check.py speed`, `tools/play.py out/play`, stills with `tools/shots.py out/x [name]`, share clips with `tools/clip.py`.
MIT licence, see `LICENSE`. Only library: three.js (MIT, `vendor/LICENSE`).
