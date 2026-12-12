# Phase 5 mining playtest (isolated candidate)

Run the Vue or generated offline build with `?mining=1` (modular layout).
The ordinary Phase 4 game does not activate the new model. The mining
candidate uses a separate IndexedDB database, slot, journal and writer lock.
Portable checkpoints are edition-specific and cross-edition imports reject.
Bridge v2 uses the new modular layout and `:modular:bridge-v2` save suffix.
Pre-bridge mining checkpoints remain preserved but cannot load into the new hull;
start a new expedition as authorized for the development layout update.
Mining v1 and v2 checkpoints with matching bridge geometry load in the current playtest.

## Play loop

1. Restore Cargo Hold, recover its five scrap, restore Smelter (3 scrap)
   and Collection Room (2 scrap).
2. From Radar select an iron asteroid and Set course. The candidate routes
   to the south-facing mining hardware, not the ordinary docking point.
3. Leave the automatic cannon on. It starts with a 15 s interval, 160 px
   maximum shot travel and ±65 degree dispersion. The weak starter needs
   several actual hits; misses do not consume ore.
4. The magnetic collector pulls multiple fragments into its intake at once,
   reserving one slot per inbound fragment in its four-unit starter buffer.
   Its south-facing range appears while it is pulling. The collector menu shows
   total ore caught, incoming fragments, buffered ore and deliveries. Callum
   or commissioned Pip picks up one unit at a time and delivers to the crate.
   The carrier cannot change until delivery.
   The Collector menu lists outstanding debris sources with a return-course
   command, even after their asteroid is depleted.
5. Smelt ore using the existing furnace and physical production queue.
   Temporary storage reserves the furnace's return slot and incoming ore;
   eight material units maximum until the unique coffin is recovered.
6. Click the collector in the left half of the Collection Room or the cannon
   in the right half to open its menu. Both menus are also accessible from
   Radar and the exterior hardware. Upgrades reserve iron bars, require pickup
   and delivery to the machine, and progress during Callum's work time.

## Scope and decisions

This candidate chooses bootstrap proposal A from #60 for playtesting
without altering existing restoration material prices. Collector balance
is proposed: levels 1–3, capacities 4/6/8, ranges 260/360/480 px,
20/25/30 W, upgrade costs 3/8 bars and 45/120 s. Cannon uses the earlier
ten-level candidate catalog. Furnace, existing prototype planet extraction,
and five watts for the domestic system are reserved before granting
remaining watts to the equipment. When supply is limited, the collector gets
power first while it has room and fragments in range.
Prototype asteroid extraction is disabled only in the mining candidate.
The existing prototype wreck recovery remains unchanged; full EVA is
a separate task. Commissioned Pip follows the existing transport policy
and physical routes; upgrades remain Callum's work. Existing furnace
transport takes precedence for Pip before mining pickup. Once loaded,
the same worker retains the ore even if routes or policy change.

Starter hardware uses native indexed mining art with a south-facing floor magnet, a recessed wall mouth, and nine pre-rasterized cannon angles. The pole shoe is flush with the last walkable floor tile; collision and service coordinates are unchanged. See `MINING-EQUIPMENT-ART.md`. The 4096-identity budget
now limits unresolved sources only. After every fragment from an asteroid
has been physically delivered, individual IDs are replaced by one
validated retired-source record. Universe depletion remains the permanent
tombstone; no new stock or duplicate delivery is created. The cumulative
readout includes retired units. Mining snapshot v3 stores multiple inbound
reservations and accepts valid v1 and v2 mining checkpoints. Carried ore in a
v1 checkpoint defaults to Callum. Existing world/save-size limits still apply.

#2 remains open. Do not promote this branch to the published stable
build or overwrite existing save databases. Run real Node 24 CI and
fresh-game end-to-end tests, and obtain the Planner's phase/visual approval.
