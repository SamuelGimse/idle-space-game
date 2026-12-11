# Step 23e — Aligned starter ship

## Geometry

| Room | Origin (floor tiles) | Interior size |
| --- | --- | --- |
| Engine | 0,6 | 5 × 5 |
| Smelter | 6,6 | 5 × 5 |
| Cargo | 12,6 | 7 × 5 |
| Workshop | 20,6 | 6 × 5 |
| Cockpit | 27,6 | 7 × 5 |
| Cabin | 12,-2 | 7 × 7 |
| Galley | 12,12 | 7 × 6 |

The main row has continuous top and bottom edges. The domestic rooms share the cargo hold's left and right edges. Their central hatches are (15,5) and (15,11). The main row's four hatches are on y=8. Existing room and door IDs remain stable.

The cabin loses one former west-side floor column; the workshop gains one north-side row. The galley moves its boundaries one tile west, while retaining the original garden, coffee and sink world coordinates. The armchair, fridge, cultivator and child stool are repositioned, with their interaction points updated. This is an alignment correction, not a finished art or food-system update.

## Save compatibility

New saves use `home-v3`. `home-v1` and `home-v2` still load. Valid actor positions and movement edges remain unchanged. An actor standing on one of the removed or newly occupied cells is relocated to a free walkable cell in the same room (or the new cabin hatch); an invalidated movement edge is cleared. Existing production, inventory, assignment, construction and door states are retained. Moved furniture destinations are rebound to current interaction points. Corrupt unrelated positions and overlapping reservations remain invalid. Keep a copy of the old save before overwriting it; older versions do not read `home-v3`.

## Verification performed

- `tsc -p tsconfig.corecheck.json` — passed.
- `smoke:09b`, `smoke:10`, `smoke:10b`, `smoke:10c`, `smoke:13`, `smoke:19`, `smoke:23`, `smoke:23c`, `smoke:23d` — passed.
- `smoke:23e` — six new test groups passed: aligned room and hatch geometry, all usable cells reachable, all station routes, actual 23d mid-cargo save, relocation of three actors from changed geometry, moved goals, rejection of an unrelated invalid position, and migration for all 14 removed formerly walkable cells. The older 23c save test also passes, with the intentionally shifted cabin hatch accounted for.
- 140 wall cells exactly represented by hull parts; 529 station pairs reachable, 33,856 A*/independent BFS comparisons across all 64 door combinations, 43,200 fixed simulation steps without overlapping actor reservations in the existing daily test.
- Offline standalone HTML generated with the existing builder. `tests/browser-23e.py` passed in Chromium: inventory grid, explicit assignments, carrying lock, save/reload, two completed smelt orders using both carriers, older save import, zoom, mobile panel layout. No external network requests or page errors in that test.
- Visual inspection of the new render at 1280×800 and 1600×1000 with the UI hidden confirms aligned exterior edges and doors.

## Open verification and design work

Available Node is 22.16.0; project requires 24. `npm ci --offline --ignore-scripts` fails on uncached yocto-queue 0.1.0. Full format, ESLint, vue-tsc, Vitest and Vite remain unverified, and the named external project rule files are still absent. IndexedDB and direct local-file navigation were not newly tested; browser verification loaded the actual HTML content in an offline test page. Existing furniture sprites remain provisional; real food storage/production and parallel independent transport chains are not added here.
