# Hatch adapter — isolated geometry proposal (#18)

Base: `034f2fff3cfa46a4f1480f438adb886f906468a2`. The current `home-v4` has six sealed expansion ports, cross passages 2×7, and a two-tile central spine. Each existing port is a single wall tile. The graphics draft contains 6×6 modules with two-tile connector mouths.

The new planner derives straight, corner, T and cross floor/wall cells on the existing 16 px grid. Rotation and reflection use the same blueprint orientation types as constructionLayout. A selected lane aligns the outside corridor mouth to the unchanged hatch threshold. The original second wall tile remains sealed. Port IDs and existing room/door IDs are unchanged. The proposed door uses the existing ordered room-pair ID convention. Both lanes start one tile outside the hatch. Reject existing floor/wall/door/fixture overlaps, protected station/usage cells, solar-wing footprint, invalid orientation, missing/used ports and blocked routes. The preview uses existing Ship, isWalkable and shortestRoute, not a separate pathfinder.

## Handoff

- Geometry and tests only; no changes to session, crew, live construction, renderer, assets, saves or releases.
- The draft 6×6 bounding box is not a rectangular room floor. The route-only Ship projection must not be passed to replaceGeometry, collisionParts, hull rendering, or session persistence. Future integration must support explicit floor/wall polygons/cells and sealed unused connectors. The current construction bound y >= -2 is applied to the existing hatch anchor; a north module origin is y = -3. The real blueprint UI and camera/hull bounds need coordinated expansion to represent that north origin.
- The existing hatch remains a construction connection, not an EVA airlock. All unconnected mouths must be capped by future integration. No atmosphere/pressure or costs introduced.
- Added Vitest scenarios for all 32 shape/orientation combinations, two lane alignments at all six real ports, actual model routing and closed hatch, rejection, camera projection and JSON proposal round-trip. The last is not a live save migration test. Full session save/load, visual review with #3, actual hull collision and UI placement are pending after #8.
- Current project configuration read; original named rule files unavailable. Local Node 24/npm unavailable; targeted tests require CI. No release or acceptance claimed.
