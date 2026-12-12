# Corridor topology prototype (#59)

The isolated typed API in `src/sim/corridorTopology.ts` extends #18's explicit-cell hatch planner, not the rectangular live construction model. It starts from a detached copy of the current ship, replays saved modules in order, and exposes the existing `Ship` routing projection to `shortestRoute` and `isWalkable`.

- Version 1 stores the exact blueprint, original port ID, stable door/room IDs, entry, approach, origin, floor, wall and connector cells, plus door state. Replay derives those values again from the actual base geometry and rejects inconsistent data, occupied ports and duplicate module IDs.
- A proposal includes a deterministic basis of the current geometry, door/lock states and protected placement cells. Commit recomputes the plan and compares the basis and module geometry. It never installs the caller's preview object. A second original hatch can be attached through a subsequent transaction.
- Only the selected original hatch threshold is connected. Other connector mouths are marked sealed, and adjacent existing walkable geometry/door cells cannot create a second implicit route. Closed attachment doors remain closed on replay.
- The API is side-effect-free with respect to the supplied ship and snapshot. A failed replay or commit returns null; no live save, materials, job or actor state is altered.

## Integration boundary

The detached route projection is still not installed directly. `constructionLayout.ts` now commits a validated proposal and reconstructs the live ship using explicit room floor/wall cells, an explicit attachment hatch, and bulkheads in the unused edge-mouth cells. Existing hull tiles, junctions, deck art and lighting are used; the new visual arrangement is provisional, not approved final artwork. The Build PC supports straight, corner, tee and cross orders, rotation, mirror and lane selection on the original six expansion ports. All four temporarily cost one iron bar and ten seconds of physical construction, matching prototype room prices and timings. Existing construction saves replay the exact kind, hatch coordinate, rotation, mirror and lane; normal door state and actor persistence apply. The legacy layout cannot order these modules. Connector-to-connector construction beyond the original six hatches remains unsupported pending a dedicated expansion design. No Phase 5 runtime change.

Validation is covered by `tests/corridorTopology.test.ts` plus existing #18/#38 geometry and construction regressions. Older requested coding-rule files remain absent from the repository; current strict TypeScript, ESLint and formatter configuration apply.
