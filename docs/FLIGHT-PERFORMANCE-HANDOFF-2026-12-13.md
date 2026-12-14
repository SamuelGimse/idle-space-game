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

## Compact flight speed — 14 December 2026

Source `1b454cf45ed5ebd0b17de4ef615fc953f9b85336` includes the latest
`e5138cc` main and its compact translucent touch controls. The owner's slow-ship
report is addressed as physical travel speed; this change does not establish an
improvement in rendering frame rate or performance on the owner's device.

- `src/sim/flight.ts`: multiply compact acceleration, speed limits, boost,
  upgrades, braking, orbit and new waypoint courses by four. The base is now
  384 world pixels/s (24 m/s), acceleration 128 pixels/s² before cargo mass,
  and braking 192 pixels/s². Keep the 30 Hz flight step and swept contacts.
- `src/sim/session.ts`, `src/ui/CruiseControl.vue`: use the actual brake rate in
  the thrust gauge and half the current maximum as a new cruise's initial speed.
- `tests/propulsion.test.ts`, `tests/basic-propulsion.test.ts`,
  `tests/industry-expansion.test.ts`: cover loaded thrust, boost fuel and cap
  changes, saved momentum, explicit older cruise settings, new waypoint arrival,
  braking distance, legacy limits, faster swept impacts and upgraded save limits.
- `docs/ship-design/COMPACT-STARTER.md`: document the tuning. Publication uses
  `docs/starter-deck.html`, its build metadata and the artifact pin in
  `scripts/format.mjs`; approved art, other editions and the worklist are retained.

Same ten-second manual-flight probe, starting at rest with one electric drive,
on an unobstructed starter route. Cargo counts include reserved units.

| Cargo units | Old speed at 10 s | New speed at 10 s | Old distance | New distance |
| --- | ---: | ---: | ---: | ---: |
| 0 | 6 m/s | 24 m/s | 51 m | 204 m |
| 500 | 6 m/s | 24 m/s | 39.69 m | 158.77 m |
| 2,000 | 3.32 m/s | 13.28 m/s | 16.60 m | 66.39 m |

All probes recorded zero collisions. Unloaded acceleration to the cap remains
three seconds; braking from the cap remains two seconds. Existing explicit
cruise speeds and saved velocities keep their values; no save schema or resource
conversion changes. The fixed 16-pixels-per-metre scale is unchanged.

Validation: full source formatting, lint, strict Vue types and the integrated
production build passed. The final full
Vitest run passed 470 tests in 69 files with one worker and a 30-second CLI
timeout; repository timeout settings are unchanged. All thirteen configured
smoke suites passed.

Browser acceptance passed:

- Real Chromium touch at 320×568, 390×844, 844×390 and 768×1024: combined
  directions, coasting, braking while held, turning, saved headings and input
  release/cancel/hidden/blur/menu transitions.
- Integrated production build: Deep Space desktop/touch, anomaly and orbital
  courses, ruin/sampling EVA, save migration and the fresh Svale/mining/smelting/
  Workshop/Pip/hull-room progression.
- Exact compact runtime: minimal targets, Settings, speed units, explicit radar,
  manual flight and portable save/reload checks at 320×568, 390×844, 844×390
  and 1440×900. Only its source-provenance meta tag was subsequently refreshed
  to include the adjusted upgraded-engine test; runtime bytes were unchanged.
- Final source-tagged compact HTML with automatic WebGL at 390×844 and 1440×900: keyboard
  thrust reaches 24 m/s, releasing thrust coasts at 24 m/s, and braking returns
  the displayed speed to zero. Both completed without page errors. Desktop
  Canvas checks above also pass.

The additional older `smoke-starter-industry.mjs` passed nine tests and failed
four construction/persistence assertions. The same four failures reproduce on
unmodified `e5138cc` main: fabrication checkpoints, three expansions, Robot Bay
checkpoint equality and the obsolete 12-room limit (current limit is 24).
Its flight/cruise/contact checks pass. These are existing acceptance gaps,
not changes made or hidden by the speed tuning.

Planning owner: record this bounded delivery in the sole worklist. The next
owner acceptance step is checking travel feel on the actual device, including
the player's loaded ship. Rendering stutter, if that was the intended report,
still requires a device-specific reproduction.

## Owner adjustment: 12 m/s starting speed — 14 December 2026

Source `6d267876b68d2aa12b480f6196389139d68a9069` supersedes the 24 m/s tuning
above. Compact drive scaling is now 2× the original release: 12 m/s base top
speed, 4 m/s² acceleration before cargo mass, and 6 m/s² braking. The unloaded
three-second acceleration and two-second braking times remain. Extra electric
drives add thrust; installed motor levels raise the cap. Electric I–V reaches
12/14.4/16.8/19.8/22.8 m/s. Fueled basic boost reaches 25.2 m/s; Boost Engine V
can reach 36 m/s. Existing research, material costs, energy and fuel rules remain.

Changed files:

- `src/sim/flight.ts`: balance and bounded migration for unmarked 24 m/s
  checkpoints. Speeds and explicit courses above the current installed limit are
  clamped at load; position, direction, course destination and fuel remain.
  Compact snapshots now include `flightTuning: 2`, keeping new save validation
  strict. Legacy editions retain their original limits.
- `tests/propulsion.test.ts`, `tests/basic-propulsion.test.ts`,
  `tests/industry-expansion.test.ts`: new balance, older manual/course/boost
  checkpoints, idempotent migration, invalid current velocities and tuning,
  legacy limits, upgrade limits, cargo and fuel conservation.
- `qa/phase4/browser-flight-balance.py`: full stored-game migration through the
  actual Vue application, fresh/24 m/s manual/24 m/s cruise fixtures, UI speed,
  coast/braking, retained stock and newly saved tuning at phone and PC sizes.
  Tests both continuous clock steps and bounded elapsed-time catch-up.
- `qa/phase4/browser-deep-space.py`: dismiss legitimate queued reward dialogs
  using their Close reward control during older live-release save checks. These
  dialogs previously blocked the harness's panel and Settings clicks.
- `docs/ship-design/COMPACT-STARTER.md`, release notes, compact HTML/provenance
  and its artifact pin: current tuning, progression and accepted publication.

Passed formatting, zero-warning lint, Vue/TypeScript checking, production build,
472 tests in 69 files (`--maxWorkers=1 --testTimeout=30000`) and all thirteen
configured smoke suites. Repository test timeout settings are unchanged. The
prior optional construction-suite failures above were not rerun for this bounded
flight adjustment.

The balance browser passed all six fresh/older-manual/older-course scenarios at
390×844 and 1440×900 on both the integrated build and exact compact runtime.
Each retained stock, reached the 12 m/s limit, stopped on braking and produced a
valid marked checkpoint. The continuous-clock version also passed all six
scenarios before adding catch-up coverage. Source provenance was then refreshed
for the final QA-only helper change; runtime bytes are unchanged.

The Deep Space browser also passed with the previous published 24 m/s HTML:
actual old-build save/export and new-build resume, retained inventory and
discovery entries, anomaly and orbit courses, desktop/touch manual flight,
ruin/sampling EVA and Ellie's bunk. The harness now dismisses live rewards through
their actual button instead of attempting clicks through the modal. Assertions
for migration, movement and progression remain.

Planning owner: record the new start speed and source SHA in the sole worklist.
Next owner acceptance: reload the public game and check the 12 m/s travel feel,
then pursue auxiliary/boost and Industry engine progression with the saved ship.
