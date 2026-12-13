# Industry audit implementation — coding handoff

This is implementation evidence for the supplied [audit](design/INDUSTRY-AUDIT-2026-12-13.md), not a replacement for `Arbeidsplan.md`. The audit's proposed balance values and visual families are not release acceptance. The branch integrates main through `25ce681451c43452a7f9df8d0a94278e5829c831`, including Engineering milestones, Farming, Piloting, Alien Research Lab and the centered 320-pixel starter magnet with its latest soft field. Published HTML, release manifests, original catalogue JSON and approved asset files are unchanged by this task relative to that main revision.

## Implemented behavior

- The original catalogue is registered as typed runtime content: 30 original materials mapped into 35 stable stock IDs, 79 R recipes, 29 T technologies and 19 U refits. Existing prototype material IDs, recipes and save namespace remain supported. Catalogue power units are converted at 15 W/P to match the existing 4 P / 60 W furnace.
- One shared inventory atomically reserves all recipe ingredients. Physical solid cargo belongs to a particular worker; fluid inputs remain reserved in tanks until delivery. Each machine has its own active order and queue. A shortage leaves an order waiting without partially reserving its other ingredients.
- Per-machine Auto saves one selected product for each compatible production machine, including glass on a furnace. Automatic batches use no Work slot and are hidden from the Work belt. New batches and crew service wait for an empty Work queue; manual jobs reclaim uncollected automatic reservations. Already carried loads finish safely. A paid batch may finish to supply an ingredient needed by a waiting manual job. Operator crafting, concurrent furnace choices, off/reload, repair during a batch and Callum's night schedule have focused coverage. The original furnace console also offers the new product selector.
- Room shells and machines have separate identities. New footprints and service approaches must preserve routes, doors and existing stations. Repeated legacy specialized modules receive unique fixtures. Room capacity grows with technology; the geometric safety ceiling is 256, rather than a permanent 12-room cap.
- New solar panels, batteries, mounted electric engines, independent extraction profiles, per-instance condition/refits, refinery tanks/pipes, fuel plants and charged warp drives participate in the existing simulation. Solid rig output uses the existing physical delivery queue.
- Manufactured haulers and operator robots reuse actor traffic, charging, processor slots and worker custody. Two haulers are exercised together across a portable save.
- Salvage creates a stable individual find once per source, separate from consumable materials. Provenance, appearance seed, rarity, tradeoff, restoration, refits, equipment, museum storage and reversible Echo binding are saved.
- Work PC and room inspection expose a compact graphical console. The revised UI uses existing pixel sprites, image thumbnails, selected-machine controls, component silhouettes and ingredient icons. It avoids full-width action lists. Desktop and 390 px layouts are covered by the browser test.

## Acceptance against the audit

“Implemented” below describes bounded automated evidence; it does not certify all downstream balance or release gates.

| Audit area | Status / evidence | Remaining acceptance |
| --- | --- | --- |
| A01 multi-resource recipes | Implemented: atomic bundle and competing reservation tests, two cargo owners, save/reload, UI costs and physical craft. | Representative late-game economy and long mixed queues. |
| A02 machine instances | Implemented: a newly installed furnace runs copper while the original runs iron; both queues reload and unload separately. Individual mount levels/condition also tested. | Large factories and human interaction review. |
| A03 room architecture | Implemented: 42 shell definitions, duplicate specialized fixtures, footprints, routes, exterior collisions and technology capacity. A 7×7 foundry fixture requires three access corridors. | 24/48-room routing/render benchmarks, presets and manual machine rotation/relocation controls. |
| A04 basic material chain | Implemented: silicate/ice/copper source IDs, wreck boards/parts, original component costs and actual multi-input production. | Fresh balance playthrough through all new components. |
| A05 research | Implemented: executable graph, lab work, dependencies/discovery gates, physical costs and mid-research persistence. | End-to-end reachability/balance of every hidden and late discovery trigger. |
| A06 power and mounts | Implemented: new generation, saved battery energy, disabled/damaged source isolation, mounted thrust/collision geometry and dedicated warp reserve. | Full cooling/thermal simulation and exterior EVA construction/service parity. |
| A07 alternate extraction | Partial: separate mount profiles, cooldowns, power, damage, range and physical fragments are wired. | Continuous beam/pulse cooling behavior, independent target controls and selective collectors. Base starter cannons retain their existing shared level controls. |
| A08 recycler/crafting | Implemented content and station adapters, preserving unique finds outside consumable stock. | Complete recycler-to-advanced-component playthrough. |
| A09 rigs/advanced smelting | Partial: original furnace recipes, installed furnace tiers, orbital extraction and shared source depletion. | Scan-specific geological layers and fully balanced planet resource selection. |
| A10 fluids | Implemented: two substance-specific tanks, pipes, reserved inlet, interrupted feed/output and tank capacity checks are tested. | Physical pipe routing and larger network behavior; the shared fluid ledger currently projects storage across same-substance tanks. |
| A11 robot fleet | Partial: two independent manufactured haulers, roles, processor capacity, physical movement, charge and reload are tested. | New Mining/Salvage Drone recipes are registered instances but do not yet create additional autonomous drone missions. The existing starter mining drone is preserved. |
| A12 deep sources/power | Partial: core/prism deposits, planetary rigs, stellar harvesting and fueled generator code are present. | Full late source-hunting playthrough, tank depletion balance and specialized source rules. |
| A13 XP/unique finds | Partial: productive XP, robot delivery attribution, deterministic source identity and saved unique properties. | All nine full skill trees, physical museum exhibits and complete unique-equipment service/Echo integration tests. Existing main Engineering branches remain authoritative. |
| A14 late systems | Partial: original recipe chain registered, charged warp consumes coolant/energy only on a successful mapped jump; invalid/disconnected attempts are tested. Echo binding is reversible in the model. | End-to-end Prism/Furnace III/Phase Lens/Echo progression and visual acceptance. |
| A15 home/family | Partial: new room/furniture instances and existing family routines are preserved. | New furniture-driven routines, additional functional growing beds and authored home presets. |
| A16 QA/art/economy | Local simulation and browser checks recorded below. New interface reuses original sprites with functional SVG icons. | Full art review, physical touch-device review, large-ship benchmarks, long-run economy and release evidence. |

Additional limits: installed Boost Engine instances currently add electric thrust; their separate Drive Fuel feed is not yet integrated. New extraction-family costs, tank capacities, generator rates and rarity distribution are prototype values. The catalogue count is not a claim that all 59 original machine/function entries have complete independent gameplay.

## Validation and source pointers

Final command results and delivery SHA are recorded with the final handoff commit. Core checks: Node 24 `npm run verify`; `qa/phase4/browser-starter-progression.py`; `qa/phase4/browser-industry.py`. The latter explicitly imports a material-seeded fixture and is not evidence of fresh-game balance. Browser screenshots, ledgers and traces go to ignored `qa-output/` and the CI artifact; generated evidence is excluded from source formatting.

Final runtime/source candidate: `89b270334a7babba3b3227fcb148ccb996e2f92c`. Per-machine Auto implementation: `3ee00530546e38fe97c0f17c5269cfe0a76456f8`. The handoff-only delivery commit and remote receipt are linked by the draft PR.

| Final check | Result |
| --- | --- |
| Node 24 `npm run verify` | PASS on the final candidate: formatting, lint with zero warnings, Vue/TypeScript, 377/377 tests in 62 files, Vite build, all 13 smoke suites (88/88 assertions). |
| Industry Chromium integration | PASS: image loading, bounded desktop console, 390 px layout without horizontal overflow, multi-material physical craft/research, portable saves, native furnace Auto Glass, a saved per-instance product, physical automatic output, 0/3 Work slots and switching Auto off. |
| Fresh compact starter Chromium | PASS after Auto on `3ee0053`: original zero-stock start through Svale, EVA, physical mining, smelting, Workshop, Pip and a completed hull room. The later main merge adds magnet rendering and publication metadata. |
| Generated standalone build | PASS: `npm run build:offline` and `tests/browser-42c.py` with the browser offline. The initial CI run exposed an unlisted design JSON dependency; the bundler now embeds that catalogue and removes the JSON import attribute when generating its JavaScript import-map module. Generated HTML and browser evidence remain ignored outputs. |

The standalone browser persistence/catch-up regression passed on `c4ace4f`: 30-minute foreground/background equality, reopening a day later, aborted IndexedDB backup, single-writer protection, portable import and atomic rejection. The subsequent requested per-machine Auto change has dedicated simulation and browser coverage and is included in the final verification below. These are local results; GitHub Actions and human visual acceptance are separate gates.

GitHub received `6f6c4df265eb34af37a198f4bc9b54cff4d0798e` in draft PR #107. Its format, lint, typecheck, unit, Vite build, independent smoke and full verification jobs passed. The offline dependency fix is delivered as a follow-up commit; CI for the new head and the complete browser matrix must be assessed separately.

The host exposes 12 CPUs. An unrestricted full run intermittently timed out the existing propulsion test and the new fleet integration test under CPU contention (367/369 passed); a bounded four-worker run passed 369/369. `vitest.config.ts` retains the existing Vite setup and limits workers to the smaller of four and the available CPU count. Test assertions and five-second default timeouts are preserved. Stock discovery, total cargo mass, catalogue membership and stellar-source lookup also avoid repeated allocation/search work in the simulation loop.

Changed areas: `src/content/{materials,industryCatalog,industryRooms,recipes,expansionEquipment,home}.ts`; inventory, production, construction, migration, industry/fleet, mining, universe, flight and session simulation; scene/geometry integration; Work PC, room/build panels, skill rows, costs, material icons and graphical industry components; `tests/industry.test.ts`, mining drone and space-distribution coverage; the new browser regression and CI step. Use the PR diff for the exact file list.

Next step for the planning owner: review this branch's bounded acceptance evidence and reconcile the remaining rows with the existing worklist before any stable release promotion. This branch must not be described as full A01–A16 acceptance or a completed late-game playthrough.
