# The fall: design for the new Firebreak story

Status: the look is approved. Karim, 2026-12-31 03:07: "these look absolutely amazing. The only thing I would care about is getting a story out of the data that actually complements the visuals". On 2026-12-31 at 13:10 Karim approved the result and it became the live site as it is. The section "Structure" below describes a rebuild in `web/` that was dropped.
Draft 2: `prototypes/falling-flame-v2/`. Draft 1: `prototypes/falling-flame/`. Build plan: `docs/plan-fall.xml`.

This design replaces the look in `docs/design/DESIGN.md` and the 18 story pages in `docs/STORY.md`. The data rules in `AGENTS.md` and `contracts/` stay as they are.

## The idea

> On this page, **a flame's own shape** becomes **the thing you follow down the page**.

On Earth, hot air rises and pulls a flame into a point. In freefall nothing rises, so the flame changes shape. Scrolling down is falling. One flame leaves the ground as a teardrop, turns round and blue, and drops through each real place where NASA lit a fire. In every place the archive's tests light up as small flames, one per test. Then all 1,883 sort themselves into the chart. The last place is the Moon, where the flame is gone and nothing lights.

The flame is the main light in every room. The Moon room is dark because no test burned there.

## What Karim decided on 2026-12-31

- **Direction:** one falling flame, combined with every test as its own flame.
- **Scope:** replace the story, keep the data. The dashboard, the 19 experiment stories, the pipeline and the source links stay and are restyled.
- **Look:** a new identity for the portfolio. Colour keeps its meaning, every number keeps its source, and no NASA logos appear.
- **Skills:** pstack, the GSAP skills and the three.js skills. No Matt Pocock skills.

## The eleven screens

Karim, 03:33: "try to explain what the use of this project is and what data is being used", and "normal people" should "get an idea about what this data is, what it looks like, what they are looking at, and how to understand it better". So the opening says why the tests exist, two new screens (1 and 4) explain the data, and every screen has a plain sentence or two that builds on the one before.

Each screen makes one finding. Amber means cloth, plastic or wax. Blue means gas or droplets.

| # | Words | What the picture does | Source |
|---|---|---|---|
| 0 | Fire with no way up. Why NASA lights fires in space | A candle flame, alone | NTRS 20180005168 |
| 1 | 1,883 test records, one light each. What the colours mean | Every test appears around the flame | `tests.json` |
| 2 | 100% oxygen. Apollo 1, 1967 | The flame glows behind closed windows | sma.nasa.gov, Apollo 1 |
| 3 | Now let go of gravity | The flame turns round and blue as the station passes | GRC-1998-C-00485 |
| 4 | This is one test: a drop of methanol, 21% oxygen, 101 kPa, 19.5 seconds | The round flame alone, its four values around it | PSI-69#202 |
| 5 | 1,029 in the combustion rack | The lid opens and blue flames fill the room | PSI-69, 68, 39, 159, 10 |
| 6 | 250 in the glovebox. Highest starting oxygen listed 22.2% | The flame wraps a rod and amber flames appear | PSI-25, PSI-26 |
| 7 | 17 on cargo ships leaving the station: 13 burn tests, 4 airflow checks | The hull opens. A flat flame crosses a sheet. Four airflow checks are grey | PSI-98, 99, 100 |
| 8 | 1,009 list both oxygen and pressure | Every test hangs over the Earth. The 874 without a full record go out, all the amber ones among them | `tests.json` |
| 9 | 42 near this air. How to read the chart | The rest form a chart. All go out except those inside the ring. The visitor can move the ring | `contracts/DISTANCE.md` |
| 10 | 0 in Moon gravity | A lit Moon base and an empty ring | `tests.json`, NTRS 20260002050 |

The glovebox also ran 469 gas tests (PSI-107). They are in the data and in the crowd on screen 8, and screen 6 counts only the solids. The solid tables hold one entry that is not a test, "SOOT Cleaning" (PSI-26#66). It is counted with the four airflow checks and drawn grey.

### From place to place

Leaving a place means moving into its flame. Arriving means backing out of the same flame, at the same size and spot. During the change both places are drawn and the new one spreads outward from the flame, so the screen never goes black. Every place is prepared before the reader reaches it. On a steady scroll the longest pause fell from 850 ms to 50 ms (`smooth.mjs`).

The spacecraft are models built in Blender from NASA photographs. The space station and the Moon's mountains are NASA's own files. `assets/SOURCES.md` in the draft lists them all.

## Look

- **Ground** `#07080c`, **ink** `#f3f5f8`, **secondary** `#b4bac6`.
- **Gold** means fire on Earth. **Blue** means a flame in freefall, and gas or droplets among the small flames. **Amber** `#ffb35c` means cloth, plastic or wax. **Grey** means smoke or an airflow check. **Yellow** `#f0e24a` means the Moon or the visitor's own choice, and is the only button colour.
- **Type:** Barlow Condensed 700 in capitals for headlines and counts, Barlow for text. Headlines stay within two lines at every width.
- No captions, source lines or second labels in the story. Plain sentences that help a newcomer are welcome. The big number is the link to its source. The full list of sources is on the data screen.
- No small labels above headings, thin rules, page gradients, monospace or index numbers. The flame's glow is the subject and the one exception to "no glows".
- The wordmark is plain text. The old mark is a teardrop, which is the wrong shape for freefall. The new favicon is the round blue flame.

## Words

Copy is short and plain, and describes the tests in the past tense. These rules came out of the fact check, in which a second reader confirmed 129 of 139 claims. The page uses none of the other ten.

- Say that the tests ran in the glovebox. Do not name its module, because it moved between Destiny and Columbus.
- Say "For long Moon stays NASA is targeting air with 34% oxygen" (NTRS 20260002050, July 2026). The paper calls this "one solution", and its abstract recommends other air for early landings, so never call 34% settled.
- Do not print one burn time for Saffire-I or Saffire-III. NASA's own slides disagree (400 or 420 seconds, 320 or 300 seconds).
- Oxygen above 40% comes only from inverse flames (PSI-10 and PSI-159), where the burner feeds oxygen into fuel gas. Never call it the air in the chamber. 263 of the 1,009 and 11 of the 42 are of this kind.
- Say that NASA's tables "list no pressure" for solids. Never say it was not recorded: Saffire measured it, and BASS-II ran at 1 atm (NTRS 20150008962).
- Say "test records", not "fires", for the total. PSI-98 rows 3 and 4 and PSI-99 rows 10 and 11 recorded airflow only, and the 117 smoke tests heated a sample without a flame.
- Screens 1 to 9 each carry one small detail a newcomer can picture, tied to a row or a source. The opening has none, and the Moon screen says why no flame is lit in the window. `build-data.py` stops if a detail from the tables no longer matches them. On very short screens some details are hidden so the words stay clear of the picture. Current details: 547 flames with a listed burn time add up to under five hours (PSI-107 gives ignition and flame-off times for more, which are not counted; 57 more rows list 0 seconds, where no hot flame started); the Apollo hatch went from 90 seconds to three (sma.nasa.gov); 1,866 of 1,883 records ran on the station; the drop was 1.42 mm wide when its flame went out (PSI-69#202); the longest timed rack flame, 304 seconds, went out by itself (PSI-159#143); acrylic balls 2 cm wide (PSI-26); 0.27 mm silicone burned completely on Earth and about 0 in orbit (PSI-99#1); the cargo ships carried pressure sensors (PSI-98); 34% oxygen at 56.5 kPa is about 90% of the oxygen pressure at sea level.
- Say "Nearly all of these tests ran here", never "all": the other 17 ran on cargo ships.
- Do not print a launch date for FM2, the first fire test on the Moon. NASA's December 2026 slides give none. `data/curated/moon.json` still says "planned late 2026" and must be corrected.

## Structure

Two shapes were compared.

| | A. One page, as today | B. Two pages (chosen) |
|---|---|---|
| Story and data | One page. The data is a mode of the story | `index.html` is the fall. `data.html` is the dashboard |
| Shared state | One store with beat, stage, lens and sliders | The chosen air travels in the link: `data.html?kpa=56.5&o2=34` |
| Loading | The dashboard loads three.js | The dashboard loads no 3D code |
| Removing the old story | The dashboard depends on its state | The old engine can be deleted |

B wins because each piece of state has one owner. The scroll timeline owns the pose. The two sliders own the air. The link carries the air to the dashboard.

```ts
// web/src/fall/place.ts: which machine a test ran in, read from experiments.json `hardware`
export type PlaceId = "rack" | "glovebox" | "smoke" | "cygnus";
export function placeOf(e: Experiment): PlaceId | null;
export function countByPlace(api: DataApi): Record<PlaceId, number>;

// web/src/fall/sections.ts: the page as one table. DOM, timeline and tests all read it.
export type FlameShape = "teardrop" | "ball" | "shell" | "front" | "none";
export interface Section {
	id: string;
	copy: { title: string; body: string };	// i18n keys
	count: PlaceId | "moon" | null;	// the number comes from data, never from copy
	flame: FlameShape;
	photo: string | null;	// id in pictures.json
	sources: StorySource[];
}
export const SECTIONS: readonly Section[];

// web/src/fall/pose.ts: the only place that maps scroll to the scene. No DOM and no WebGL, so it runs in vitest.
export interface Pose { y: number; shape: number; dist: number; field: number; chart: number; live: number /* and so on */ }
export function buildFall(poses: Record<PlaceName, Pose>): gsap.core.Timeline;	// time 0..10 is the section index; one pose per place, so two places can be drawn at once

// web/src/fall/layout.ts: test rows to instance positions, pure
export function layoutTests(tests: TestRun[], placeOf: (id: string) => PlaceId | null): TestAttributes;

// web/src/fall/scene/index.ts: draws a pose and owns nothing else
export function mountScene(canvas: HTMLCanvasElement, attrs: TestAttributes): { draw(pose: Pose, ms: number): void; dispose(): void } | null;
```

The live control calls the existing `api.nearest()`. The prototype's own copy of the distance rule is not carried over.

### The dashboard page after the split

Today the dashboard is the Analyst mode of the story page, and it reads the active story step. After the split, `web/src/data-page/index.ts` owns that state. It sets one fixed chart state at load (all families, the coverage line, live sliders) and never changes it. The `beat` field leaves `AppState`. The two window events that the dashboard uses move from the engine and the stage into `contract.ts`.

| View | What it shows on `data.html` |
|---|---|
| Student | The chart, the sliders with their one-time explanation, and the 19 experiment stories |
| Astronaut | A briefing in the order of `docs/UX-BRIEF.md`: the planned air, what is unlikely to pass in it, the nearest real tests, what is unknown. It reuses the seven astronaut texts in `en.json`, with the sliders beside it |
| Analyst | The workspace as it is now. This is the view that "Open the data" opens |

**Kept:** `web/src/data/`, `web/src/dash/`, the experiment stories, the source sheet, the slider panel, the SVG chart, the languages and the pipeline. 
**Removed:** the scroll engine, the four files in `stories/`, the picture dial, the parade, the tilting plane, the tour, and `scrollama`. The astronaut texts move into the Astronaut view before their files go.

**Added:** `gsap`. **Upgraded:** `three` 0.170 to 0.188.

## Requirements

- **Truth.** Counts come from the data files and are never animated. A test recomputes each one.
- **Speed.** Karim accepts a heavier page for a better picture. Draft 2 downloads about 19 MB, so the words show first and the places load after them. A slow graphics card gets a lower resolution. The dashboard loads no 3D code.
- **Reduced motion.** Scenes change with the scroll position and nothing moves by itself.
- **No WebGL.** All words, counts, photographs, sources and the slider answer still work.
- **Keyboard and screen reader.** The canvas is hidden from assistive technology. Each section is a heading and text. Sliders are native inputs and the answer is announced.
- **Phone and portrait tablet.** Their own layout: scene above, words below, chart above the sliders.

## What draft 2 showed

Checked on 2026-12-31 on Karim's PC (RTX 3080 Ti) at 1440x900, 1536x864 and 390x844:

- 9.9 ms per frame at 1440x900. This may be the screen's own refresh limit, so it shows the page keeps up and not how much room is left.
- `check.mjs`, `drive.mjs` and `edge.mjs` pass. They cover page errors, counts at every scroll position, the keyboard, the nearest test against a separate count, a computer without 3D, a simulated slow card, reduced motion and broken link values.
- taste-skill `lint.mjs`: 0 FAIL. `inspect.mjs --app` on the data screen: 0 FAIL, 2 WARN about the size of the big number, which is kept because it is the answer.
- `inspect.mjs` on the story: 3 FAIL (`few-pictures`, `empty-screens`, `off-centre`). The tool cannot see inside a 3D canvas and counts every scene as empty.

Not checked: a real phone, a real slow graphics card, Safari, Firefox, and a screen reader.
