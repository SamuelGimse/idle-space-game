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
- `browser-gpu-game.py`: automatic GPU rendering, native Canvas, unavailable-GPU fallback and forced context loss passed. GPU rendering performs no recurring Canvas readbacks. A follow-up reduces atlas trimming from 64 startup reads to four full-sheet reads and only decodes illustrated art for the compact edition.
- Full `npm run verify` passed: format, lint, types, 566 tests in 81 files, build and 88 checks across 13 smoke suites. The first concurrent run hit three simulation wall-time limits; six affected tests passed alone, then the complete sequential run passed.
- `browser-ship-roof.py --artifact dist/index.html`: both backends, desktop/mobile, automatic cutaway, persisted roof selection, picking through cutaway, forced GPU recovery and blocked-storage session preference passed.
- `browser-vue.py`: HTTP saves, aborted IndexedDB backup, single writer, catch-up, portable saves and atomic rejection passed locally.
- Optimized source `a9a2f88761c028d4fc37e899246a9e772bacfbf9`: five focused art tests, lint/typecheck, Vite build, standalone build and the GPU/Canvas/unavailable-GPU browser suite passed. Atlas readbacks are now four at startup and zero recurring reads during GPU rendering.
- `browser-advanced-lighting.py`: Canvas and WebGL lighting can be independently disabled and reenabled; saved preference, separate effects preference, standalone build, mobile viewport and blocked storage all passed after the load optimization.
- GitHub run [49864946293](https://github.com/SamuelGimse/idle-space-game/actions/runs/49864946293) passed core test, full verification/smoke, format, lint, types, build and independent smoke jobs on the optimized runtime source. Longer browser jobs continue separately; their completion is required before integration. The initial head's startup wait and save-toast timing failures are retained in CI history, not silently described as a green run.

Exact local Vite artifact for the optimized runtime: 31,098,144 bytes, SHA-256 `e47c846a85fe0b2c081a456b47886ef6fe452843302b0cbd2656c890f66f2478`. This is a local review artifact, not a published release. Desktop and mobile review captures are linked in the art record.

The single-file build grows from about 24.04 MB to 31.10 MB with embedded illustrated assets. Tests use desktop Chromium and emulated mobile viewports, not physical phones or Safari/iOS. No pixel-perfect equivalence or full visual approval is claimed: the reference artwork is adapted to the existing playable room geometry, and some secondary approved assets remain.

Next step: compare the playable source candidate with the selected illustration, accept or refine the visual result, then separately authorize integration/publication. The planning owner can record this bounded handoff in the existing worklist; no new roadmap is created.
