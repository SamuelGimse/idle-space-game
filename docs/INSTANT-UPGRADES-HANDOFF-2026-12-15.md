# Instant upgrades and direct research — 15 December 2026

Implementation: `ecda8fe5289282897c1ecb08df17c976b9ee18b9`, branch
`codex/instant-upgrades-dock`, based on verified main
`9254208c8d33e113f737679d745861ee9ca6fe15`. This is a handoff to the owner of
`Arbeidsplan.md`, not a competing worklist.

Final runtime source: `80251ddd7eacff330164f33448c3212ce8ee269c`. Main
`3990b398eddb2bac49b5f9ae18b1885d1aceb9d2` is integrated, preserving the larger
magnet range and Callum's all-eleven-skills overview. Publication-only main
`38ac58129dbba946b0561d2bd35f388908147634` is also integrated via
`78fff50ed88308568d7d803e24ead22dc29efad9`; source, test and build configuration
diffs against the tested runtime are empty. Its published artifact and pin are
retained. Review: [PR #126](https://github.com/SamuelGimse/idle-space-game/pull/126).

## Result

The compact bottom row is **Radar / Upgrades / Research / Skills / Menu**.
The fixed Enter/Exit manual control and speedometer sit above that row during
flight. All five navigation targets retain at least 44×44 px at tested phone
sizes. In narrow landscape the dock centres in the remaining space beside the
optional persistent work queue.

Upgrades collects built-in equipment, installed industrial machines, Pip's
processor and builder tool, extraction refits, and restored finds including
robots. A purchase validates the current cost, unlocks, level and relevant
operational guards, consumes available materials once and applies the upgrade
immediately. It does not require a free queue slot or a worker journey. The
existing production ledger stores completed receipts; time and work XP are not
invented. Research, construction and fuel production retain their work flows.
The native PC capacity upgrade appears once, avoiding duplicate purchases through
the same queue-capacity effect.

The owner's Frame example was caused by `Industry.sync()` automatically marking
Workshop Methods (T01) researched when Workshop was restored. That shortcut is
removed. Frame/Circuit manual and Auto production require learned T01. A queued
research order is insufficient; the actual research work must complete. The
direct Research panel has readable rows and a selected action above the list.

Compatibility: existing saves keep all recorded knowledge, including T01 granted
by earlier builds. Old paid upgrade jobs retain reservations, carried materials
and progress; the new purchase path blocks a duplicate upgrade until those jobs
finish. No reset or save namespace change is used.

## Changed files

- `src/sim/production.ts`, `session.ts`, `industry.ts`, `miningCannon.ts` and
  `physicalMining.ts`: immediate paid upgrades and completed receipts; remove the
  automatic T01 grant while preserving stored knowledge.
- `src/sim/upgradeCatalog.ts`: shared read-only catalogue and existing session
  actions for buying each upgrade type.
- `src/content/recipes.ts`, `equipmentReplacements.ts` and
  `machinePerformance.ts`: classify improvements separately from research,
  crafting and new construction; reuse replacement-family data without a new
  import cycle.
- `src/ui/UpgradePanel.vue`, `ShipMenu.vue`, `DeckView.vue`, `useDeckView.ts`,
  `deckView.css` and `IndustryPanel.vue`: five-button dock, direct panels,
  readable research and immediate-upgrade readouts.
- `tests/instant-upgrades.test.ts`: payment, queue independence, worker/time,
  precision refund, reload, paid legacy jobs and real research/Auto gating.
- Existing `basic-propulsion`, `robotInstallation`, `industry`,
  `industry-expansion` and `machine-automation` tests: immediate-install
  expectations and explicit researched fixtures. Assertions about real
  production, transport, ownership, saves and construction are retained.
- `qa/phase4/browser-upgrade-dock.py`, `browser-minimal-flight.py`,
  `browser-machine-auto.py` and `.github/workflows/phase4.yml`: real browser
  coverage and CI integration; researched Auto fixtures no longer depend on an
  automatic unlock.
- `docs/ship-design/COMPACT-STARTER.md`: current controls and compatibility.

## Actual validation

- `CI=true npm run verify` on the integrated main source: **547 tests in 78 files**, **88 smoke tests across
  all 13 configured suites**, format, lint, Vue/TypeScript and Vite build passed
  with unchanged default timeouts.
- After final native-PC deduplication, the upgrade/benefit subset passed
  **20 tests**, and the final build and five-viewport dock/research suite passed
  again. Final full format, lint and typecheck also passed before that small
  catalogue change; its files passed targeted format/lint. Earlier full verify
  passed 546 tests before main's additional magnet regression was integrated.
- `npm run build:offline` passed with the shared modules.
- `browser-upgrade-dock.py` passed at **320×568, 390×844, 568×320, 844×390 and
  1440×900**. It checks five accessible targets, real instant purchase at frozen
  simulation time, exact payment, unchanged worker, save exports, actual research
  completion, blocked/unlocked Frame crafting, reload, and dock clearance beside
  a pinned landscape work queue. After integration it also checks that Skills
  opens all eleven skill cards at every viewport size.
- `browser-minimal-flight.py` passed at four usual compact viewports, including
  targets, Settings, portable saves, m/s and identical Enter/Exit control size.
- `browser-machine-auto.py` passed all four sizes: furnace/crafting Auto,
  physical output, save/load and Off.
- `browser-station-work.py` passed all three physical stations at all four
  sizes, actual task/research ordering, selected actions, costs, shortages and
  Workshop shortcuts.

Logs and screenshots are local under `qa-output/upgrade-*`. Browser coverage is
desktop Chromium with touch/mobile emulation; physical phones and iOS are not
tested. CI on the pushed PR remains an independent result.

## Acceptance and next step

Requested source behavior and local checks pass. The branch is ready for owner
review and acceptance. Main and the immutable published HTML editions remain
unchanged by this implementation. After acceptance, merge this exact source and
build the compact release from current main, preserving the normal save
namespace, other releases and their immutable pins.
