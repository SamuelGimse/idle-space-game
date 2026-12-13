# Industry audit implementation — coding handoff

The supplied [audit](design/INDUSTRY-AUDIT-2026-12-13.md) described missing production chains, machine instances, fleet behavior and expansion. This branch connects that content to the existing simulation and replaces the wide Industry action lists with a compact graphical catalogue. Each compatible machine can keep one product on Auto: glass, for example, is serviced only when Work is empty and occupies no Work slot.

This is implementation evidence for the planning owner, not a replacement for `Arbeidsplan.md`. The branch integrates main through `e8dad14` (the revision-5 expansion passages). Existing approved artwork, stable HTML, release manifests, original catalogue JSON and the save namespace remain intact relative to that main. The owner's later implementation requests authorize the audit work; they do not make every historical design proposal a release requirement or grant human art acceptance.

## Implemented behavior

- The original 30-material catalogue maps to 35 stable stock IDs. All 79 R recipes, 29 T technologies and 19 U refits use the shared inventory, real station work and saved prerequisites. Original ingredient quantities and times are retained. Catalogue power is converted at 15 W/P, preserving the original 4 P / 60 W furnace.
- Atomic multi-material reservations, per-worker solid custody, fluid reservations at connected inlets and independent machine queues prevent duplicate consumption. Auto has one saved product per compatible machine, no Work slot and no belt row. Manual work reclaims uncollected Auto reservations; already carried loads finish safely. Paid output can supply a waiting manual dependency. The native furnace console also offers the selector.
- Forty-two additional room shells have fitting recommendations and dedicated overhead catalogue images. Footprints, access, rotation, paid relocation, collisions and service points use the existing topology. Capacity grows with research (12/24/48/96); the geometry ceiling is 256. Compact ships can grow farther east and south, while the fixed render origin still bounds negative placement.
- Mounted panels, batteries, engines, fueled generation, radar range and computer capacity have real effects. Drive reactors hold an independently saved thrust reserve. Boost engines require connected fuel and consume it during useful thrust. Mounted installation/refit/repair finishes through physical EVA after internal preparation. Additional paid airlock chambers use the same suit, pressure-cycle, tether and return machinery.
- Continuous mining beams deal fractional damage without projectiles; pulse weapons and beams use saved heat, passive cooling and optional connected coolant. Mounts have individual targets and material filters. Selective collectors retain physical fragment custody and shared receiver delivery.
- Planetary rigs consume finite source stock, Deep Rig requires geological survey, gas scoops require giant planets, and stellar collection needs proximity, heat protection and a tank. Separate sources gate core/prism research. Physical pipe routes survive reload and stop flow when disconnected or disabled. Fission cells arrive as physical cargo before generation starts; fusion uses fluid feed.
- Manufactured haulers, builders, repair/research/universal operators and restored originals have independent actors, charge, processor slots and work claims. Additional Mining, Salvage, Combined and Survey Drones have separate missions, docks, cargo, target claims and checkpoints. Recall does not grant unfinished survey data. Original Pip and the starter drone retain their existing behavior.
- Forty-two archived robot identities preserve their serial, name, origin and role. Restoring a selected robot commissions that exact original; it cannot also become a museum object, duplicate body or Echo source. Unique finds retain source, rarity, quality, age, history, appearance, drawback, restoration and refits. Museum cases show their individual contents. Echo binding reserves one original effect, rejects duplicate use and chains, survives reload and can be reversed.
- Existing Engineering progression is preserved. Eight other original skill domains have saved branch choices at levels 3/8/15, with implemented job/target preferences, partial-repair restart, calibration, charger selection, quality and discovery bonuses. Farming, Piloting and Alien Research from main remain integrated. This is not a claim of exact implementation of every advanced perk in the original proposal: ordinary component quality, mining yield multiplication, carry-capacity bonuses and alternate navigation route comparison still need separate design/implementation acceptance.
- Paid growing beds have independent saved growth and physical harvest/fridge delivery. Furniture gives Callum leisure destinations and Ellie safe home visits with her own walking route. Her whitelist excludes industrial stations and she never accepts production cargo or work orders.

## Graphics and the perspective correction

The owner rejected frontal room art. Runtime now uses replacement `v2` room, machine, computer and robot atlases viewed from above, with dominant floors/top surfaces and narrow visible fronts. Square floor axes match the existing deck. New materials use raster icons. World fixtures and the Vue catalogue share typed cropping descriptors and nearest-neighbor rendering; incomplete, off and damaged states are applied at runtime. Old rejected room/equipment studies are not runtime assets. Approved Callum, Ellie, Pip and ship artwork are preserved.

The new art contains 42 room views, 64 equipment/tier images, 24 new material icons, five computer levels, furniture, equipment/relics and twelve robot/drone silhouettes. Robot identities share role art. These are candidate assets, not approved native-size pixel exports. Exact generation prompts and dimensions are in [the asset README](../src/assets/industry/README.md). Image loading and sprite coverage tests do not certify every edge pixel or human visual acceptance. The single-file Vite build is about 34.2 MB (24.7 MB gzip), so browser startup and asset sizing remain release concerns.

## Acceptance against the audit

“Implemented” describes the automated evidence below; it does not certify late-game balance or all release gates.

| Area | Implemented evidence | Acceptance still open |
| --- | --- | --- |
| A01 ingredients | Atomic bundle, two cargo owners, shortages, reload, UI costs and physical craft. | Long mixed production queues and balance. |
| A02 machine instances | Concurrent independent furnace recipes, levels, targets, Auto and reload. | Human interaction review of a large factory. |
| A03 expansion | Forty-two shells, repeat rooms, rotated/relocated fittings, access/collision validation, tech capacity and 48-room model benchmark. | Full browser frame-time measurements on large ships. |
| A04 basic chain | Source IDs and original costs for iron/copper/silicate/wreck components; old plate/rod/part retained. | Fresh economy through all new components. |
| A05 research | Physical lab work, prerequisite/discovery graph and mid-research portable saves. | Fresh reachability of every late discovery trigger. |
| A06 power/mounts | Individual generation, batteries, fuel, reactor reserve, thrust, damage, high-speed saves and exterior EVA construction. | Thermal tuning and long flight balance. |
| A07 extraction | Independent targets, beam/pulse damage, heat/coolant, selective collectors and physical fragments. | Human combat/mining tuning; original cannons keep existing shared level controls. |
| A08 recycler | Original scrap/board/parts recipes, advanced components and unique-find protection. | Full fresh recycler economy. |
| A09 advanced sources | Furnace II/III, geological survey, finite planetary stock and actual prism chain. | Source-hunting balance. |
| A10 fluids | Two typed tanks, physical routes, inlet/output reservations, disconnected/off behavior and reload. | Same-substance tanks share one projected fluid ledger; per-tank quantities are not simulated. |
| A11 fleet | Concurrent independent haulers, mine/salvage missions, charge, processor claims, physical cargo and checkpoints. | Long multi-role factories and mission tuning. |
| A12 deep power | Core/prism sources, source-specific gates, giant-planet gas, protected stellar harvesting and physical reactor fuel. | Fresh late-source playthrough. |
| A13 XP/finds | Once-per-source loot/data, productive XP, preserved original robots, physical museum and reversible unique Echo tests. | Exact full original skill-tree parity and human item-balance review. |
| A14 late systems | Tested Furnace III → Prism Glass → Phase Lens → Warp Drive costs; charged safe mapped warp consumes coolant atomically; Echo has reload/exclusivity coverage. | One continuous fresh game reaching these systems. |
| A15 home | Paid furniture, independent gardens, physical food delivery, Callum leisure and safe Ellie home visits. | Human family animation and daily-life review. |
| A16 QA/art/economy | Verification and browser results below, isolated saves, mobile layout, touch events and repeatable 48-room model fixture. | Long-run economy, physical touch hardware, full art review and release promotion. |

## Validation and delivery

Source candidate and actual final command results are recorded below after verification. Browser Industry uses a material-seeded fixture through the public importer; it proves integration, not fresh balance. The fresh compact browser test separately starts with no stock. Generated HTML, screenshots, ledgers and traces are ignored outputs, not stable publications.

- Runtime source candidate: `842e02119012948471fc9329777c20d12ca4f41d`; the handoff commit also extends the room-image browser assertion.
- Draft PR: [#107](https://github.com/SamuelGimse/idle-space-game/pull/107).
- `npm run verify`: PASS: Node 24 formatting, zero-warning lint, Vue/TypeScript, 400/400 tests in 63 files, Vite build and all 13 smoke suites (88/88 assertions).
- `qa/phase4/browser-industry.py`: PASS on this candidate: all 42 distinct room crops decoded from the replacement overhead atlas, images, bounded desktop console, 390 px without horizontal overflow, craft/research, portable saves, native Auto Glass, physical output, 0/3 Work slots and switching Auto off.
- `qa/phase4/browser-starter-progression.py`: PASS: zero-stock start through Svale, EVA checkpoint, physical mining, smelting, Workshop, Pip and a completed hull room.
- `npm run build:offline` and `qa/phase4/browser-mining.py --offline`: PASS; generated standalone performs restoration, autopilot, cannon extraction, physical ore delivery, save/reload and isolated persistence.
- `tests/browser-42c.py`: PASS with the generated file and networking disabled: modular start, locked Build PC, cargo/scrap, Smelter and Work PC.
- `qa/phase4/browser-touch.py`: PASS in Chromium: two-finger pinch, no accidental selection and the following tap. This uses browser touch events, not physical hardware.
- `qa/phase4/browser-vue.py`: PASS: HTTP/IndexedDB recovery, reopening a day later, aborted backup, single writer, clean-profile portable save, atomic rejection and equal full state after 30 minutes in foreground/background.
- `node --experimental-strip-types qa/phase4/benchmark-industry.mjs`: PASS locally: 48 ordinary rooms, 44 corridors, 2,328 floor tiles; placement 912 ms and 60 simulated seconds in 1,602 ms. This is a Node model measurement without browser rendering. Timing varies by host and load.

Changed areas include `src/content` catalogues/art/room fittings/robot identities/skills; shared inventory, production, construction, migration, industry/fleet/drone, universe, flight, EVA and family simulation; renderers; graphical Industry/build/skills/cost UI; candidate PNGs with prompts; simulation/browser regressions and the standalone bundler. The PR diff is the authoritative exact file list. No lint or test assertion was weakened. Four Vitest workers avoid oversubscribing the 12-CPU host; the original five-second timeout remains.

Planning handoff: review the implementation evidence and the explicit remaining acceptance column in the single existing worklist. The branch is not full A01–A16 human acceptance, a complete original skill-tree port, a fresh late-game economy certification or a stable release. GitHub received runtime commit `842e02119012948471fc9329777c20d12ca4f41d`; `git ls-remote` confirmed the exact branch head. [CI run 49105165937](https://github.com/SamuelGimse/idle-space-game/actions/runs/49105165937) started for that source. The final handoff commit and its separate CI status belong to the delivery report. Any release promotion remains a separate planning decision.
