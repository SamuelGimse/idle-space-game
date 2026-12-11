# Step 23d — Inventory grid, transport assignments and domestic rooms

## Changes

- The Black Hole Storage Coffin now has a 6 × 4, 24-slot paginated inventory in both adapters. Iron ore and iron bars use their existing art-pack icons. Each stack holds up to 99 units; selected slots show total, reserved and available quantities. `R` indicates reserved units. The grid is an automatically compacted view of the existing `Inventory` ledger, not separate storage. The coffin remains unlimited. Slot dragging, manual stacking and persistent custom slot positions are not implemented.
- New games default to Auto transport. Auto prefers Pip when he can reach the pickup and delivery points, otherwise it can select Callum when he is on duty. Per-order Auto, Pip, Callum and Default controls are available in the furnace, PC and Pip panels. Explicit assignments wait for their chosen worker; they do not silently change ownership. The robot can still patrol when not carrying anything. Transport still uses the existing single-furnace, single-carried-load production pipeline; parallel independent transports are not implemented.
- An active carried unit remains with its original carrier. Changing the default is permitted for future pickups, but the order's assignment is locked during carriage. The worker and reason for waiting are displayed. The existing manual work, production, construction and reservation systems still share PC capacity. Construction orders cannot yet build modules physically.
- Actor traffic prioritizes carried loads and active transport over idle robot movement. A stationary actor can make way for another equal-priority actor passing through. The bedtime use point is moved off the doorway.
- The cabin is expanded from 6 × 5 to 8 × 7 floor tiles; the galley from 5 × 4 to 7 × 6. The existing topology, old walkable interior cells and all six original door positions are preserved. The new fixtures add nine use points: television, armchair, bookshelf, stereo, fridge, food cultivator, dining table, adult chair and child stool. Existing assets are reused for the TV, bookshelf, stereo, table and seating. Armchair, refrigerator and cultivator are provisional original pixel drawings, not final commissioned sprites. A simple TV screen animation runs when Callum or Ellie reaches the corresponding TV point. Callum's leisure choices and Ellie's independent activity choices include the new domestic destinations. Existing art, power prototype, sound system, resource rules, family clock and camera zoom are retained.
- Save layout `home-v2` extends the old `home-v1` geometry. The loader accepts old checkpoints, reconstructs the existing transport mode from the old robot-enabled flag and preserves the old stock. New saves include default transport mode, active order overrides and leisure progress. An actual 23c checkpoint containing ore carried by Pip is stored in `tests/fixtures/legacy-23c.json` for regression testing.
- Refrigerator and cultivator are currently inspectable furniture only. They do not have food storage/production, real seating poses, automatic meals, edible harvest delivery or bonuses. These are deferred to the next domestic-system pass. No numbered step beyond 23 is marked implemented.

## Actual verification

Node.js 22.16.0; global TypeScript; Chromium/Playwright. Project-declared Node.js 24 and the complete dependency set are unavailable. No new dependencies introduced.

| Check | Result |
| --- | --- |
| `tsc -p tsconfig.corecheck.json` | Passed |
| `npm run smoke:09b`, `smoke:10`, `smoke:10b`, `smoke:10c` | Passed |
| Camera | 450 projection/picking checks; 3 routes; overview levels, resize and reset |
| Ship/sprites | 141 unique wall cells; 529 station route combinations; 6 doors; 90 PNG sizes |
| Route optimality | 33,856 A* / independent BFS comparisons across all 64 door combinations |
| Full-day simulation | 43,200 fixed simulation steps with no overlapping reserved actor tiles (existing two-actor regression) |
| `smoke:13`, `smoke:19`, `smoke:23`, `smoke:23c` | 27 groups passed |
| `smoke:23d` | 6 new groups passed: grid accounting and very large stock; Auto with concurrent work; assignments and locked cargo through saves; closed-door fallback; actual legacy save and door preservation; domestic destinations and TV |
| `tests/browser-23d.py` | Passed on exact newly built standalone HTML in offline Chromium: 24 grid slots, reservations, per-order assignment, two workers, cargo lock, export/import while carrying, 18 ore / 2 bars after two orders, zoom, mobile fit and legacy save completion. No page errors or HTTP/HTTPS requests. |
| `npm ci --offline --ignore-scripts --no-audit --no-fund` | Blocked: Node version mismatch and ENOTCACHED for yocto-queue. |

The 23c HTML and its browser scripts are retained as a historical baseline; their previously reported results are not new 23d browser test results. The latest browser test is `tests/browser-23d.py`. Full Vue/Vite, ESLint/Prettier/Vitest and real-origin IndexedDB verification remain outstanding. The original separately named project rule files (`.eslintrc.cjs`, `.prettierrc.cjs`, `jsRules.md`, `vueRules.md`, `sqlRules.md`, `O365DataObject.md`, `LLM-ENTRY.md`) are still not supplied. Existing flat ESLint and Prettier configs remain unchanged. Audio was retained but is not newly re-certified by this browser test. No external network or direct local-file navigation was used in the current Chromium test.
