# Industry audit — implementation and verification handoff

Physical tanks now own their saved contents. Two coolant tanks can hold different quantities, disconnect independently and supply only their own reserved draws. The remaining skill methods affect quality, finite carrying capacity, mining yield, navigation, charging, routing and research. Forty-one archived robots now have individual overhead images; approved Pip remains separate.

This records the owner's implementation request, not a replacement for `Arbeidsplan.md`, human art approval or a stable release. The branch incorporates main through `39e63bd`, including the humanoid walking preview and crafted servo/control-core repairs. Stable HTML, release manifests, approved artwork, original catalogue JSON and save namespaces are unchanged relative to that main.

## Implemented systems

- All 30 original materials retain their stable stock IDs; the seven retained prototype/humanoid additions bring the shared catalogue to 37. The 79 R recipes, 29 T technologies and 19 U refits retain original ingredient quantities, durations and prerequisites. Power uses 15 W/P, preserving the original 4 P / 60 W furnace. Prototype materials remain usable.
- Atomic reservations support multiple ingredients, precision stock and independent carriers. Inputs/output require capacity-limited physical trips; paid station cargo and partial deliveries survive reload. Restoring a dispatched pickup preserves its owner instead of choosing a different job again.
- Independent machines have footprints, access points, levels, damage, queues, targets and power state. Paid refits work while equipment is switched off and preserve that choice. One product per machine can use Auto without a Work slot or belt row. Manual work reclaims uncollected Auto reservations; carried loads remain safe.
- Forty-two room shells share construction, corridor, rotation and relocation systems. Research expands ordinary-room capacity through 12/24/48/96; geometry is bounded at 256. New fittings preserve furniture, service points, the humanoid berth and walking routes.
- Each tank has a substance, 40-unit capacity, quantity and reserved quantity. Reservations record source tank IDs. Fluid output fills connected free capacity; coolant, warp, boost and fusion use connected unreserved contents. Disconnected/disabled pipes stop flow. Legacy totals are distributed into existing tanks once; excess remains unallocated. Invalid compartment totals are rejected atomically.
- Mounted panels, batteries, engines, reactors, radar and computers have individual effects. Thrust reserves and warp charge persist. Fuel cells arrive physically before generation. Exterior construction/refits use paid preparation, EVA, tether and return; extra airlocks reuse pressure-cycle machinery.
- Mounts have independent targets and filters. Beams, pulse weapons, heat, coolant, collectors and fragments use physical custody. Planetary, deep, gas and stellar sources have distinct requirements. Geological analysis allows Deep Rig to access finite deep planetary stock independently of the native magnet level; that access is validated and saved.
- Manufactured haulers/operators and Mining, Salvage, Combined and Survey Drones have independent actors/missions, charge, processor claims, cargo and checkpoints. The humanoid remains a separate service robot. Older industry saves with machinery on its newly introduced berth retain that machinery and assign the newcomer a saved safe floor position.
- Finds retain identity, source, rarity, quality, history, drawbacks, restoration and refits. One original robot cannot also become a duplicate body, museum item or Echo donor. Museum contents are physical; Echo is unique, reversible and rejects chains. Unique finds cannot enter bulk recycling.
- Growing beds have independent saved growth and physical harvest/fridge delivery. Furniture supplies leisure and safe Ellie visits. Ellie never accepts industrial work or cargo.

## Skills

Engineering is retained; eight other domains have saved, freely changeable branches at levels 3/8/15. Suitable robots inherit methods, without another copy of Callum's numerical bonuses. Component precision is part of shared stock and is rolled once by the actual manufacturer. A robot delivering ingredients does not remove the human crafter's bonus; autonomous processing does not receive it.

| Domain | Base bonus limit | Implemented methods |
| --- | --- | --- |
| Engineering | 30% build speed | Hull/passages versus equipment; matching jobs and staged sign-off. |
| Mechanics | 35% repair speed | Stalled equipment first, 50%/75% partial-repair operation; worn and nearby service work. |
| Crafting | 20 percentage points of precision chance | Best suitable stock, quality-preserving refits and precision reservations; recovered parts and approved recycler substitutions. |
| Piloting | 20% turn speed, 15% energy saving | Scan-side approach, mass-sensitive braking and drifting-target stand-off; alternate routes, charging stops and sunlight. |
| Mining | 25% yield | Needed layers/larger deposits versus rare traces. Fractional yield persists; raw extracted units remain the XP basis. |
| Exploration | 40% relative discovery chance | Weak signals, independent-source/echo classification and cross-correlation; data-first wrecks, equipment traces and original links. |
| Robotics | 25% calibrated consumption saving | Charger travel/waiting, staggered charging and charged replacements; matching tools, grouped work and handover. |
| Logistics | 50% carrying capacity, 20% loaded speed | Same-room loads, return output and nearby cargo exchange; reachable routes, related destinations and traffic/door distribution. |
| Research | 30% research speed | Known related fields, reused measurements and separate labs; unknown originals, common origins and open questions. |

The methods adapt the proposal to the existing rooms, queues, flight and surveys. This is not a literal port of the old 9×9 prototype. Proposed player studies and optional lore experiments are not automated acceptance evidence.

## Graphics and scale

Rejected frontal illustrations are not runtime assets. Replacement views show dominant floors/top surfaces, narrow fronts and square deck axes. Coverage includes 42 rooms, 64 equipment/tier images, 24 material icons, five computer levels, furniture/relics, twelve robot roles and 41 distinct archived originals. World actors and thumbnails share typed crop metadata. Empty assembly berths prevent duplicate stationary robots.

All six industry PNGs contain alpha transparency. Approved Callum, Ellie and Pip artwork is preserved. The integrated images are candidates; decoding, coverage and alpha checks do not certify human acceptance of every pixel. Exact prompts/dimensions are in [the asset README](../src/assets/industry/README.md).

The renderer shades occupied regions and renders distant large-ship overviews at displayed resolution. Close views retain native resolution. Sharing identical atlas imports between Vue and the renderer reduced the single-file build from about 41.7 MB to 23.8 MB without changing image pixels.

## Verification evidence

Core implementation: `cf606ee59eee2e2c223694164ad9297dd6446a2e`; late save/debris repairs: `c5d8a732035e3690311de058d08183f93fecd786`. QA follow-up `aaf92715f9798354acafa0adf019759586c0b394` creates the benchmark output directory and avoids redundant full-save polling in the unchanged five-second propulsion test. These were pushed and exact remote SHAs verified. The final candidate also integrates main through `39e63bd`. [Draft PR #107](https://github.com/SamuelGimse/idle-space-game/pull/107) contains the full diff.

| Check | Actual local result |
| --- | --- |
| Node 24 `npm run verify` | PASS: format, zero-warning lint, Vue/TypeScript, 440 tests / 65 files after integrating the latest humanoid source, Vite and 13 smoke suites / 88 assertions. Repeated successfully after the QA follow-up and after the final humanoid integration. |
| Industry browser | PASS: all 42 overhead room crops, distinct original robots, individual tank contents, craft/research, portable saves, 390 px layout and native Auto Glass at 0/3 Work slots. |
| Fresh compact browser | PASS: zero-stock Svale, EVA checkpoint, mining, smelting, Workshop, Pip, corridor and hull room. |
| Campaign `--mid` | PASS from that genuine browser checkpoint: physical lab and T01/T03/T04/T06/T07/T09/T08, solar EVA installation, planetary travel, Mining Rig, Furnace II, Titanium Alloy and Heat Ceramic. |
| Campaign `--deep` | PASS: T15, paid Deep Rig refit, geological analysis, physical Core Mineral and T16. |
| Campaign `--fluids` | PASS: real Refinery, two tanks, paid pipe routing and three coolant batches; individual contents 2/4 and shared stock 6, including reload. No injected stock, XP, technology or discovery. Phase reports retain input SHA-256 and checkpoints. |
| Factory day | PASS: 48 ordinary rooms, 44 corridors, 2,328 floor tiles, 58 machines, five robots and 820 W generation. Full 1,440-second game day with eleven reloads completes repair/analysis alongside Auto. Latest local run was about 278 s under concurrent QA. |
| Clean-directory benchmark | PASS from a separate empty temporary working directory; creates its own output/fixture directory. |
| Browser factory scale | PASS: 180-frame measurements, real portable import and touch catalogue. Desktop overview p50 16.7 / p95 33.3 ms; detail p95 16.8 ms; 390 px overview/catalogue p95 about 16.8 ms. Cold load about 2.5 s. These are headless host measurements, not physical-phone guarantees. |
| Humanoid browser | PASS again on the integrated build at 1440/390 px: damaged chassis, titanium gate, crafted servo motors/control core, physical welding, reload, processor activation, maintenance and old-save import. |
| HTTP persistence browser | PASS: IndexedDB recovery, day-later reopen, aborted backup, single writer, clean-profile portable save, atomic rejection and equal state after 30 minutes foreground/background. |
| Offline build/mining and 42c | PASS with the freshly generated standalone: restoration, flight, extraction, physical delivery, persistence and networking-disabled modular startup. |
| Touch | PASS: Chromium two-finger events, no accidental selection and the next tap. |

The added GitHub Industry job repeats factory/day, rendered scale, Industry UI, fresh browser, orbital/deep/fluid progression and humanoid checks, retaining evidence as artifacts. All ten jobs passed in [run 49119655771](https://github.com/SamuelGimse/idle-space-game/actions/runs/49119655771); the final integration is checked again on the PR head.

A guided continuation of that genuine fresh save reached physical gas/plasma collection, fission fueling, Prism Optics/Furnace III, two decoded independent pulse origins, Warp Navigation, a paid Warp Drive and an actual mapped jump consuming exactly two coolant. Physical EVA then recovered an original robot, a second original and a Legendary tool. Paid Machine Memory/Echo Transfer research and Echo Cradle construction led to restored originals, saved binding and saved reversal. No stock, XP, technology or discovery was injected. The guide uses generated map coordinates and deterministic loot-source selection; this is not a blind exploration or balance study. Repeatable commands are in `qa/phase4/campaign-industry-guided.mjs` (`--stellar`, `--warp`, `--echo`), with input hashes and separate phase checkpoints/reports.

This longer playthrough found and repaired four real defects: completed physical reactor-cell delivery recorded invalid save progress; a closed door invalidated a pipe routed through its threshold; returning to a scattered depleted field could leave the last fragments outside magnet range; and the latest main added two SVG imports which the standalone bundler did not yet embed. Regression tests cover refuel migration without duplicate fuel, closed-door pipe reload and debris-course reload. Industry UI/mining browser checks passed again after the runtime fixes. The standalone bundler now embeds SVG image modules, and the networking-disabled starter test was repeated.

## Planning handoff

Changes cover content, shared inventory/production/tanks, industry/fleets/drones, flight/universe/migration, rendering, Vue catalogue/skills/inventory, new PNGs/prompts, regressions and repeatable QA/CI. The PR diff is the exact file list. `Arbeidsplan.md` remains the sole worklist; the planning owner should reconcile this evidence there and decide release promotion.

The owner explicitly authorized publication on 13 December 2026. PR #107 was merged as `598c1057a85bc4ef06f1a6459ad18575920b363b`; all ten CI jobs passed for its identical source tree at `45beda0b86fe3547be0b86929a3cab2137b08922`. The exact compact release artifact and provenance are pinned in [the build metadata](starter-deck-build.json). Existing compact saves keep their namespace. Physical touch-device studies and extended balance play are not claimed by automated publication checks.


## Furnace follow-up — 13 December 2026

PR #108 fixes the owner-reported missing heat during iron production. Each furnace now emits only while its own smelting job has allocated power; pause, damage and disabled machinery use the existing allocation rules. Independent Furnace I/II/III also show heat in the ship renderer and machine console. Approved static graphics remain unchanged.

Compact manual iron and idle Auto select catalogue recipe R06: one ore to one bar, 10 seconds at base speed and 60 W. Paid legacy `smeltIron` batches keep their original 12 seconds; saved legacy Auto settings select R06 for later batches. Native batch/speed upgrades, portable reload and smelting before Workshop restoration are preserved.

Changed source groups: recipe identity and compatibility; production/session power, state, batch validation and dispatch; renderer/preview; Furnace, Industry and production Vue consoles; five simulation regressions and the furnace/fresh-starter browser checks in CI. The PR diff records the exact file list. `Arbeidsplan.md` remains unchanged.

Local acceptance: `npm run verify` passed all 445 tests in 66 files, all thirteen simulation smoke suites (88 assertions), formatting, lint, types and build. Chromium measured actual emitted pixels on the native furnace and all three independent tiers, with paused/unpowered comparisons and single manual/Auto iron choices. Independent tier II/III visual fixtures seed the machine tier; they do not claim paid tier progression. A fresh no-resource starter run passed Svale EVA/save-load, mining, canonical smelting, Workshop, Pip and hull-room construction. The exact compact publication file also passed furnace, Industry, older-save migration and fresh-starter browsers. All ten source CI jobs passed in run `49139965741`. PR #108 was merged as `ccc4ed1192cbedbb4552bffe21c78831c89e3222`, whose Git tree exactly matches the tested candidate.

Accepted source: `2db07de55c0de0f7fe9fcf495d129eb0da24523a`. The final source commit, CI and artifact hashes are recorded in `starter-deck-build.json`. Next step for the planning owner: reconcile this bounded follow-up with the sole worklist. Physical-device checks and extended balance play are not claimed.
