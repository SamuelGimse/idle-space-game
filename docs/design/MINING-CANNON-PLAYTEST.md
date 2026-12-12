# Phase 5 mining playtest (isolated candidate)

Run the Vue or generated offline build with `?mining=1` (modular layout).
The ordinary Phase 4 game does not activate the new model. The mining
candidate uses a separate IndexedDB database, slot, journal and writer lock.
Portable checkpoints are edition-specific and cross-edition imports reject.

## Play loop

1. Restore Cargo Hold, recover its five scrap, restore Smelter (3 scrap)
   and Collection Room (2 scrap).
2. From Radar select an iron asteroid and Set course. The candidate routes
   to the south-facing mining hardware, not the ordinary docking point.
3. Leave the automatic cannon on. It starts with a 15 s interval, 160 px
   maximum shot travel and ±65 degree dispersion. The weak starter needs
   several actual hits; misses do not consume ore.
4. The separate magnetic collector pulls fragments to its intake, with
   finite four-unit buffer, one inbound reservation and no direct inventory
   deposit. Callum physically picks up one unit and delivers to the crate.
5. Smelt ore using the existing furnace and physical production queue.
   Temporary storage reserves the furnace's return slot and incoming ore;
   eight material units maximum until the unique coffin is recovered.
6. Open Mining Cannon or Magnetic Collector from Radar, the Collection
   Room, or their exterior hardware. Upgrades reserve actual iron bars,
   require pickup and delivery at the collection service point, and
   progress during Callum's work time. Both equipment types have on/off
   and a shared priority selector.

## Scope and decisions

This candidate chooses bootstrap proposal A from #60 for playtesting
without altering existing restoration material prices. Collector balance
is proposed: levels 1–3, capacities 4/6/8, ranges 260/360/480 px,
20/25/30 W, upgrade costs 3/8 bars and 45/120 s. Cannon uses the earlier
ten-level candidate catalog. Furnace, existing prototype planet extraction,
and five watts for the domestic system are reserved before granting
remaining watts to cannon and collector, respecting the chosen priority.
Prototype asteroid extraction is disabled only in the mining candidate.
The existing prototype wreck recovery remains unchanged; full EVA is
a separate task. Collection deliveries use Callum; robot transport
for this new source is not part of this initial candidate. Starter
hardware uses provisional procedural pixel art mounted on the south
wall, not approved replacement assets. Physical fragment registry has
a finite lifetime budget of 4096 identities; it rejects further
destruction rather than discard ore. Complete integration requires
acceptance and a longer-running registry compaction design.

#2 remains open. Do not promote this branch to the published stable
build or overwrite existing save databases. Run real Node 24 CI and
fresh-game end-to-end tests, and obtain the Planner's phase/visual approval.
