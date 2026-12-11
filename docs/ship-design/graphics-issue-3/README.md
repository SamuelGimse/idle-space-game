# Modular ship graphics — issue #3

**Draft for review, not runtime integration or approved artwork.** Base: `68d35b6a4099b053979e0daebe39252253000849`; geometry cross-checked against recovery commit `b4b6d39b8fcf6405b69130b47c94646b3599dcac`. Phase 4 takes precedence over the older seven-room studies.

![New-game draft](start.png)

![Restored comparison](restored.png)

[Review at source-pixel scale](review.html) · [Corridor catalog](modules.png) · [Editable source + geometry](source.json) · [Transparent layer sheet](layers.png)

## Assets and gaps

| Existing art, preserved | Draft use and open work |
| --- | --- |
| v2.1 atlas and artbook, verified SHA and 2,155 sprite IDs | Existing deck, copper walls, convex/concave corners, T/cross joints, door frames, sealed hatch recesses. Visual seam and T-orientation review required. No v4 room assets. |
| Native east panorama window and east-facing adult seat | Retained directly. Child seat, controls and foreground additions are new unapproved drawings; verify seating/depth. |
| Original 42c furniture and recovered 42d installed-equipment definitions | Reuse v2.1 machine/home sprites at source footprints; existing runtime exports unchanged, some atlas alternatives smaller than the current native fixture artwork. Cultivator and probe cradle new draft drawings; glass greenhouse walls and finished room-specific interiors remain open. |
| Reactor, existing stern and single solar-wing renderer | Original atlas reactor; draft integrated stern, pipes and one mounted wing at source world anchor. Stern/solar pixels approximate source renderer; silhouette validation pending. |
| Nine initially locked rooms | Separate darkened damage layer and closed doors; no new collision tiles. All-on preview is art-only, not actual power state. |
| Six sealed single-tile ports and two-tile branches | Preserve current hitboxes and approach tiles. Eleven proposed 6×6 corridor modules (two-tile straight, elbow, T, cross and orientations). One-tile-to-two-tile port adapter and nonrectangular construction require Developer review. |
| Missing unique source masters | Verified handoff archive not returned by available file search. No import of unknown or duplicate originals. |

## Deliverables

- `start.png`, `restored.png`: 1216 × 416 RGBA, 16 px native grid, source world origin (32,80); same floor layout and fixture coordinates. No baked labels.
- `layers.png`: 1216 × 2080 transparent PNG sheet, five 1216 × 416 independent layers, top to bottom: structure, fixtures, foreground, emissive pixels, locked/damage. Split using source.json layerRects. Emission is art, not an assertion of simulated power.
- `modules.png`: 448 × 336 transparent catalog. 11 variants, 96 × 96 source rectangles and 2-tile connections. Module footprints and hitboxes recorded in source.json.
- `source.json`: editable ordered rectangle/sprite/clear operations, source blob SHAs, sprite crops/anchors, room/door/fixture/station/port coordinates, module floor/wall cells. Coordinates in source pixels unless stated as tiles. Source assets are referenced in place.
- `export.py`: Pillow-based re-export of the editable commands, not used at runtime. Export script itself not executed in this session; the submitted PNGs were produced and checked by an independent raster compositor.

## Static validation

12 ordinary 7×7 slots, 12 one-tile room entrances, 8 two-tile spine connections, 6 sealed hatches. Checked unique floor and door cells, fixture footprints and a four-neighbor flood-fill: all 32 station tiles reachable in restored geometry, all initially available station tiles and six port approaches reachable at start. All 11 corridor variants connected. 4 PNGs passed lossless RGBA encode/decode round trip.

Static checks use a mirrored 42c/42d geometry model, not actual runtime. No Node 24, npm verify or browser check run; container has Node 22 and cannot reach GitHub directly. Actual ESLint/Prettier/TS config inspected; legacy named rule documents unavailable per LLM-ENTRY. No runtime or release changes.

## Approval gates

Review the look at 1× and 4×, especially the stern/solar silhouette, corner seams, child seat, fixture art proportions, dark-room readability, greenhouse detail and foreground/lighting. Developer confirms current collision envelope and one-to-two-tile adapter before integrating. QA runs actual routing, save/load, depth and rendering checks. Keep issue #3 open; Planner owns approval and merge.
