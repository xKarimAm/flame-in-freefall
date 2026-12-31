# Architecture

Firebreak is static files. There is no server, no account and no tracking code. The live site is `prototypes/falling-flame-v2/`. The hackathon version is `web/`, published at `/hackathon/`. `.github/workflows/pages.yml` puts both online on every push to `main`.

## From NASA to one table

1. `data/psi-snapshot/` holds the public PSI files as they were on 2026-11-14.
2. `pipeline/` reads each file, converts oxygen to percent and pressure to kPa, and writes `data/build/tests.json`. Each row keeps its file, row and link. A cell that cannot be read becomes `null`, in most cases with a note.
3. `contracts/` holds the JSON Schema for every built file. The tests check the built data against it.
4. `prototypes/falling-flame-v2/build-data.py` makes the small `data.js` that the live site loads. It stops if a count used in the story has changed.

## The live site

| File | What it does |
|---|---|
| `index.html` | The words. Eleven sections, one finding each. The page reads without the 3D. |
| `main.js` | Owns the scroll. One timeline moves one pose per place, and time 0 to 10 is the section number. Between two places both are drawn, and the new one spreads outward from the flame. Every place is prepared unseen as soon as it has loaded. |
| `js/flame.js` | The flame, drawn as a volume by stepping along each ray. Four weights blend a teardrop, a ball, a sleeve around a rod and a flat front. |
| `js/world.js` | Loads the models and mixes their baked light. Also the Earth and the stars. |
| `js/dots.js` | 1,883 instanced flames, one per record. |
| `js/air.js` | The distance rule and the sliders. The data screen uses the same rule. |
| `data.html`, `data.css`, `data-page.js` | The data screen. It loads no 3D. The chosen air, filters, sort and search travel in the link: `data.html?kpa=56.5&o2=34&near=1&kind=gas&out=self-extinguished&where=rack&sort=-burn&q=butane`. A minus before the column sorts from high to low. |

### Light

Real-time light alone made the rooms look flat, and a fixed baked light could not follow the flame. So each model has one baked picture with three channels:

- red: the light of the room
- green: the light of the flame
- blue: how open each spot is, for soft shadows and reflections

The shader multiplies the flame channel by the flame's current colour and strength. A model is baked once and still reacts to a flame that turns from gold to blue. Values are stored as square roots, which keeps dark areas smooth in 8 bits. `assets/scales.json` holds each picture's brightness.

One trap: three.js reuses a compiled shader for materials whose patch function has the same text. Each baked material sets its own `customProgramCacheKey`, or every model would take the first one's numbers.

### When the computer cannot keep up

- No 3D graphics: the words, numbers, links and sliders still work.
- Slow card: the page measures its frame time every two seconds and lowers the resolution, down to half.
- Reduced motion: scenes follow the scroll and nothing moves by itself.

## Models

`blender/run.sh <model>` builds one model, bakes it and copies it into `assets/`. The shapes follow NASA photographs listed in `assets/SOURCES.md`. The scripts expect Blender 5.3 and the downloaded NASA files in the author's cache folder, so change the paths before running them elsewhere. You do not need them to view the page.

## Checks

| Command | What it proves |
|---|---|
| `node check.mjs` | No page errors, counts are right at every scroll position, sliders work from the keyboard, data links carry the chosen air |
| `node drive.mjs <prefix>` | The nearest test matches a separate count, and prints the frame time |
| `node edge.mjs` | No 3D, a slow card, reduced motion, broken link values, search |
| `node phone.mjs` | Thumb scrolling, tapping and dragging on the map, turning the phone, a split screen, a blocked 3D library and a slow connection |
| `node layout.mjs` | At 25 window sizes, five of them phones with the address bar hidden, checks that no text lies on other text, and that every stop of the Tab key is visible |
| `node table.mjs` | On the data page, every filter and sort gives the right tests, the link brings the same view back, and nothing that stays on screen covers a row in use |
| `node smooth.mjs` | Scrolls the story at reading speed and lists every pause over 40 ms and the brightness along the way |

They need the page on port 4200, or another address in `SITE`, and the browser helper from the taste-skill plugin.
