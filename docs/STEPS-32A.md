# Step 32a — Salvage and live hull geometry

## Root causes

- The regular test game already owns the Storage Coffin. The only recovery action in 32 was therefore disabled, even after the ship reached Svale.
- Flight, recovery and mining used a fixed 340-source-pixel ship radius, independent of the actual hull, solar wings or added rooms. The rendered space-target reference also moved when the canvas size changed.

## Changes

- Navigation now offers Salvage wreck in both the standard game and a fresh expedition. Click the visible wreck to open Navigation. The action is range-checked and only available when stopped. The regular game receives one prototype iron-ore unit; a fresh expedition receives its missing coffin. No second coffin. `wreckSalvaged` persists; legacy expedition saves which already recovered the coffin are treated as salvaged. Legacy regular saves can salvage the wreck once.
- `src/sim/shipGeometry.ts` composes non-overlapping rectangles from the current room geometry and the same pure hull-layout builder used by the renderer. Scanline spans cover solid deck, hull and structural glass. Corner/bow row envelopes come from the existing PNG alpha masks, filling the structural glass envelope. The stern parts come from the rasterized static `createSternHardware()` canvas; exhaust and glow are excluded. `hullArtRows.ts` stores this generated metadata. Regenerate it if the source hull art or procedural stern hardware changes (alpha >127, corner/bow row envelopes, and contiguous stern runs merged vertically with the original engine-local offset). No runtime canvas dependency in the simulation.
- Continuous swept circle-versus-rectangle collision clips a flight segment before contact. Safe docking samples the actual hull exterior at 24 source pixels of clearance. The interaction range is 36 source pixels from the hull to target surface. The fixed anchor (328,176) is shared by geometry and exterior target rendering, independent of blueprint canvas expansion. When a new room completes, the live geometry cache changes and active autopilot is replanned. A room cannot be installed intersecting a space obstacle; completion waits for clear space.
- Space overview and Grid (G) show a green hull mask and orange target circles. Wreck interaction labels show ready/already salvaged.
- Legacy routes are revalidated and replanned if required. Legacy positions already overlapping new geometry are moved to a nearby collision-free position. A saved ship which was stopped outside the new interaction range may require selecting Course to Svale wreck again. Inventory, family schedule and work orders are unchanged.

## Actual verification

- TypeScript strict core: `tsc -p tsconfig.corecheck.json` passed.
- All thirteen smoke commands passed: 09b, 10, 10b, 10c, 13, 19, 23, 23c, 23d, 23e, 28, 32, 32a. The 32 collision assertions now use actual hull-to-target gaps instead of the removed circle. Seven new 32a test groups cover regular and expedition salvage, saved one-time state, stopped manual control, concave exterior and hardware, swept collision and approaches, live module geometry and legacy routes. 61 node:test groups in the production/flight suites, plus earlier smoke checks.
- Offline build succeeded using global TypeScript in the existing builder.
- `tests/browser-32.py`: fresh expedition, recover coffin, autopilot, mine, automatic smelting, actual room construction, export and simulated 30-minute clock jump passed in Chromium.
- `tests/browser-32a.py`: standard game without reset, surface docking, exterior collision overlay, clicking the wreck, actual salvage button, inventory +1 ore, exported one-time state, no page errors. Screenshots inspected.

## Remaining limitations

- Prototype wreck and asteroid use circles, not final asset collision meshes; fixed world until sector work. Wreck reward and docking distances are temporary balance values. No physical EVA/salvage arm or additional loot system yet. Static mask metadata must be regenerated when exterior art changes.
- Ship hull collider is a source-pixel silhouette approximation: structural glass remains solid and faint transparent edges are omitted. A fixed world reference point is used; ship rotation/physics are not implemented.
- Full Node 24, Vue/Vite/Prettier/ESLint/Vitest and IndexedDB verification still unavailable in this environment (Node 22.16.0, global TypeScript 5.8.3, missing project npm dependencies). Named external project rules are absent from archive; only included eslint.config.mjs and .prettierrc.json were read. No assertion of complete lint conformity. No new npm dependencies added.
