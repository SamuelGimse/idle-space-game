# Starter resource balance and comet mining

Initial runtime candidate: `8c66f41236ea0c7a208eca39f3d3472ed921f1eb`, branch
`codex/starter-resource-balance`. Feature commits: `7257fdc` and `41ebafc`.
The candidate includes the quiet-start/work-strip prerequisite `31bce94` and
merges GitHub main `1418a6e` through `e2e304c`, then the published manual-magnet
fix from main `c276b06` through `8c66f4`. Review these dependencies before integration.
Review: [PR #119](https://github.com/SamuelGimse/idle-space-game/pull/119).

## Accepted implementation scope

The owner requested less dependence on iron in the beginning, durable rich
asteroids outside the starting neighbourhood, and mineable comets.

| Starter action | New material cost |
| --- | --- |
| Cargo restoration | Free, with five scrap recovered separately |
| Workshop restoration | Two scrap, after Cargo |
| Pip repair | Three scrap, after Workshop; 60 seconds of physical welding |
| Furnace lining restoration | Two silicates |
| Greenhouse restoration | Two silicates, after Cargo |
| Sheet press / rod machine restoration | Two scrap each |
| Recover a plate / mechanical part at Workshop | Two scrap per component; existing iron recipes remain available |

The first silicate outcrop is chartable from the first iron asteroid. The five
recovered scrap cover Workshop and Pip without requiring smelting. The tested
route to the first finished corridor and hull room uses four iron bars instead
of nine. Construction costs are unchanged.

Rich deposits include copper, titanium, core mineral, prism dust and asteroid
stocks of at least 20. They have two health per unit of stock. Fresh compact
expeditions keep these deposits beyond 12,288 world units from the starting
point. The fixed iron field and copper outcrop are distant destinations. Small
iron, silicates and ice remain accessible. Existing fixed deposit positions,
recorded procedural contacts, depletion and active references are preserved.

Cannons mine every compact comet into eight water-ice fragments and, when
present, one additional frozen seed. Fragments enter the existing magnet,
worker unloading and storage flow. Broken comets leave the collision scene.
Damage, drifting fragments, captured cargo and delivery survive checkpoints;
old seed-only fragments and previously depleted comets keep their contents.
Existing repair orders retain their original reservations and carried materials.

## Changed files

- Economy: `src/content/recipes.ts`, `src/content/restorationCatalog.ts`,
  `src/sim/roomRestoration.ts`.
- Space and mining: `src/sim/universe.ts`, `src/sim/miningCannon.ts`,
  `src/sim/physicalMining.ts`, `src/sim/session.ts`.
- UI: `src/ui/CompactTarget.vue`, `src/ui/DeckView.vue`, `src/ui/useDeckView.ts`.
- Simulation coverage: `tests/comet-mining.test.ts`, `tests/starter-economy.test.ts`,
  `tests/humanoidBot.test.ts`, `tests/materialCost.test.ts`,
  `tests/physicalMining.test.ts`, `tests/robotCharging.test.ts`,
  `tests/robotInstallation.test.ts`, `tests/space-distribution.test.ts`.
- Browser coverage: `qa/phase4/browser-resource-balance.py`,
  `qa/phase4/browser-starter-progression.py`, `.github/workflows/phase4.yml`.
- Specification: `docs/ship-design/COMPACT-STARTER.md`; this handoff.

## Verification

- Node 24.18.1, before the final upstream magnet merge: `npm run verify` passed:
  format, lint, strict Vue/TypeScript,
  489 Vitest tests in 72 files, Vite build and all 88 simulation smoke tests.
- After merging main `c276b06`: format check, lint, strict Vue/TypeScript,
  Vite build and the complete 494-test Vitest suite passed.
- `python qa/phase4/browser-resource-balance.py` passed at 1440×900 and 390×844:
  correct scrap repair cost, comet mining guidance and saved autopilot course,
  without page errors or horizontal overflow.
  It also passed again after the final upstream magnet merge.
- `python qa/phase4/browser-manual-magnet.py` passed after the merge at 390×844
  and 1440×900, collecting eight fragments while moving and preserving custody
  without duplication across reload.
- `python qa/phase4/browser-starter-progression.py` passed from a fresh, empty
  inventory through Workshop/Pip, real EVA cannon repair, iron and silicate
  mining, furnace repair, four smelting jobs, three plates, a corridor and a
  completed hull room. No resources were injected. The ending portable save
  records both completed construction sites and the commissioned Pip.
- Additional direct checks confirmed that old queued furnace repairs reserve
  three scrap and old Workshop-era Pip repairs reserve three iron bars.

A concurrent verification attempt hit three existing 5-second test timeouts;
the complete isolated `npm run verify` passed with the same limits. An earlier
parallel build encountered a Windows file lock during browser HTTP serving;
the serial build passed. No test limits or project rules were relaxed.

Technical acceptance: passed. Review, integration, publication and physical-device
acceptance remain separate planning-owner steps.

No published release HTML or approved artwork was changed before the initial handoff.
Browser mobile coverage is viewport/touch emulation; physical-device QA is not claimed.
The planning owner should record this handoff in `Arbeidsplan.md`, review the
candidate and coordinate integration/publication with the quiet-start prerequisite.

## Owner-authorized publication

After the owner requested **Push**, source `f037b1c` merged main `f4f90f1`,
retaining the latest compact panels and radar. Publication updates
`docs/starter-deck.html`, `docs/starter-deck-build.json`, `docs/RELEASES.md`
and the exact artifact pin in `scripts/format.mjs`. Other release entry points
and approved artwork are preserved.

The previous PR-head CI passed nine of eleven jobs. Its two failures were traced
to a campaign survey confined to the old nearby copper radius, and a landscape
room tap hidden behind the current-task HUD. The campaign now surveys farther
through normal flight and radar; the layout test taps a visible Cargo tile.
Both corrected checks passed locally, including genuine progression through
orbital mining, Furnace II, titanium alloy and heat ceramics.

Additional harness changes retain all assertions: compact radar cycling uses a
clearly synthetic two-contact chart without free resources, the work-strip test
uses the current touch-control label and waits for resize, and release checks
accept an explicit artifact path. The long gameplay replay can select Canvas;
automatic WebGL is exercised separately on the exact artifact.

Post-integration checks: format, lint, strict Vue/TypeScript and Vite build passed.
All 494 tests passed with one worker and the unchanged 5-second timeout after a
concurrent default-worker attempt timed out in one simulation test. All 88
configured smoke tests passed. Mobile HUD passed three viewports, quiet
start/work strip passed three, and compact panels passed six. The exact release
passed automatic-renderer resource/comet UI checks at desktop and phone sizes,
plus WebGL drawing/resize, explicit Canvas, unavailable WebGL and context-loss
fallback. Physical-device acceptance remains unclaimed.

The exact staged HTML also passed the full fresh campaign with
`--artifact docs/starter-deck.html --renderer canvas`, with live feedback and
normal saves. An automatic-renderer replay was stopped because software WebGL
made the long replay costly; the automatic-renderer UI and the separate full
GPU ownership/fallback checks passed. This does not claim a complete GPU
gameplay replay or physical-device acceptance.

Artifact source: `f037b1cc00680749d3036323434110555680372b`.
The publication and main merge SHAs are recorded in the PR and final handoff.
Next planning step: record the publication/main SHAs in `Arbeidsplan.md`.
