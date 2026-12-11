# 42b — Operations UI, verification and limitations

Baseline: step 42. This is the first playable Phase 4 increment, not the complete Phase 4 redesign. Existing geometry, inventory ledger, exploration, production and saves are preserved. The previous shared PC footprint now contains two adjacent terminals with distinct fixture IDs and interaction points. The construction terminal uses a provisional small pixel sprite; it is intentionally available on the old prototype ship. The future restoration-based starter will not require it.

## Implemented

- Shared panel types and context routing in `src/sim/panels.ts`, shared state-derived readouts in `src/sim/session.ts`.
- Work PC manages work, production and construction, with separate tabs and bounded queue lists. New production orders remain in the smelter; new builds and blueprint placement remain in Construction PC. Work PC upgrades are its own prototype controls.
- Storage panel is inventory-only. Pip has transport assignment. Radar lists known targets; each target opens its own context. Unmodeled cockpit furniture no longer redirects to flight controls.
- Smelter gauges read actual simulated progress, power demand/supply, input/output and repair. Solar panel reads model generation and demand. Flight HUD shows speed, movement heading, acceleration, engine status and destination; flight position/velocity are in cockpit detail. No fabricated temperature/battery values.
- Settings has separate game, display and test controls. Standalone view has a bounded side panel and mobile toolbar. Queue scrolling survives updates.
- Existing machine priorities, manual queue capacity, construction order reservations, transport assignments and cockpit physics remain intact.
- See `docs/PHASE-4.md` for the updated architecture, restoration, family and future extraction requirements.

## Executed verification

- `tsc -p tsconfig.corecheck.json --noEmit`: PASS on TypeScript 5.8.3 and Node 22.16.0.
- `node --experimental-strip-types --test scripts/smoke-*.mjs`: PASS, 79 named tests (76 existing, three new). Older top-level assertions execute too. Tests cover production and reservation invariants, save restoration, geometry, flight, target readouts, both PC stations' reachability, real power-gated progress and solar power readouts. Station count assertion changed from 23 to 24 to reflect second PC.
- `node scripts/build-offline.mjs`: PASS, self-contained HTML generated.
- `python tests/browser-42b.py`: PASS in offline Chromium, actual generated HTML inserted as page content. Both PC clicks from the ship and toolbar, separate responsibilities, seven-order scrollable production queue, actual furnace/solar/asteroid/chest clicks, inventory, Pip, Settings portable save export, thrust/coast/brake and HUD, mobile layout and hide/show. Zero page errors. Mobile 390 × 844 test asserts no horizontal document overflow and no toolbar/panel overlap.
- `npm run verify`: BLOCKED at `format:check` with `ERR_MODULE_NOT_FOUND` for eslint. Required Node 24 and project npm dependencies are unavailable in this isolated environment. Existing eslint.config.mjs, .prettierrc.json and .editorconfig reviewed; original named jsRules.md, vueRules.md, sqlRules.md, O365DataObject.md, LLM-ENTRY.md, .eslintrc.cjs and .prettierrc.cjs not included. Strict lint conformance is not established. Vue source adapter updated but not independently built or browser-tested.

## Remaining work

- 42b: finish complete UI verification, all-job pause/assignment, advanced gauges and paid upgrades with their actual gameplay models, and radar/navigation map. Prior persistence verification limits still apply (real IndexedDB, Web Locks, close/reopen). No new npm dependencies.
- 42c: new 12-slot layout and main corridor, six expansion branches, cockpit and engine geometry, one panel, saved-geometry migration.
- 42d: three active ordinary rooms and nine locked rooms, local restoration jobs, early scrap acquisition and non-circular economy, eventual Construction PC activation.
- 42e: real family food pipeline, animations and domestic activities.

The shipped 42b build retains the old starter layout, working furnace, existing starting ore/robots and original solar configuration, not the planned restoration-based starter. Phase 4 remains open.
