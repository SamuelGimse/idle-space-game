# Upgrade and construction benefits

Owner request: explain what every upgrade improves and what new rooms, machines and materials are for. Publication from this chat remains paused.

Source base: `925037d20d29cb01a89b0418416131879da7a579`. The subsequent `d5401ce` publication changes no `src/` files. This delivery retains the other chat's lighting, flight, magnetic collection and GPU sky work.

## Delivered

- Local installations, equipment overview, furnaces, probes, cannon pair and collector show current → next values before ordering. Milestones show extra batch/payload capacity and newly unlocked smelting recipes. Power increases are visible alongside improvements. Infinite compact collector storage is not presented as a finite-capacity upgrade.
- Industrial machine cards show the next upgrade's actual effects, graphical material costs, work duration and research requirement even while locked. Replacement recipes such as Furnace II and Survey Radar are also available at the existing machine. Furnace replacements identify additional supported products.
- Blueprints explain their use and show supported fittings/products. Industrial rooms explicitly describe a shell with separately constructed equipment. Room inspection uses the same preview, including before restoration.
- Machine recipes show capabilities and research-gated products. Material inspection shows downstream recipes, construction use and repairs, including the humanoid's servo/core requirements. Construction uses are grouped to keep material details compact.
- Details defer sprite creation until opened. The initial 42 industrial room thumbnails remain 42 images rather than instantiating every possible fitting/product. Desktop and 390-pixel layouts were inspected.

## Source ownership

- `src/content/upgradeBenefits.ts`, `machinePerformance.ts`, `buildBenefits.ts`: effect and capability read models. Industrial tuning and installation ranks are shared with runtime instead of duplicating catalogue display ratings as simulated values.
- `src/sim/industry.ts`: uses shared, unchanged tuning formulas. `session.ts`: adds preview fields to UI readouts; no saved-state fields. `physicalMining.ts`: next collector stats retain installed collector bonuses. `universe.ts`: exports the existing radar ranges. `buildQueue.ts`: exposes section kind for inspection.
- `src/ui/UpgradePreview.vue`, `CapabilityPreview.vue`: reusable compact views. Consumers: UpgradeActions, EquipmentProgress, EquipmentOverview, GunRack, DeckView, BuildQueuePanel, IndustryPanel and InventoryGrid.
- `tests/upgrade-benefits.test.ts`, `qa/phase4/browser-upgrade-benefits.py`: regression coverage for values, milestone unlocks, resource uses, lazy graphics, locked replacements and responsive layout.

## Validation

- `npm run verify`: formatting, zero-warning lint, TypeScript/Vue, 453 tests in 67 files, production build and all thirteen configured simulation smoke suites.
- `python qa/phase4/browser-upgrade-benefits.py`: passed on the production HTML; blueprint fittings/products, equipment deltas, graphical costs, locked Survey Radar, Furnace II's additional recipes, material uses and 390-pixel containment.
- `python qa/phase4/browser-industry.py`: passed; crafting, research, portable saves, idle Auto without Work slots, per-tank quantities, original robot art and desktop/mobile containment.
- Published HTML, provenance, existing asset sheets, save formats and the sole planning worklist are not edited by this delivery. Physical-phone acceptance is separate from the browser viewport check.

## Lag investigation

Exploratory isolated Chromium profiles identified Canvas lighting pixel readback and lighting calculations as substantial costs. The old compact release (`39e63bd`) and the source before the flight optimization both spent noticeable sampled CPU time in `getImageData`. Main already contains PR #109's batched lighting, cached magnetic field, fragment culling and capture-selection improvements; no competing renderer rewrite was added here.

Several other automated browser jobs were running during the first samples. Two renderer processes each consumed more than three CPU cores during a two-second process sample. These processes were not terminated. Initial frame-callback medians were roughly 33–50 ms. A later three-scene check, after those jobs ended, measured 16.7 ms callback medians for both the old compact release and current source. The old release's callback p95 was 33.4 ms, compared with 16.8 ms for current source. Callback intervals are **not** rendered game FPS: the renderer has its own paint limit, and source and host load both changed between the exploratory runs.

This establishes costly graphics work and concurrent background load as contributors to investigate, not a complete diagnosis of the owner's particular saved game. No player save or physical device was available in these isolated contexts. Use the existing `qa/phase4/benchmark-flight.py` for controlled flight/fragment comparisons; confirm the owner's affected save/device before claiming the severe lag is fully resolved.

Planning handoff: source/UI acceptance is covered by the checks above; keep this UI change out of Pages until the owner resumes publication. Record the delivery commit from Git in the single worklist, then integrate and test that exact combined artifact when publication is resumed.


## Integrated publication — 14 December 2026

Owner-authorized publication from source `166ac4cf1aab6e894eb50f9545a22423fc2882a4`, accepted head `8e6081a793ae74cccf0a51595c64b9dbbcb47719`, identical source tree `67d817c358b9c3df615f5e33518a7865ea856605`. All eleven source jobs passed in [CI 49322366857](https://github.com/SamuelGimse/idle-space-game/actions/runs/49322366857), including 455 tests. Exact-artifact browser checks passed lighting/preferences and upgrade previews, GPU operation/fallback, previous-active-save continuity, robot endurance, fresh progression, Industry and manual flight. Artifact SHA-256: `c5022d543d11792560a9b80d2456132b35c3803607534ae77e051b1d06b4f908`. The current full-scene renderer and fivefold robot endurance are retained. Publication changes only the compact HTML/provenance, its artifact pin, release notes and these handoffs; other editions and the planning worklist remain unchanged. The planner should record the source/publication commit and live result in the sole worklist.
