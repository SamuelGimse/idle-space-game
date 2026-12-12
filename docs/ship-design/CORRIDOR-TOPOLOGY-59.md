# Corridor topology prototype (#59)

The isolated typed API in `src/sim/corridorTopology.ts` extends #18's explicit-cell hatch planner, not the rectangular live construction model. It starts from a detached copy of the current ship, replays saved modules in order, and exposes the existing `Ship` routing projection to `shortestRoute` and `isWalkable`.

- Version 1 stores the exact blueprint, original port ID, stable door/room IDs, entry, approach, origin, floor, wall and connector cells, plus door state. Replay derives those values again from the actual base geometry and rejects inconsistent data, occupied ports and duplicate module IDs.
- A proposal includes a deterministic basis of the current geometry, door/lock states and protected placement cells. Commit recomputes the plan and compares the basis and module geometry. It never installs the caller's preview object. A second original hatch can be attached through a subsequent transaction.
- Only the selected original hatch threshold is connected. Other connector mouths are marked sealed, and adjacent existing walkable geometry/door cells cannot create a second implicit route. Closed attachment doors remain closed on replay.
- The API is side-effect-free with respect to the supplied ship and snapshot. A failed replay or commit returns null; no live save, materials, job or actor state is altered.

## Integration boundary

This is a separate topology contract, not a playable new construction feature. It supports the original six ports only; connector-to-connector expansion and rendering the explicit-cell hull with actual cap graphics require a later approved design. The rectangular room bounding boxes remain unsuitable for hull collision/rendering. Do not pass the route projection to live `replaceGeometry`, `CrewSession`, or existing save import. The parent #18 integrates these with #3/#20/#21 after coordination. No material recipes, phase 5 runtime, artwork, or published build changes.

Validation is covered by `tests/corridorTopology.test.ts` plus existing #18/#38 geometry and construction regressions. Older requested coding-rule files remain absent from the repository; current strict TypeScript, ESLint and formatter configuration apply.
