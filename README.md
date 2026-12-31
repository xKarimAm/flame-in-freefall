<div align="center">

<img src="docs/assets/firebreak-fall.webp" alt="Scrolling through Firebreak: a candle flame, the Apollo 1 capsule, a round blue flame over the Earth, NASA's combustion rack, the glovebox, a cargo ship, 1,883 small lights going out until 42 are left, and an empty Moon base." width="100%" />

# Firebreak

**A fire in a spacecraft leaves the crew almost nowhere to run. NASA has lit small fires in space for years. This page shows what 1,883 of its test records can tell us about a Moon base, and what they can't.**

[![CI](https://github.com/xKarimAm/flame-in-freefall/actions/workflows/ci.yml/badge.svg)](https://github.com/xKarimAm/flame-in-freefall/actions/workflows/ci.yml)
[![Data: NASA PSI](https://img.shields.io/badge/data-NASA_PSI-0b3d91?style=flat-square)](https://psi.nasa.gov)
[![three.js r188](https://img.shields.io/badge/three.js-r188-111?style=flat-square&logo=threedotjs&logoColor=white)](prototypes/falling-flame-v2/main.js)
[![Models: Blender](https://img.shields.io/badge/models-Blender_5.3-e87d0d?style=flat-square&logo=blender&logoColor=white)](prototypes/falling-flame-v2/blender/)
[![TypeScript + Vite](https://img.shields.io/badge/TypeScript-Vite-3178c6?style=flat-square&logo=typescript&logoColor=white)](web/)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-2ea44f?style=flat-square)](LICENSE)
[![Python with uv](https://img.shields.io/badge/Python-uv-3776ab?style=flat-square&logo=python&logoColor=white)](pipeline/)

[The story in the data](#the-story-in-the-data) · [Run it](#run-it) · [Architecture](docs/ARCHITECTURE.md) · [Decisions](docs/DECISIONS.md) · [Design](docs/design/FALL.md) · [Hackathon version](https://xkarimam.github.io/flame-in-freefall/hackathon/)

</div>

### [Open Firebreak](https://xkarimam.github.io/flame-in-freefall/)

## The story in the data

You scroll, and a flame falls through the places where NASA burned things. Every small light is one test record. Blue tests used gas or drops of liquid fuel. Amber tests used cloth, plastic or wax. The page starts with why the tests exist, shows one real test up close, and then lets the lights go out one question at a time.

| | |
|---|---|
| <img src="docs/assets/one-test.jpg" alt="A round blue flame with four facts around it: a drop of methanol, 21% oxygen, 101 kPa, 19.5 seconds"> | **One** test, up close: a drop of methanol that burned for 19.5 seconds in 2011. Every light in the story is a row of measurements like this. |
| <img src="docs/assets/rack.jpg" alt="The combustion rack with its lid open, a blue flame inside and small blue flames around it"> | **1,029** records come from the combustion rack, a sealed chamber where NASA sets the oxygen and the pressure. In these records the fuel was always a gas or drops of liquid. |
| <img src="docs/assets/glovebox.jpg" alt="The glovebox with a flame around a rod"> | **250** tested cloth, plastic and wax in the glovebox. The highest starting oxygen listed is 22.2%, close to the air you breathe. |
| <img src="docs/assets/cargo-ship.jpg" alt="A cargo ship over the Earth with its side open and a flat blue flame inside"> | **17** ran on cargo ships after they left the station with nobody on board. Thirteen are burn tests, on pieces up to 94 cm long. Four are checks of the airflow. |
| <img src="docs/assets/forty-two.jpg" alt="A dark chart with one yellow ring holding 42 tests"> | Only **1,009** list both oxygen and pressure, and no test of cloth, plastic or wax is among them. **42** of those are near the air NASA is targeting for long Moon stays. |
| <img src="docs/assets/moon.jpg" alt="A lit Moon base with an empty dashed ring where a flame would be"> | **0** ran in Moon gravity. |

"Near" has one fixed meaning: within a distance of 1, where 5 points of oxygen count the same as 25 kPa ([`contracts/DISTANCE.md`](contracts/DISTANCE.md)). It says what was tested. It does not predict what would burn. In 11 of the 42 tests the oxygen flowed out of the burner into a chamber of fuel gas, so there the number describes the flow and not the surrounding air. The data screen marks them.

## Ask your own question

<img src="docs/assets/data-screen.jpg" alt="The data screen: sliders for pressure and oxygen, 42 tests near the chosen air, and a map of the tests that list an oxygen level. Amber dots stand in a column on the left because NASA's tables list no pressure for them. Under the map, a table of every test with filters and sortable columns." width="100%">

Set a pressure and an oxygen level, or drag on the map. The page counts the tests near that air and can list them. Below the map is a table of all 1,883 tests. Sort it by any column, filter it by fuel type, outcome and place, or search it. Each row links to its investigation at NASA, and the page's address keeps the view you chose. A guide under the table explains the map and each word. The amber column on the left holds cloth, plastic and wax. NASA's tables list no pressure for them, so they cannot be placed.

## Run it

**Firebreak** needs Python for a local web server and nothing else:

```bash
git clone https://github.com/xKarimAm/flame-in-freefall.git
cd flame-in-freefall/prototypes/falling-flame-v2
python -m http.server 4200
```

Open http://localhost:4200. It loads three.js, GSAP and the fonts from public CDNs, so it needs a connection.

**The hackathon version** needs Node 22:

```bash
cd web
npm ci
npm test
npm run dev
```

**The data** is already built in `data/build/`. To rebuild it from the NASA snapshot, run `uv run python -m ffpipe.build` in `pipeline/`. To run every check on Windows, use `powershell -ExecutionPolicy Bypass -File scripts\check.ps1`.

## How it works

```mermaid
flowchart LR
  PSI["NASA PSI<br/>22 investigations"] --> Snap["data/psi-snapshot<br/>pulled 2026-11-14"]
  Snap --> Pipe["pipeline/ (Python)<br/>units, sources, gaps"]
  Cur["data/curated<br/>every entry has a URL"] --> Build
  Pipe --> Build["data/build/tests.json<br/>1,883 rows"]
  Contracts["contracts/<br/>JSON Schema"] -. checks .-> Build
  Build --> Web["web/<br/>hackathon version"]
  Build --> Draft["falling-flame-v2/<br/>live site"]
  Photos["NASA photographs"] --> Blender["Blender scripts<br/>models and baked light"]
  Blender --> Draft
```

The rack, glovebox, capsule, cargo ship and Moon base are built by Python scripts in Blender, following NASA photographs. Blender bakes two kinds of light into one picture per model: the light of the room, and the light of the flame. The page mixes them live, so the flame lights the room as it moves and changes colour. The flame itself is drawn as a volume in a shader. [ARCHITECTURE.md](docs/ARCHITECTURE.md) has the details.

## What's in here, and why

| Path | Why it exists |
|---|---|
| [`prototypes/falling-flame-v2/`](prototypes/falling-flame-v2/) | The live site: the story, the data screen, the 3D models and the Blender scripts that make them. |
| [`prototypes/falling-flame/`](prototypes/falling-flame/) | The first draft, kept to compare. |
| [`web/`](web/) | The hackathon version: Vite, TypeScript, SVG and three.js. Published at `/hackathon/`. |
| [`pipeline/`](pipeline/) | Turns the NASA snapshot into one table. It keeps the file and row of every number. |
| [`contracts/`](contracts/) | The shapes the pipeline and the site agree on, the distance rule, and real sample rows for the tests. |
| [`data/`](data/) | The NASA snapshot, the hand-checked facts and the built files. |
| [`docs/`](docs/) | Architecture, decisions, the design and the build plan. |
| `AGENTS.md`, `CLAUDE.md`, `PLAN.md`, `STATE.md`, `ACTIONS.md`, `HANDOVER.md` | Instructions and logs for the coding agents that worked on this. |

## Can I trust the numbers?

- Every test row keeps its source file, row number and NASA link.
- A value that NASA's table leaves out is shown as "Not listed". A range is shown as a range. An oxygen note that is not a number, such as RAMP, is shown as "Not listed", and a burn time NASA calls "Insignificant" is shown in that word. Nothing is guessed.
- A record is a row in a NASA table. It is not always a separate fire: some rows are smoke tests, airflow checks or repeats.
- `build-data.py` stops if any count in the story no longer matches the data.
- CI runs 96 pipeline tests and 403 web tests on every push. They cover the data and the hackathon version. The live site has its own browser checks, run by hand: `check.mjs`, `drive.mjs`, `edge.mjs`, `phone.mjs`, `layout.mjs`, `smooth.mjs` and `table.mjs`.

## What is not done

- It has not been tried on a real phone, a slow graphics card, Firefox, Safari or a screen reader. A slow card was only simulated.
- The first visit downloads about 19 MB, most of it 3D models and light.
- It is in English only. The hackathon version has English, Spanish and Hindi.
- Saffire VI burned cloth and plastic close to Moon-base air. NASA published it in a paper, and we found no table for it in the archive, so it is not in the counts. The data screen marks it.

## Sources and credits

- Fire tests: [NASA Physical Sciences Informatics](https://psi.nasa.gov). Notes on the pull are in [`data/SOURCES.md`](data/SOURCES.md).
- Space station model, Apollo 15 terrain and reference photographs: NASA. Every file is listed in [`assets/SOURCES.md`](prototypes/falling-flame-v2/assets/SOURCES.md).
- Earth maps: [Solar System Scope](https://www.solarsystemscope.com/textures/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), resized and merged.
- The rack, glovebox, capsule, cargo ship and Moon base are our own models. They are drawings, not to scale.
- NASA does not endorse this project. No NASA logo is used.

## Licence

Our code and models are [MIT](LICENSE). NASA's files and the Earth maps keep their own terms, listed above.

## Use of AI

This project was built with AI tools.

- **Hackathon version:** planned and reviewed by a Claude orchestrator, coded by Claude Sonnet and Muse Spark.
- **This version:** designed, modelled and coded with Claude Code (Opus), directed by Karim.
- **Text in the hackathon version:** the 22 investigation summaries (`claude-sonnet-5-5`), the story library lines and the translations (`muse-spark-1.3-contributor`) carry the model and time, and the site labels the summaries as AI. This version shows none of that text.
