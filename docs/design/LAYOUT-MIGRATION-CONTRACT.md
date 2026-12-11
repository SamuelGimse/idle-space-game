# Phase 4 — legacy/layout migration contract (#20)

Scope: design and fixtures only. Audited typed main at 034f2fff3cfa46a4f1480f438adb886f906468a2. No runtime migration, save conversion, new economy, release or change to the active plan. The proposed cross-layout behavior below requires Planner review and coordination with #8/#18. Current legacy edition must remain loadable.

## Actual persistence formats

| Source | Discriminator and payload | Current behavior |
| --- | --- | --- |
| 23c | version 1, layout home-v1; tests/fixtures/legacy-23c.json snapshot | Legacy loads through migrateHomeJourneys and normalizes to home-v3; existing smoke-23d covers ore in Pip's custody. |
| 23d | version 1, layout home-v2; legacy-23d.json actual/boundary | Legacy normalizes to home-v3; smoke-23e checks old floor cells, boundary relocation, doors, ore and cargo. |
| 42c/legacy | version 1, home-v3 | Legacy stays legacy; cannot be imported into home-v4. |
| 42c/modular | version 1, home-v4; restoration state required; older food/pipCommissioned can be absent | Same-layout restore supplies domestic food defaults and derives robot commission state from restored bay if field absent. |
| 42d/modular | version 1, home-v4; restoration and food snapshots | Same-layout restore checks locks, geometry, ownership, inventory and routes; no cross-layout conversion. |
| 42e recovery | same version/layout, food.meals with own state | 42d DomesticFood.restore rejects own meals property; stable/experimental recovery uses different storage namespace. Version/layout alone cannot distinguish these saves. |

Source: src/sim/session.ts snapshot/restore/applySnapshot, homeMigration.ts, saveSlot.ts, domesticFood.ts; recovered 42e at b4b6d39b8fcf6405b69130b47c94646b3599dcac. Existing smoke-42d covers missing food and pipCommissioned defaults, carried harvest roundtrip and meals rejection. These are source observations, not fresh test results.

### Field inventory and preservation

| Snapshot field | Required preservation / validation |
| --- | --- |
| version, layout | Envelope version 1 is not a release version. Detect meals before conversion. Retain source layout separately in migration report. Never infer missing format from filename. |
| production.stock | ironOre, ironBar, optional scrap (missing = 0); totals include reservations but exclude material already withdrawn. No new starter allocation. |
| production.orders | IDs, recipe/station IDs, status and progressSeconds; reconstruct reservations from reserved state; carrying-ore/bar and smelting/ready-output are physical custody, not inventory. |
| construction | orders, nextId, completed blueprints and inspection; retain stable build-N IDs, kind, placement (x/y/rotation/mirrored), carrying/building and progress; rebuild reservations from ordering. |
| restoration | locked room IDs, orders (roomId/progress/collected), recoveredScrap, pipCommissioned; reconstruct uncollected reservation from recipe and preserve paid material/work. |
| director | orders, activeJob, pausedBackground, activeTransport, lastMaintenance, nextId, computerLevel, minuteOfDay, elapsed, lastPhase, family, automatic indices, garden and retry state; retain ID/priority/progress and schedule. |
| callum, ellie.travel, pip.travel | position, stepEnd, progress, facing, leg, order destination tiles and ID. Ellie goalId; Pip enabled/task/idle/patrol/retry. Preserve identity, responsibility and custody. |
| transportPolicy, transportAssignments, nextProductionId | Keep explicit assignments keyed to real pending production IDs; only older missing policy may derive from pip.enabled. No transfer of a loaded unit. |
| systems, exploration | Ship systems (including universe if present), position/velocity, course, solar/radar/collector and damage/repair state; retain sector objects, remaining deposits and discovery flags, coffinFound, wreckSalvaged, mining/target/time. Older missing fields follow existing legacy defaults only. |
| doors | Stable ID and open state; validate against mapped endpoints, passage rules, locks and occupied edges. New doors require explicit proposed mapping policy, not guessed from array index. |
| food | tomatoes/cultured/carrying/enabled/progress; carry is one tomato outside fridge. 42e adds meals.day, served, order, retryAt, bonuses, consumed; held portions and in-progress meals remain outside available stock. |

Inventory.snapshot stores totals only; Inventory.restore clears reservations. ProductionOrders.restore, RoomRestoration.restore and BuildQueue.restore reconstruct them in that order. Compare the reconstructed ledger by owner/material/quantity, not just the serialized totals. BuildQueue.restoreGeometry replays completed modules before session door/actor validation. No raw save edits should bypass these checks.

## Proposed migration transaction (not implemented)

1. Require explicit import/conversion into a separate target slot, never autosave an imported legacy file over either existing slot. Preserve original bytes and SHA-256; inspect source in a fresh matching session, normalize v1/v2 using existing migrateHomeJourneys, then export detached home-v3 state. Fail if any source field is unrepresentable or unknown; report format, offending path and remediation without changing a live session.
2. Match known rooms by stable IDs: engine, cockpit, storage, smelter, cabin, kitchen and workshop. workshop is the Workstation ID on modular home; makerLab is additional workshop/Construction PC capability. Map an existing capability by its actual station/equipment ID, not name. Preserve installed legacy furnace, storage, construction, robot and upgrades; do not use nine-lock new-game defaults to downgrade them. Decide explicit lock mapping for additional rooms, robotBay/makerLab, and already recovered scrap. No invented resources or restoration rewards; review with #7.
3. Replay completed blueprints in saved order with planConstruction against target geometry. Use #18 hatch adapter and explicit old-to-new attachment mapping. Keep module-build-N IDs and relative rotation/mirror where possible. Validate occupied footprints, routes, solar exterior and all existing stations; retain construction order and inspection references. If no legal position exists, return a placement conflict with the old blueprint and candidate attachments. Do not remove a module, auto-buy it again or silently move it across the ship.
4. Map actor locations and destinations by semantic room/station and local walkable offset. First reserve unchanged valid positions/edges; then deterministically match remaining points (room-local distance, y, x, stable actor ID for ties). Validate distinct human reservations, valid movement edges, open doors and routes to source/destination. Preserve a valid edge and fractional progress when its mapped endpoints are adjacent and legal. If an actor carries material, preserve its exact task and cargo; a new geometric position is allowed only as an explicitly reviewed mapping, never as delivery. If no custody-preserving placement exists (including closed hatch or inaccessible loaded route), reject and keep the original playable. Reset only invalid movement interpolation if permitted; never reset job work progress.
5. Preserve all serialized order IDs and counters, completed outputs, clock/family state, world depletion, equipment and food. Build the target only on a detached snapshot, call target restore and validate reconstructed reservations, actor ownership, geometry, doors, stock/cargo, and unique findings. Run two identical conversions and compare canonical snapshots. Check that no target-only defaults create a duplicate reward, item or completed work.
6. Stage candidate in its own checkpoint after validation, under the correct writer lock. Retain original file and prior destination checkpoint; don't overwrite either on invalid input, quota failure, lock denial or rollback. Verify target reload on real HTTP(S) origin before accepting. Report mapping decisions separately. Stable and experimental slots never share writer locks or silently promote meal state. Use same transaction and error codes in Vue and offline adapters.

### Conservation and failure criteria

- For each material compare available + reserved = total, plus physical cargo, machine input/output and already installed/consumed resources according to order stage. Compare ore-to-bar stage explicitly; no fabricated refund or completion. Build and restoration reservations must not compete for the same item.
- Every pending order appears exactly once in its owning subsystem; active/manual or carried ownership is unique. Completed IDs and counters never move backwards. A restored room cannot both be locked and have a completed restore; commissioned Pip cannot belong to a locked robot bay.
- Preserve discoveries, ore depletion, fridge capacity and held meals. An already recovered coffin or 5-scrap reward cannot be awarded a second time. Meal bonuses only follow actual consumed portions. No migration tick advances time or work.
- Report failures using proposed categories FORMAT, SOURCE_INVALID, GEOMETRY_CONFLICT, ROUTE_CONFLICT, OWNERSHIP_CONFLICT, LEDGER_CONFLICT, DESTINATION_LOCKED, WRITE_FAILED. Actual current code throws existing Error messages; do not imply these new categories exist.

## Fixtures and acceptance

[migration-cases.json](../../qa/phase4/migration-cases.json) is a declarative scenario corpus, not portable save files. Historical seeds are immutable committed fixtures; generated seeds are reproducible model snapshots as described in the cases. Operations use JSON Pointer paths for explicit mutations; "remove" is deletion, "replace" changes a present path, "add" adds an absent member. Apply to a detached copy, record input, and invoke the real restore method. The expected strings distinguish current same-layout validation from proposed cross-layout behavior. Synthetic scenario setup can use isolated test stock when testing validators, never in production gameplay or the early-economy acceptance route.

For current cases run matching smoke-23d, smoke-23e, smoke-42c, smoke-42d plus new fixture-runner assertions. For future cases, require the new converter and independently inspect geometry, ledger, routes and custody before enabling. Always compare pre/post live snapshot on failure; then repeat save/load and deliver cargo once. Browser #2 must verify real IndexedDB current/previous, journal fallback, two tabs and separate legacy/modular/42e namespaces. No acceptance from mocks alone.

## Outstanding decisions and limitations

- Confirm mapping of legacy installed construction PC, Pip and door IDs with #18; no automatic placement for overlapping built modules without user review.
- Coordinate persisted pause/meal/transport changes with #8 and #21 before implementing new fields; agree explicit format marker and upgrade/downgrade policy.
- Check source restore edge cases, including candidate fallback (restoreCheckpoint normalizes current and drops previous in its returned in-memory record) and preservation of original bytes across migration. Existing restore is not a cross-slot transaction.
- Strict config read: eslint.config.mjs, .prettierrc.json, package.json, tsconfig.json, .editorconfig, .nvmrc, LLM-ENTRY.md. Original .eslintrc.cjs, .prettierrc.cjs, jsRules.md, vueRules.md, sqlRules.md and O365DataObject.md were absent from the audited tree.
- No Node 24/dependency checkout or real browser available in this session. Fixture JSON syntax and historical selectors checked via connector data; runtime, format, lint, typecheck, Vitest and browser not executed. No production source or build changed. Issue remains open.
