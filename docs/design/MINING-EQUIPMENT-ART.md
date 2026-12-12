# Mining equipment art — wall-facing collector

Native indexed PNG source sprites are in `src/assets/mining/`. Their exact dimensions and IDs are registered in the existing sprite manifest.

| Sprite | Native pixels | Use |
| --- | --- | --- |
| magnetFloor | 24 × 48 | Raised receiver inside its existing footprint; recessed 16 px floor pole shoe faces south, ending at the Collection Room wall |
| magnetPort | 24 × 24 | Flush wall feed-through, aligned with the floor assembly and capture point |
| cannonConsole | 30 × 12 | Interior service console |
| cannonBase | 34 × 22 | Exterior armored mounting plate |
| cannonBarrels | 96 × 96 | 3 × 3 cells of 32 × 32 px; 15 degree increments, muzzle fixed at cell (16,16) |

The dark steel and copper coils use the established 16 px deck scale. The south-facing pole shoe and port form one magnet, not a second exterior machine. The final floor strip is recessed and walkable; no new blocking cells, no moved station, no changed saved actor routes. It is painted below actors and before room lighting. Both the body and pole shoe open the collector menu. The exterior port indicates an active field only when power is supplied; the cannon uses nearest native angle frames from actual projectile direction. Existing projectile, intake, route, power, costs, capacity and persistence logic are not modified by this art task.

The art is an owner-requested visual candidate, not a claim of final owner approval.
