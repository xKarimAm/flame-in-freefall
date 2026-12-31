<div align="center">

<img src="docs/assets/firebreak-fall.webp" alt="Scrolling through Firebreak: a candle flame, the Apollo 1 capsule, a round blue flame over the Earth, NASA's combustion rack, the glovebox, a cargo ship, 1,883 small flames going out until 42 are left, and an empty Moon base." width="100%" />

# Firebreak

**NASA has 1,883 records of fire tests in weightlessness. None ran in Moon gravity.**

[![CI](https://github.com/xKarimAm/flame-in-freefall/actions/workflows/ci.yml/badge.svg)](https://github.com/xKarimAm/flame-in-freefall/actions/workflows/ci.yml)
[![Data: NASA PSI](https://img.shields.io/badge/data-NASA_PSI-0b3d91?style=flat-square)](https://psi.nasa.gov)
[![three.js r188](https://img.shields.io/badge/three.js-r188-111?style=flat-square&logo=threedotjs&logoColor=white)](prototypes/falling-flame-v2/main.js)
[![Models: Blender](https://img.shields.io/badge/models-Blender_5.3-e87d0d?style=flat-square&logo=blender&logoColor=white)](prototypes/falling-flame-v2/blender/)
[![TypeScript + Vite](https://img.shields.io/badge/TypeScript-Vite-3178c6?style=flat-square&logo=typescript&logoColor=white)](web/)
[![Python with uv](https://img.shields.io/badge/Python-uv-3776ab?style=flat-square&logo=python&logoColor=white)](pipeline/)

[The story in the data](#the-story-in-the-data) · [Run it](#run-it) · [Architecture](docs/ARCHITECTURE.md) · [Decisions](docs/DECISIONS.md) · [Design](docs/design/FALL.md) · [Live hackathon version](https://xkarimam.github.io/flame-in-freefall/)

</div>

> [!NOTE]
> The pictures here show **draft 2** of a new version, in [`prototypes/falling-flame-v2/`](prototypes/falling-flame-v2/). The live site still shows the version built for NASA Space Apps 2026, challenge #7 "Flame in Freefall". Version 1 will bring the draft into [`web/`](web/).

## The story in the data

You scroll, and a flame falls through the places where NASA burned things. Every small flame is one test record. Blue is gas or droplets of fuel. Amber is cloth, plastic or wax, the things a Moon base is full of.

| | |
|---|---|
| <img src="docs/assets/rack.jpg" alt="The combustion rack with its lid open, a blue flame inside and small blue flames around it"> | **1,029** records come from the combustion rack. They cover gas and droplets of fuel, in up to 85% oxygen. |
| <img src="docs/assets/glovebox.jpg" alt="The glovebox with a flame around a rod and small amber flames"> | **251** cover cloth, plastic and wax in the glovebox. The highest oxygen on record there is 22.2%. |
| <img src="docs/assets/forty-two.jpg" alt="A dark chart with one yellow ring holding 42 tests"> | Only **986** recorded both oxygen and pressure, and no solid is among them. **42** of those are near the air NASA is targeting for long Moon stays. |
| <img src="docs/assets/moon.jpg" alt="A lit Moon base with an empty dashed ring where a flame would be"> | **0** ran in Moon gravity. |

"Near" has one fixed meaning: within a distance of 1, where 5 points of oxygen count the same as 25 kPa ([`contracts/DISTANCE.md`](contracts/DISTANCE.md)). It says what was tested. It does not predict what would burn.

## Ask your own question

<img src="docs/assets/data-screen.jpg" alt="The data screen: sliders for pressure and oxygen, 42 tests near the chosen air, and a map of every test. Amber dots for solids sit outside the map because their pressure was never recorded." width="100%">

Set a pressure and an oxygen level, or drag on the map. The page counts the tests near that air, lists them, and links each one to its investigation at NASA. The amber column on the left holds the solid fuels: their pressure was not recorded, so they cannot be placed on the map.

## Run it

**The new draft** needs Python for a local web server and nothing else:

```bash
git clone https://github.com/xKarimAm/flame-in-freefall.git
cd flame-in-freefall/prototypes/falling-flame-v2
python -m http.server 4200
```

Open http://localhost:4200. It loads three.js, GSAP and the fonts from public CDNs, so it needs a connection.

**The live site** needs Node 22:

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
  Build --> Web["web/<br/>live site"]
  Build --> Draft["falling-flame-v2/<br/>new draft"]
  Photos["NASA photographs"] --> Blender["Blender scripts<br/>models and baked light"]
  Blender --> Draft
```

The rack, glovebox, capsule, cargo ship and Moon base are built by Python scripts in Blender, following NASA photographs. Blender bakes two kinds of light into one picture per model: the light of the room, and the light of the flame. The page mixes them live, so the flame lights the room as it moves and changes colour. The flame itself is drawn as a volume in a shader. [ARCHITECTURE.md](docs/ARCHITECTURE.md) has the details.

## What's in here, and why

| Path | Why it exists |
|---|---|
| [`prototypes/falling-flame-v2/`](prototypes/falling-flame-v2/) | The new draft: the story, the data screen, the 3D models and the Blender scripts that make them. |
| [`prototypes/falling-flame/`](prototypes/falling-flame/) | Draft 1, kept to compare. |
| [`web/`](web/) | The live site: Vite, TypeScript, SVG and three.js. |
| [`pipeline/`](pipeline/) | Turns the NASA snapshot into one table. It keeps the file and row of every number. |
| [`contracts/`](contracts/) | The shapes the pipeline and the site agree on, the distance rule, and real sample rows for the tests. |
| [`data/`](data/) | The NASA snapshot, the hand-checked facts and the built files. |
| [`docs/`](docs/) | Architecture, decisions, the design and the build plan. |
| `AGENTS.md`, `CLAUDE.md`, `PLAN.md`, `STATE.md`, `ACTIONS.md`, `HANDOVER.md` | Instructions and logs for the coding agents that worked on this. |

## Can I trust the numbers?

- Every test row keeps its source file, row number and NASA link.
- A value that is missing or cannot be read is shown as "Not recorded". It is never guessed.
- `build-data.py` stops if any count in the story no longer matches the data.
- CI runs 95 pipeline tests and 402 web tests on every push. They cover the data and the live site. The draft has its own browser checks: `check.mjs`, `drive.mjs` and `edge.mjs`.

## What is not done

- The draft is not deployed and has not been tried on a real phone, a slow graphics card, Firefox, Safari or a screen reader. A slow card was only simulated.
- The first visit downloads about 19 MB, most of it 3D models and light.
- The draft is in English only. The live site has English, Spanish and Hindi.
- Saffire VI burned cloth and plastic close to Moon-base air. NASA published it in a paper and not in this archive, so it is not in the counts. The data screen marks it.

## Sources and credits

- Fire tests: [NASA Physical Sciences Informatics](https://psi.nasa.gov). Notes on the pull are in [`data/SOURCES.md`](data/SOURCES.md).
- Space station model, Apollo 15 terrain and reference photographs: NASA. Every file is listed in [`assets/SOURCES.md`](prototypes/falling-flame-v2/assets/SOURCES.md).
- Earth maps: [Solar System Scope](https://www.solarsystemscope.com/textures/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), resized and merged.
- The rack, glovebox, capsule, cargo ship and Moon base are our own models. They are drawings, not to scale.
- NASA does not endorse this project. No NASA logo is used.

## Use of AI

This project was built with AI tools.

- **Hackathon version:** planned and reviewed by a Claude orchestrator, coded by Claude Sonnet and Muse Spark.
- **New draft:** designed, modelled and coded with Claude Code (Opus), directed by Karim.
- **Text on the live site:** the 22 investigation summaries (`claude-sonnet-5-5`), the story library lines and the translations (`muse-spark-1.3-contributor`) carry the model and time, and the site labels the summaries as AI. The draft shows none of this text.
