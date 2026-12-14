# Quiet starter and persistent work strip — 14 December 2026

The owner requested an empty starting exterior, Black Hole Storage Coffin from
the start, very rare aliens, an optional persistent mobile work queue, and full
screen coverage in landscape, and available-material Auto for processing and
crafting. This is a bounded implementation/QA handoff;
`Arbeidsplan.md` remains the planning worklist.

Implementation checkpoint: `31bce94`. Main through `815263a` was integrated by
`3a929fc`, retaining the published touch controls, reward emblems and faster flight.
The later main `1418a6e` was integrated by `2684352`, retaining its 12 m/s flight
tuning and compatibility with the earlier faster checkpoints.
Main `f4f90f1` was then integrated by `a97beaa`, retaining the published compact
panels, stacked radar contacts and moving-ship magnet correction. The new panel
margins also replace the older special close-button offset for pinned queues.
Main `50dfea7` (PR #119) subsequently incorporated checkpoint `31bce94` together
with the resource balance. Merge `3484fd6` retains that complete economy and its
updated progression fixtures. The remaining PR #120 diff is available-material
Auto, reachable Industry controls, pinned-card alignment, stronger canvas checks
and this acceptance handoff. The earlier quiet-start/queue work is already in main.
The final branch head is recorded in Git and the PR handoff. Published HTML is
unchanged by this task; publication requires its separate acceptance step.

## Behavior and compatibility

- New locked compact expeditions have the good coffin immediately. Cargo repair,
  room and PC gates, zero starting materials and existing costs remain intact.
- The exterior within 3,000 world units is empty. Svale and the named starter
  deposits move farther away; the first iron deposit remains charted and reachable.
- New snapshots carry `universe.quietStart` and `exploration.starterCoffin`. Older
  snapshots retain their original positions, courses and coffin progression. A bad
  new marker fails detached validation without replacing the current game.
- The first wreck is not marked consumed by the starting coffin. Visiting Svale
  later gives normal cargo, with the corresponding ore cargo sprite, and remains
  one-time salvage. The test follows the actual physical EVA and delivery.
- Newly listed wildlife and mysteries require one additional deterministic 1-in-8
  gate on otherwise eligible habitat sectors. The five-by-five origin neighbourhood
  has no uncharted introductory contacts. Archive entries, attachments, sampling
  and directed references to already selected sites remain usable; the site ID
  resolver and original habitats are preserved.
- A fixed sample covering 16,384 sectors at time zero contained 26 fauna contacts
  and 37 contacts total, compared with 354 total before the new gate. This sample
  measures those coordinates, not a guarantee of a uniform universal rate.
- Settings → Work queue is off by default and persists per browser/device. On
  shows actual Work PC rows in a single horizontal top strip in portrait and a
  bounded, scrollable right strip in landscape. Empty/short queues use less height.
  Early restoration remains readable before Work PC is online. Tapping the strip
  opens the existing Work PC, with its original availability rules and controls.
- Both the scene and fallback canvas use the full viewport. Old `99vw` and
  `165dvh` width limits were removed. The HTML enables `viewport-fit=cover`; HUD
  safe-area insets are retained. Rotation does not crop or resize to a partial
  landscape width. Touch controls and close targets avoid the pinned strip.
- Machine Auto offers **Auto → Available** as well as a fixed recipe and Off. It
  rotates compatible researched recipes, skips unavailable or reserved inputs and
  blocked fluid connections, and submits ordinary background production. The
  choice and rotation cursor persist; physical custody and manual priority remain
  with the existing dispatcher. The furnace Auto toggle defaults to this mode.
  Legacy furnace aliases remain loadable, while new choices use canonical recipes.
- The Industry view in Work PC now scrolls its body within the usable viewport.
  Its header and close button stay on screen in short landscape viewports.

## Changed areas

These areas describe the cumulative task, including the checkpoint incorporated
by PR #119. The remaining PR scope is summarized above.

Simulation: `universe.ts`, `exploration.ts`, `session.ts`, `deepSpace.ts`,
`deepSpaceExpedition.ts`, `evaMission.ts`, `industry.ts`.

UI: `WorkQueueStrip.vue`, `CompactSettings.vue`, `DeckView.vue`, `deckView.css`,
`useDeckView.ts`, `displayPreferences.ts`, `index.html`, `FurnaceConsole.vue`,
`IndustryPanel.vue`, `ProductionPanel.vue`, `WorkBelt.vue`.

QA: seven targeted tests in `tests/quiet-start.test.ts`, a new
`browser-work-strip.py` CI step, updated fresh progression and target-menu
fixtures, and explicitly recorded historical contacts in the exploration browser
test. Those fixture records test compatibility without repopulating real new games.
Five additional `machine-automation.test.ts` cases cover selection, fairness,
multi-input crafting, manual priority and physical saved custody; the new
`browser-machine-auto.py` is included in the existing Industry CI job.

## Observed validation

- Node 24.18.1 and the existing locked dependencies/configuration.
- Seven targeted tests passed: empty start/coffin, round trip, ordinary optional
  Svale EVA, old terrain/active-course continuity, corrupt marker rejection,
  rare contact distribution and archived wildlife continuity.
- Existing 467 tests passed before the final targeted test additions.
- An intermediate full run passed 472/473 tests; the remaining propulsion test
  hit its unchanged five-second wall-clock limit while browsers were running.
  No assertion failure occurred. Final verification runs separately from browsers.
- Before the final Auto addition, integrated `npm run verify` passed: formatting,
  lint, type check, all 477 tests in 70 files, build and all 13 smoke suites.
- After the Auto addition, 60 targeted industry/furnace tests passed, including
  the five new available-material cases.
- After integrating main `1418a6e`, full `npm run verify` passed formatting,
  lint, type checking, 484 tests in 71 files, build and all 13 smoke suites.
  Log: `qa-output/quiet-start-integrated-final-verify.log`.
- On the final `f4f90f1` integration, formatting, lint and type checks passed.
  The first full suite passed 488/489; the advanced humanoid-parts test reached its
  unchanged 5,000 ms wall-clock limit. A complete default `npm test` rerun passed
  all 489 tests in 71 files in 47.20 s. No timeout or assertions were changed.
  Final Vite build and all 13 smoke suites then passed. Logs:
  `qa-output/quiet-start-panels-final-verify.log`,
  `qa-output/quiet-start-panels-final-tests-rerun.log` and
  `qa-output/quiet-start-panels-final-build.log`.
- After incorporating resource main `50dfea7`, format/lint/type checks passed.
  The parallel unit invocation hit 16 unchanged wall-clock limits (483 passed).
  The complete suite passed **499 tests in 73 files** with `--maxWorkers=1` and
  the same 5,000 ms timeout, in 136.75 s. This matches the one-worker verification
  used for resource main. Vite/offline builds and all 13 smoke suites (88 tests)
  passed. Logs: `qa-output/available-auto-resource-base-verify.log`,
  `qa-output/available-auto-resource-base-tests-one-worker.log` and
  `qa-output/available-auto-resource-base-build.log`.
- The final legacy-choice display guard passed all five targeted automation
  cases, lint, full type checking and both builds. Existing pinned legacy copper
  and titanium recipes remain representable, while Available uses canonical,
  researched recipes. The browser covers the saved legacy iron display and the
  saved copper selection as well as switching to Available.
- On the resource-integrated build, Auto passed all four viewports including
  both legacy display cases, the work strip passed all three, and compact panels
  passed all six. The existing resource-balanced progression fixture is retained.
- After the final viewport-scroll fix and shorter Available label, formatting,
  targeted Vue lint, full type checking and Vite build passed again. These final
  changes affect layout and text; the simulation tested above is unchanged.
- `npm run build:offline` passed.
- `browser-work-strip.py` passed 320×568, 390×844 and 844×390: empty new-game
  survey, coffin, pre-PC repair visibility, nine-job fixture, live progress, scrolling,
  persistence on/off, rotation, exact full viewport bounds, Radar and touch-pad
  clearance, and real Work PC opening. Screenshots: `qa-output/work-strip`.
- Minimal object/settings/flight browser passed 320×568, 390×844, 844×390 and
  1440×900 on the final layout build.
- Available furnace/crafting Auto browser passed the same four viewports:
  real pointer/selector actions, fixed-product switching, saved preference,
  physical copper and circuit output with exact input accounting, Off, and the
  on-screen Work PC close button. Screenshots: `qa-output/machine-auto`.
- The merged compact-panel browser passed 320×568, 390×650, 390×844, 844×390,
  768×1024 and 1440×900, including stacked radar telemetry, target cards,
  Settings, collapsed map details, contacts and archive navigation. Its explicit
  historical Svale chart fixture exercises cycling without populating real starts.
- The exploration browser passed desktop/touch, recorded mysteries, biological
  sampling, save/load, orbital/manual handoff, and archive return courses on the
  final merged build. New uncharted contacts stay absent from the real start.
- Existing touch-flight regression passed 320×568, 390×844, 844×390 and 768×1024
  on the earlier `815263a` integration.
- The fresh progression browser passed the new coffin → distant mining →
  smelting → Workshop → Pip → completed hull-room path after integrating the
  current 12 m/s flight tuning.

Physical phones, iOS Safari and human balance acceptance remain separate;
automated touch emulation is not physical-device verification.

Next step: review the bounded source PR and CI, then the agreed publication step.

## Authorized publication follow-up

The owner requested publication on 14 December 2026. Work continues in the
isolated `space-auto-available-publish` checkout; the original checkout and its
untracked audit remain untouched. Main through `bf9481f` is integrated, retaining
the accepted ship roof, 55% ambient light, rewards and readable skill trees.

The earlier source CI passed full verification, the unit matrix, formatting,
lint, types, build, GPU/offline checks and the Auto browser. Its long campaign
mistook comet ice and wreck scrap for iron when inspecting a parent's missing ore
tag. The campaign now uses the existing public `PhysicalMining.fragmentMaterial`
resolver. A genuine browser checkpoint (SHA-256
`fdc4f89e96b1ffe92dbc03a78a0baa4a3ba45c5ef325528137624f2dd16bd34b`)
completed orbital, deep and fluid industry with normal paid production,
geological analysis and separate 2/4-unit coolant tanks; no stock was injected.

The same CI's shared browser job reached its 20-minute aggregate limit during
the feedback stage after all preceding UI checks passed. Its aggregate budget is
now 35 minutes; individual UI assertions and test timeouts are retained.

On the combined publication source, `npm run verify` passed all **513 tests in
75 files**, all **88 smoke tests in 13 suites**, formatting, lint, types and build.
The Auto browser now accepts an exact artifact path or live URL, allowing the
same physical production/save checks to be repeated against the delivered bytes.
Publication hashes, deployment and live checks are recorded in the build manifest
and the final handoff.

## Superseded candidate acceptance

PR #120 merged as `60f8986279bada4253b642a892683cd4a0c1bc45`. The merge also
retains the newly published ship-relative steering. The final merged runtime
passed the configured `npm run verify`: **521 tests in 76 files**, **88 smoke
tests in all 13 suites**, formatting, lint, type checking and Vite build.

The initial staged compact HTML is built from that committed source and retains the normal
save namespace, live feedback, automatic renderer bootstrap and both source
markers. Accepted bytes: **24,003,853**; Git blob
`c9a24e7e1af2ebe93105558eae90d3fc49354716`; SHA-256
`6d5e6e1643ac62614d0f9a2876301c86117d722a4b816ffce698f47b991c9519`.

The exact file passed Auto production, legacy preferences, save/load and Off at
320×568, 390×844, 844×390 and 1440×900. It also passed minimal object/settings/
flight controls at those sizes and persistent queue/full-viewport/rotation at
the three phone sizes. Roof preference/cutaway, picking, reload, rotation and
blocked storage passed desktop/phone × WebGL2/Canvas. A byte-identical index copy
passed automatic direct-scene GPU rendering with zero readbacks, resize, URL
hash preservation, explicit Canvas, unavailable GPU and context-loss fallback.

Source CI run `49405894830` passed its nine completed jobs, including full
verification and GPU/offline suites, while the shared browser and industry jobs
continued. Publication-head CI is separate. The manifest distinguishes this
scope from local exact-artifact acceptance. Physical devices remain untested.

This candidate was deliberately not pushed. During acceptance, main gained the
newer station-console publication below, which already contains PR #120. Its
published HTML, manifest, artifact pin and release notes were retained instead.

## Final delivered version and live verification

Main publication `a56312ff501dcbe24f98afe76bea73f8848d9b86` delivers source
`c1680b90266156bc0d28825d98fc24da2b63caab`, a descendant of the Auto merge
`60f8986`. It retains the new research/workshop consoles, Auto selection and
actual automatic-station progress. No newer published interface was replaced.

The live metadata and downloaded HTML match the committed publication exactly:
**24,016,656 bytes**, Git blob `bdd2b5ab3d635474c04a61539f5c8dbf11a6d5eb`,
SHA-256 `5aadeae5fef7a12aa5c01d9423769accf984d5918d92d1c5edb575acfe5f42c8`.

`browser-machine-auto.py --url
https://samuelgimse.github.io/idle-space-game/docs/starter-deck.html` passed all
four live viewports: **320×568, 390×844, 844×390, 1440×900**. It exercised real
selectors and pointer actions, physical copper/circuit production with exact
input/output accounting, save/load, the legacy fixed choices, Off and reachable
controls, with no page errors. Evidence: `qa-output/auto-live-final`,
`qa-output/live-auto-current-meta.json` and `qa-output/live-auto-current.html`.

The final follow-up changes this handoff only. The original shared checkout and
its untracked audit remain untouched. Next: the owner tries Auto → Available on
the physical phone; publication-head CI remains separate from these observed
live results.

The earlier source CI's industry job subsequently passed, including the corrected
deep/fluid campaign. Its Vue job stopped in the minimal-HUD harness because it
expected every button in a scrollable short-landscape menu to be on screen at
once. That harness now scrolls each menu button into view before retaining the
same viewport, 44 px touch-target and canvas/scroll-containment assertions.
All four viewports passed against the byte-identical downloaded live HTML.
This final correction affects QA only; the delivered game bytes remain unchanged.
