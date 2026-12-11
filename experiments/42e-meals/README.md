# Idle Space Game — 42e meal patch (experimental)

## Base and scope

Base: `game42d.html`, listed in the Idle Space Game library on 11 December 2026 at 16:35 CET. Plan: `plan42d.md`, active Phase 4, 42e. The 42d report describes 91 passed core tests and browser checks for the old build, not this patch.

This package is a **separate offline HTML patch**, not a replacement for the TypeScript/Vue repository. The actual ZIP was listed but unavailable for raw-byte transfer. The import-map modules were readable, so the patch uses exact original source anchors from the five observed bundled JavaScript modules. The repeated remote anchor-validation requests failed. The complete original HTML has not been patched or executed in this environment. No release, repository commit or Library replacement was performed.

## Apply locally

1. Extract this package beside the original `game42d.html`.
2. Run `node apply.mjs game42d.html game42e-meals.html` (Node 22+; project target remains Node 24).
3. Open the newly generated HTML. Keep 42d and export a separate save before using the experiment. The experiment uses the existing save slot, so test in a separate browser profile or with a copied save.

The installer refuses to overwrite the original or any existing output file. Each source anchor must appear exactly once. Missing/duplicate anchors abort the patch before writing any output.

## Implemented in the patch

- New `DomesticMeals` state machine. Three scheduled meal windows; no hunger meter, penalty or food-related death.
- The director suspends/resumes existing work using the existing job suspension mechanism. It does not interrupt an active transport, carried cargo, tomato delivery, manual flight, sleep or scheduled family activity.
- Callum collects portions at actual reachable food stations and travels to his dining-chair approach. Ellie uses her separate stool approach. A portion is served only after actual arrival and five seconds of eating time. Tomatoes take priority over reachable cultured portions.
- A single available portion goes to Ellie first; Callum may eat later in the same window. At most one serving per recipient per meal window/day.
- Food held for a meal retains return capacity in its original storage. Consumption is recorded once and only after completion. Cancellation restores held portions to storage. Return transport is abstracted rather than physically animated.
- Food snapshots include meal progress, held portions, consumption history and bonus expiry. Old 42d snapshots default to no meal history. Legacy food model remains inactive.
- Food panel includes meal status, held portions, consumption counters and current bonus percentages.
- No new assets, dependencies, room geometry, storage types or technology recipes.

## Provisional balance decisions

| Item | Value |
| --- | --- |
| Breakfast | 07:00–09:00 |
| Lunch | 11:00–12:30 |
| Dinner | 16:00–17:30 |
| Consumption time | 5 simulation seconds |
| Garden food bonus | +10% |
| Cultured food bonus | +5% |
| Bonus duration | 60 in-game minutes |

Callum's bonus affects manual, maintenance and harvest job progress (excluding family-effect jobs); it does not accelerate industrial machines. Ellie's bonus lengthens her normal activity interval. The bonus is replaced on the next completed meal, not stacked. Debug clock changes do not reset daily consumption counters; normal elapsed simulation time defines days. Meals can suspend manual work without cargo, just as existing family activities can. These are test-balance choices, not confirmed design values.

## Verification performed

`node --test test-*.mjs`: **13 passed, 0 failed** (10 new meal unit tests using mock journeys, 3 patch tests using a synthetic import map).

`node --check domesticMeals.mjs`, `node --check apply.mjs`: passed with Node 22.16.0.

Not verified: applying all anchors to the original 42d file, real browser play, actual actor traffic/routing, complete 42d regression suite, IndexedDB, TypeScript integration, Vue adapter, Vite, ESLint and Prettier. The original project rules were not accessible; lint compliance cannot be established. The prior 42d report already documents missing named project rule files and a blocked `npm run verify`.

## Remaining acceptance requirements for 42e

1. Import original `project42d.zip` and project configuration into the coding environment. Port the change into existing typed source modules and both adapters; do not treat the compiled patch as source-of-truth.
2. Verify the complete existing regression suite, and test new schedules, cargo interruptions, blocked doors, automatic work resumption, food capacity, and save/load with real actors.
3. Implement approved sitting/eating sprite states, actual seat anchors and carried plate visuals. The present patch only reaches existing approach points; it does not render the characters sitting or eating.
4. Implement remaining individual and family activities and complete hull/interior graphics. Preserve accepted character design and the modular ship.
5. Proceed with 43–43c physical mining, wreck/EVA and probe expedition systems after phase 4 acceptance.
