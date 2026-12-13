# GPU rendering migration

## Implemented in the initial candidate

The shared scene can render the deterministic starfield, biome background, cached
nebula textures and dust as WebGL 2 textured quads. The existing Canvas 2D painter
is retained. The GPU path is opt-in with `?renderer=webgl2` or `?renderer=auto`.
Canvas 2D remains the default until comparative benchmarks and visual review pass.
The game uses the same simulation, coordinates, art, seed and save format on both
paths. A failed or lost WebGL context falls back to Canvas 2D in the same frame.
The backend caps cached GPU textures and releases resources on scene shutdown.

This first pass intentionally uses native WebGL 2 rather than introducing PixiJS
and a new package lock before profiling. It batches sky quads in source order
and uploads immutable nebula textures once per cache residence. The output is
composited into the existing 2D scene; this extra copy may offset any speedup.
Cloud generation and draw command generation still run on the CPU.

## Remaining migration and gates

- Establish baseline CPU frame time, GPU time where available, p50/p95 frame
  intervals, memory, and identical fixed-camera screenshots at several zooms.
- Compare native WebGL 2 and PixiJS before selecting the full renderer.
- Move planets, space objects, fauna and structures to a GPU sprite atlas.
- Move ship geometry, fixtures and characters to batched GPU sprites.
- Replace CPU pixel readback and lighting with GPU light-field/shadow passes.
- Move engines, cannon shots, mining and other particles to GPU batches.
- Implement direct GPU composition, removing the intermediate Canvas 2D copy.
- Add automatic capability selection, graphics settings, resolution and FPS limits.
- Evaluate WebGPU separately and retain Canvas 2D fallback.
- Stress-test 500 rooms and 10,000 visible objects; measure rather than promise FPS.

No published artifact should be replaced before source CI, actual browser
fallback, visual parity and performance evidence pass. GPU support alone is not
a measured speed improvement.

## Owner-activated compact publication

The owner requested activation of merge `925037d20d29cb01a89b0418416131879da7a579` on 13 December 2026. The published compact HTML selects the existing `renderer=auto` option before boot when the URL has no renderer choice; explicit choices, other parameters, hash and save namespace remain intact. This is a release configuration transform, recorded in `starter-deck-build.json`, rather than a change to the shared source's renderer default. Other published editions are preserved.

All eleven source jobs passed in CI `49153949844`. The exact compact artifact is verified by `qa/phase4/browser-gpu-release.py`: actual WebGL draws/composition, resize, explicit Canvas, missing WebGL and context loss. Automated GPU tests use SwiftShader and do not establish physical-GPU speed. Furnace/Industry, previous-v5 migration, Deep Space and fresh Svale/Pip/hull-room browsers cover the same file. Planning handoff: record this active publication in the sole worklist; full-scene WebGL and fivefold starting robot batteries are the owner's subsequent requests, not completed by this sky-only release.
