# GPU rendering

## Full scene renderer

`?renderer=webgl2` and `?renderer=auto` now select a single WebGL 2 context on
`canvas.deck`. The complete main scene uses it: starfield, planets, objects,
fauna, ship, fixtures, characters, lighting, engines, mining, magnetic field and
other effects. The simulation, input coordinates, Vue interface, approved art
and save namespaces are shared with the Canvas fallback. Radar/map UI widgets
retain their existing painters.

`SceneRenderer` supplies the existing painting helpers with a typed `Surface`.
`GpuCanvas` tessellates paths/strokes and maintains transforms, gradients and
clips. `GpuDevice` batches premultiplied textured triangles in drawing order.
Nonzero/evenodd clip intersections use stencil winding masks. Cached image tiles
are limited to 1024 pixels per edge and 64 MiB in total.

Ship layers are GPU framebuffers covering the visible region at the existing
render resolution. A 32768-pixel logical layer can therefore use a 128×96
framebuffer when only that region is visible. No world-sized GPU framebuffer is
allocated. Native Canvas is still used to prepare/cache static art and text;
these assets are uploaded to textures. Updating cached deck art invalidates its
GPU tiles.

Static light fields and shadows reuse the original light definitions/baking
math and a 1,048,576-pixel cache. The moving torch uploads only its 85×85 local
field when it changes. A fragment pass applies ambient, pulse, drift and torch
lighting directly between GPU framebuffers. It does not read scene pixels back
to the CPU or composite a GPU sky through a 2D canvas.

Unavailable WebGL initializes Canvas directly. Runtime resource failure or
context loss switches to an input-transparent native canvas and repaints the
layers on the following frame. Input stays on the original deck canvas. The
fallback overlay and GPU resources are disposed when the scene stops.

The shared source still defaults to Canvas without a renderer parameter. The
owner-authorized compact publication selects `renderer=auto` before startup,
activating the complete GPU scene. Other published editions remain unchanged.

## Validation

- `browser-gpu-scene.py`: real SwiftShader WebGL, image orientation/crops and
  tile boundaries, alpha/blends, gradients, curves, dashed strokes, text,
  nonzero/evenodd and twelve nested clips, bounded framebuffers, GPU/CPU light
  parity including pulse/drift/torch/wall shadows, and context-loss fallback.
- `browser-gpu-game.py`: built game, actual draws on the deck's own WebGL
  context, zero warmed scene readbacks or GPU-to-Canvas copies, camera/picking,
  resize/mobile context loss, explicit Canvas and missing WebGL. `--progression`
  also runs fresh Svale/EVA/mining/Pip/hull progression, seeded Industry saves
  and manual flight through the existing browser scenarios.
- `benchmark-flight.py --renderer canvas2d|webgl2` compares the same deterministic
  flight and magnetic-fragment fixtures. Headless SwiftShader timings are
  software-renderer evidence, not physical-GPU FPS acceptance.

Desktop D3D11 validation on an NVIDIA GeForce RTX 3070 passed the complete
WebGL gameplay scenarios. At 1920×1080, matched five-second samples measured:

| Scenario | Canvas mean render CPU | WebGL mean render CPU | Canvas / WebGL FPS |
| --- | ---: | ---: | ---: |
| Flight | 9.11 ms | 1.97 ms | 60 / 60 |
| Magnet, 512 fragments | 10.63 ms | 2.83 ms | 60 / 60 |
| Magnet, 4096 fragments | 31.96 ms | 9.84 ms | 27 / 60 |

These are local seeded render fixtures, with the same source/viewport/hardware,
not a universal FPS guarantee. CPU time measures the scene RAF callback, not GPU
timer queries. The browser's 60 Hz limit caps the first two cases. The game keeps
its existing 4096-fragment save limit. Physical mobile GPU behavior remains unverified; large
factory desktop simulation/browser coverage is included in source CI.

## Full-scene compact publication — 14 December 2026

Owner authorization, accepted source `2ad7a3a`, integration `a18f2df5`, green
11-job CI `49163309494` and the exact artifact hashes are recorded in
`starter-deck-build.json` and `RELEASES.md`. The artifact passed direct-GPU,
Canvas/unavailable/loss fallback, prior-save continuity and exact fivefold Pip
range checks, plus complete fresh progression and Industry/manual flight.
`browser-gpu-release.py --scope scene` verifies direct ownership; `--scope sky`
retains the previous publication's compositor checks.

## Previous GPU sky publication — 13 December 2026

The owner requested activation of merge `925037d20d29cb01a89b0418416131879da7a579` on 13 December 2026. The published compact HTML selects the existing `renderer=auto` option before boot when the URL has no renderer choice; explicit choices, other parameters, hash and save namespace remain intact. This is a release configuration transform, recorded in `starter-deck-build.json`, rather than a change to the shared source's renderer default. Other published editions are preserved.

All eleven source jobs passed in CI `49153949844`. The exact compact artifact is verified by `qa/phase4/browser-gpu-release.py`: actual WebGL draws/composition, resize, explicit Canvas, missing WebGL and context loss. Automated GPU tests use SwiftShader and do not establish physical-GPU speed. Furnace/Industry, previous-v5 migration, Deep Space and fresh Svale/Pip/hull-room browsers cover the same file. This historical sky-only release preceded the full-scene and battery publication above.
