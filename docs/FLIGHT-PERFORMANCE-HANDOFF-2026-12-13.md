# Flight and magnetic collection performance

Base: `f4f29b5e64e4f9a38dac628be05a01f35034705f` from GitHub `main`.
Task branch: `codex/flight-performance`. Implementation: `c68ed5f`; integrated and accepted head: `488a690cac4950a213387e4c8cb83207c3b14ef1`. Publication is recorded below.

## Changes

- `src/render/light.ts`: batch adjacent occupied lighting cells into strips, reducing the compact ship's usual 60 pixel readbacks per paint to 15. Empty gaps remain excluded. Cache fields use stable coordinates and a 1,048,576-pixel retention budget. Validated channel indices avoid out-of-bounds reads and per-pixel drift closures.
- `src/render/magneticField.ts`, `src/render/scene.ts`: reuse two small gradient textures for the normal and inspected magnetic field. Preserve the semicircle with a separate clip. Skip invisible mining fragments before material lookup and drawing. Observe canvas resizing instead of reading layout dimensions on every animation frame; disconnect the observer when the scene stops.
- `src/sim/miningCannon.ts`: convert selected fragment IDs to a set once per step, replacing a linear search for every fragment. Capture order, acceleration, routes, power, capacity and saves retain their existing rules.
- `tests/light.test.ts`, `tests/miningCannon.test.ts`: check sparse strip coverage, the original lighting pixel checksum, and simultaneous routed collection through a checkpoint without duplicate collection.
- `qa/phase4/benchmark-flight.py`: repeatable isolated browser scenes, drawing-operation counters, a native-gradient comparison and responsive canvas checks. The stress fixtures pass through the existing mining snapshot validator.

## Measurements

Sequential original/optimized runs on this Windows host, Chromium 140 / Playwright 1.55, Vite, 1920 × 1080, normal effects, six measured seconds after warmup. Browser contexts and saves are isolated. These are seeded renderer probes, not fresh-game balance or physical-device acceptance.

| Scene | Original FPS | Optimized FPS | Change |
| --- | ---: | ---: | ---: |
| Stationary fresh ship | 29.6 | 28.7 | No demonstrated improvement |
| Flight at 96 px/s | 28.7 | 35.4 | +23% |
| Magnet pulling 512 visible fragments | 23.4 | 27.1 | +16% |
| 4,096 fragments outside the viewport | 22.5 | 33.0 | +47% |

The magnet scene's median frame interval changed from 49.9 ms to 33.4 ms. Its main-canvas gradient creations changed from 141 to zero during the sample. The offscreen scene submitted 559,368 image draws before and 3,383 after; the fragments remain in the simulation. FPS varies with host load and hardware; the stationary scene does not establish a general idle speedup.

The cached magnetic field differed from the native gradient by at most 3/255 in any output channel against an opaque dark background, across both field shapes, both strengths and radii of 60 and 500 pixels. The lighting checksum is byte-identical to the original across shadows, alpha, steady light, pulses, drift, moving torch, torch removal and reduced effects.

Reproduce with Node 24, `npm ci`, `npm run dev -- --host 127.0.0.1 --port 5178`, then `python qa/phase4/benchmark-flight.py --label optimized --check-field`. Compare the same harness against the base source in a separate checkout, without other CPU-heavy checks running. Results and screenshots are written to ignored `qa-output/`.

## Acceptance and handoff

- Passed `npm run verify`: format, zero-warning lint, TypeScript/Vue checking, 443 tests in 65 files, production build and all thirteen configured simulation smoke suites.
- Passed `python qa/phase4/benchmark-flight.py --label optimized-final --check-field`: four isolated scenes, validated fragment fixtures, field raster comparison, mobile canvas resizing and no page errors.
- Passed `python qa/phase4/browser-deep-space.py` on the final production build: desktop/touch, anomaly and orbit courses, manual flight, ruin/sampling EVA, save migration and Ellie's bunk.
- Passed `python qa/phase4/browser-starter-progression.py` on the final production build: fresh compact v5 Svale EVA save/load, physical mining and collection, smelting, Workshop, Pip and a hull room.
- The additional older `browser-starter.py` is not green against current compact v5: one attempt stopped at its range-outline assertion; a diagnostic retry passed the outlines and reached its obsolete `bridgeRevision == 4` assertion. The current save revision is 5 in unchanged simulation code. This older script is not the compact progression script used in current CI.

The source change preserved release HTML, assets, persistence namespaces and the planning worklist. The approved compact publication is recorded below. Planning owner: record the accepted delivery and publication in the sole worklist. Performance on the player's actual device and long-session saves remains to be checked.

## Integration and publication acceptance

The owner authorized merging PR #109 and publication once tests are green. The latest `main` (`60e89a1`) was merged into the task branch to retain PR #108's powered furnace and canonical iron correction.

The first PR CI run passed nine jobs and stopped at native touch zoom. A local probe reproduced the same assertion by delaying IndexedDB opening 400 ms: touch events arrived while the visible canvas still had its default 300 × 150 buffer and the camera handlers were not installed. The touch browser now waits for the initialized viewport buffer before starting the gesture; its zoom-in, zoom-out, accidental-selection and subsequent-tap assertions are unchanged. Both the ordinary and delayed-start probes pass locally. This establishes a concrete startup race without claiming that every prior touch failure had the same cause.

The optional previous-release browser probe now accepts the supported v4/v5 input revisions and requires the loaded revision to match the original exactly, alongside unchanged inventory, exploration and discovery checks. Its previous hardcoded v4 assertion rejected the current published v5 fixture before the compatibility checks could run.

The integrated code passed local `npm run verify` with 448 tests in 66 files and all thirteen smoke suites. One combined CI attempt hit the default 5-second timeout in unchanged `basic-propulsion.test.ts`; its separate 448-test job passed. The subsequent accepted CI run passed with unchanged assertions and timeout configuration.

Publication: owner-authorized compact promotion from merged source `2331023b998b88a23145ad779290135a4633f759`, Git tree `70a98bf2311dd5e52634c579696fa52ef076d405`. All ten jobs passed on accepted head `488a690cac4950a213387e4c8cb83207c3b14ef1` in [CI 49148882882](https://github.com/SamuelGimse/idle-space-game/actions/runs/49148882882), with 448 tests. The exact compact HTML passed furnace, Industry, previous-v5 migration, Deep Space/manual flight and fresh Svale/Pip/hull-room browsers. Artifact SHA-256: `f788288eb712733a5ae0f7de12f77879017aa6e48165564fe974ee87d927ab00`. Publication changes only this handoff, release notes, compact HTML/provenance and its immutable-artifact hash. Existing saves, other editions and the planning worklist are preserved.
