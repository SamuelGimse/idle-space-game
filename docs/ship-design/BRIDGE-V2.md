# Full-width Explorer Bridge — #85

Owner approved the placement sketch on 12 December 2026 and explicitly allowed resetting development saves. New modular cockpit: x=63, y=4, 7×18 bounding tiles; source grid 16 px. The existing central spine connection at (62,12–13) remains two tiles wide. The bow uses a single rounded scanline envelope shared by collision and renderer; conservative walkable cells fit entirely behind the hull. Work PC occupies (64,6), 2×2; Build PC (64,18), 1×2. Pilot/child seats, console, chest and locker retain their previous coordinates and IDs. Old Workstation keeps its tool rack and slot, no duplicate PCs. Workshop (makerLab) contains the fabricator and physical workbench.

Both terminals start offline. To avoid adding an unapproved material cost or a circular dependency, restoring Cargo hold (existing labor-only recipe) activates Work PC; restoring Workshop retains the existing Build PC dependency. This unlock rule is a provisional design choice. Room-local repairs and base work queue continue without PCs. Crafting and physical equipment installation are implemented in the shared production scheduler; see [Workshop crafting](../design/WORKSHOP-CRAFTING.md).

Modular snapshots carry bridgeRevision 2 and use a new :modular:bridge-v2 slot/journal/lock, including separate meals mode. Previous saved bytes are retained but not imported into the new layout. Legacy home-v3 stays unchanged. Stable historical HTML is retained; the isolated Pages candidate is published from verified source.

Acceptance: full source CI, actual built Vue and offline restoration, new bridge geometry/terminal unit tests, actual visual review. No previously approved artwork files overwritten.
