# Cel-shaded compact ship — source candidate

Owner selected the original **3 / 4 · Cel-shaded tegneserie** illustration and required matching room details, colours, contours, lighting, person, windows and starter weapons. The implementation uses new separate illustrated assets, not a filter or a flattened ship background.

Base: `d6bbdf02d9819a63d5e766d432e7147f43884951`. Branch: `codex/cel-shaded-graphics`. Source commit is recorded in the pull request. Published HTML and release metadata are unchanged. The owner's visual acceptance of the playable result is still required before a stable publication.

## Implementation

- Four transparent illustrated atlases: floors/machines, furniture, structural parts/Pip, Callum poses. [Reference and exact prompts](design/CEL-SHADED-ART.md).
- Runtime atlas trimming supports generated sheets with fractional cell boundaries. The original PNG files remain intact.
- Live rooms, movable furniture, doors, restoration locks, power lighting, walking, cannon aiming and solar state remain distinct. The existing simulation/save formats and actual layout remain authoritative.
- Curved faceted cockpit glass follows the existing collision envelope. Illustrated wall faces, vents, copper trim, amber lamps, engines, greenhouse glazing and solar wing replace the corresponding compact ship art.
- Higher-resolution caches retain detail at close zoom. Full-ship caches have a source-pixel budget as the ship expands; sustained slow frames lower dynamic raster resolution without changing the art or palette.
- Original art remains available to modular/legacy scenes. Ellie, humanoids, unrelated advanced machinery and exhibits retain existing approved art where a matching illustrated replacement has not been supplied.

## Acceptance evidence

- Focused unit checks cover odd-sized atlas boundaries, cache memory, additional furnace/exhibit identity, actor foot anchoring and cannon muzzle anchoring.
- `browser-cel-art.py`: Canvas and WebGL at 320×568, 390×844, 844×390 and 1440×900; real machine selection, save export, retained layout, zoom, GPU recovery to Canvas and preserved modular art selection passed. Logs/screenshots: `qa-output/cel-final/`.
- `browser-gpu-game.py`: automatic GPU rendering, native Canvas, unavailable-GPU fallback and forced context loss passed. GPU rendering performs no recurring Canvas readbacks; the 64 startup reads trim the illustrated atlas cells.
- Full verify, roof preference/cutaway/persistence and advanced-lighting checks are recorded below when complete.

The single-file build grows from about 24.04 MB to 31.10 MB with embedded illustrated assets. Tests use desktop Chromium and emulated mobile viewports, not physical phones or Safari/iOS. No pixel-perfect equivalence or full visual approval is claimed: the reference artwork is adapted to the existing playable room geometry, and some secondary approved assets remain.

Next step: compare the playable source candidate with the selected illustration, accept or refine the visual result, then separately authorize integration/publication. The planning owner can record this bounded handoff in the existing worklist; no new roadmap is created.
