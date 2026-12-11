# Steps 33–42 — verification and limitations

Baseline: step 32a. Existing art, production, transport, family routines, construction and collision geometry retained. Work in this version extends the shared TypeScript simulation, the Canvas renderer, and both presentation adapters.

| Step | Implementation | Verification |
|---|---|---|
| 33 | Periodic checkpoint and synchronous close journal; restore without offline elapsed time | Core and simulated storage passed; actual browser close/reload pending |
| 34 | Atomic current/previous checkpoint record, valid backup fallback | Corrupt checkpoint test passed; actual interrupted IndexedDB transaction pending |
| 35 | Exclusive Web Lock held for writer session; other tabs cannot save to slot | Mock browser storage and exclusive-lock test passed; real multi-tab pending |
| 36 | Versioned JSON import/export, detached validation | Core import/reject tests and offline browser export passed |
| 37 | Seeded sectors with stable IDs and traversal-independent generation | Deterministic sector tests passed; generated world displayed in Chromium |
| 38 | Persist depletion/discoveries separately from bounded sector cache | Exhaustion, sector cache eviction and restore passed |
| 39 | Radar levels and discovered target navigation | Distant derelict discovery and checkpoint test; Chromium radar upgrade passed |
| 40 | Moving planet, orbital collection, collector access to deeper stock | Core motion/collection/upgrade/restore and Chromium orbital collection passed |
| 41 | Impact disables furnace; repair via Callum, no resource requirement in prototype | Empty-storage repair and restore passed |
| 42 | Continuous swept hull collision; saved damage and deterministic catch-up | Identical continuous and delayed simulation states passed |
| Flight | Velocity, bounded acceleration, coasting, braking, saved velocity, thrust-controlled exhaust | Updated step 28 and new momentum tests; browser control/coast/brake/export passed |

## Executed tests

- `tsc --noEmit -p tsconfig.corecheck.json`: PASS, TypeScript 5.8.3, Node 22.16.0.
- `node --experimental-strip-types --test scripts/smoke-*.mjs`: PASS, 76 named Node tests, zero failed. Also runs older top-level smoke assertions for pathfinding/camera/layout/lighting. Step 28 test changed intentionally to require continuing velocity on release and braking before stationary rather than instantaneous stopping. New `smoke-42.mjs` has eleven tests.
- `node scripts/build-offline.mjs`: PASS with locally available TypeScript compiler; self-contained HTML generated.
- `python tests/browser-42.py`: PASS in Chromium using exact generated HTML as page content, offline. Tested stationary ship visual, radar discovery, manual acceleration, preserved velocity while engines are off, braking to zero, salvage, maximum zoom, planet collection and export. Zero page errors. Screenshots in test-output-42 during test.
- `python tests/browser-persistence-42.py`: BLOCKED before game loads: `net::ERR_BLOCKED_BY_ADMINISTRATOR` on loopback HTTP navigation. Real IndexedDB, real cross-tab lock, interrupted IDB transactions and browser close/reopen were NOT verified. The script is included to run in a normal environment. Mock storage/lock test is separate, not a substitute for browser verification.

## Known limitations and decisions

- Local saves require Web Locks for a single-writer guarantee; without support, local writes are disabled and portable file saves remain available. Periodic writes and close journal cannot guarantee the latest moment after a forced browser/OS crash or quota exhaustion. No offline simulation.
- Flight tuning values are provisional (32 px/s² acceleration, 48 px/s² braking, 96 px/s maximum). Orientation stays east-facing; maneuvering flames are provisional, mass-dependent physics/rotation/fuel are later work. Planets follow deterministic small orbits; not full orbital mechanics. Autopilot is limited to safe local courses of at most 100,000 source pixels. Generated sectors have a very large bounded coordinate range, not mathematical infinity. Objects currently have circular exterior colliders.
- Radar and collector upgrades are free prototype controls. Planet collection and mining/salvage still deposit directly after the prototype operation; EVA and physical retrieval are specified for later, not implemented. Furnace repair is a provisional eight-second internal job without materials. Art uses procedural planets and temporary asteroid/derelict silhouettes.
- Actual long-duration hidden/frozen tabs, large world performance and browser storage failure on every platform have not been tested.
- Full Node 24 npm dependency installation, Vue browser build, Prettier, ESLint and Vitest remain unverified. The original named jsRules.md, vueRules.md, sqlRules.md, O365DataObject.md, LLM-ENTRY.md, .eslintrc.cjs and .prettierrc.cjs are absent; existing flat ESLint config and .prettierrc.json are retained. Do not mark full milestone approval until these checks pass. No new npm dependencies introduced.
- The standalone HTML and Vue adapter share game logic; the Vue adapter changes are not independently browser tested in this environment.
- Next numbered step: 43, wreck stories. Pending domestic food functionality and final art remain open. EVA acceptance requirements are in Arbeidsplan.md.
