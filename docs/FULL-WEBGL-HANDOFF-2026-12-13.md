# Full WebGL and starting robot endurance handoff — 13 December 2026

PR: [#111](https://github.com/SamuelGimse/idle-space-game/pull/111), merged as `a18f2df5dd108d51179cf05ded3caadf7f5d2f6f`.
Previous publication: `d5401ce9345f07f70bdc80a3f16e4c455f7daf19`.
Battery implementation: `79f6892`.
Full-scene implementation: `db49410165746e61f6171433edea6eb45b4f5d7a`;
subsequent commits refine display-sized overview buffers, native fallback
readback settings and the QA/handoff evidence. Use the PR head for acceptance.

## Delivered behavior

Pip and battery-powered transport/fleet robots use one fifth of their former
charge per travelled tile from the start: five times the range per full charge.
Existing charge units/percentages, charging time, calibration upgrades and save
validation remain compatible. Legacy robots without finite batteries retain
that behavior.

The complete main game scene renders directly through one WebGL2 context,
including ship/interior/characters, planets/objects/fauna, lighting, propulsion,
cannon/mining/magnet and other effects. GPU ship layers allocate only displayed
view regions, including overview scaling. Lighting applies cached fields in a
fragment pass without CPU scene readback. Static asset/text preparation and Vue
UI/map widgets keep their existing systems. Explicit Canvas, unavailable WebGL
and context loss retain native input and painting.

## Changed files

- `src/sim/transportBot.ts`, `tests/robotCharging.test.ts`: fivefold starting
  endurance, fleet coverage, calibration and save round-trip regression.
- `src/render/gpuCanvas.ts`, `gpuDevice.ts`, `gpuMath.ts`, `gpuLighting.ts`,
  `sceneRenderer.ts`: GPU geometry/texture batching, clipping/gradients, bounded
  framebuffers, lighting and native fallback.
- `src/render/scene.ts`, `pixels.ts`, `fixtures.ts`, `light.ts`,
  `src/ui/deckView.css`: renderer integration, shared painter contract/light
  definitions and fallback overlay. Existing approved assets are unchanged.
- `qa/phase4/browser-gpu-scene.py`, `browser-gpu-game.py`, `benchmark-flight.py`,
  `.github/workflows/phase4.yml`: actual GL conformance, gameplay/fallback and
  matched Canvas/WebGL probes. CI runs bounded SwiftShader checks; the optional
  full progression run also supports Windows D3D11 hardware.
- `docs/design/GPU-RENDERING.md` and this handoff: implementation and measured
  acceptance evidence. The sole planning worklist is unchanged.

## Checks and measured evidence

`npm run verify`: 450 tests in 66 suites, build, formatting, lint, strict Vue/TS
and all 13 smoke suites passed again after the final refinements. One earlier
concurrent software-GPU run hit the unchanged propulsion test's five-second
timeout; that test passed alone in 2.06 seconds, then the complete unchanged
verification passed without competing browser work. No timeouts/assertions were
relaxed. The latest built-game checks also passed on SwiftShader and D3D11.

Real WebGL conformance passed images/transforms/blends, gradients/curves/strokes/
text, nonzero/evenodd/twelve nested clips, tiled crops, bounded large/overview
framebuffers, CPU/GPU light parity (pulse/drift/torch/wall shadows), and loss
fallback. Lighting mean RGB difference was below 0.00003/255; other tested
geometry means were below 1/255. A fixed 1440×900 starter comparison averaged
0.17/255 across the complete screenshot.

Built-game hardware validation on an NVIDIA RTX 3070 (ANGLE D3D11) passed native
camera/picking, mobile resize/loss fallback, explicit Canvas, absent WebGL,
fresh Svale/EVA/mining/smelting/Pip/hull progression, Industry installation and
portable saves, and manual flight. Warm WebGL scenes performed zero Canvas
pixel readbacks and zero GPU-to-Canvas compositing calls.

At 1920×1080, matched five-second local probes measured flight render CPU
9.11→1.97 ms, 512-fragment magnet CPU 10.63→2.83 ms (both 60 FPS), and the legal
maximum 4096-fragment magnet CPU 31.96→9.84 ms / FPS 27→60. This is a seeded
renderer comparison on this GPU, not a claim about every player's device.
JSON/screenshot evidence is generated under ignored `qa-output/`.

## Acceptance and next step for planning owner

The owner authorized publication on 14 December 2026. All eleven source jobs
passed in CI `49163309494` at accepted head `2ad7a3a31553368c2215f894c76f2d7f64f6dd9b`;
merge `a18f2df5dd108d51179cf05ded3caadf7f5d2f6f` has the same tree. The compact
artifact activates the full scene by default through `renderer=auto`.

Exact-artifact checks passed direct WebGL ownership, zero scene readbacks and
copies, native/mobile resize and loss fallback, explicit Canvas and missing GL;
a save exported by the previous active build resumed with identical snapshot data.
Pip walked ten tiles from charge 100 to 98 and round-tripped the save exactly.
Fresh Svale/EVA/mining/smelting/Pip/hull, Industry and manual flight passed on the
publication file. `qa/phase4/browser-full-webgl-save.py` and the scene mode of
`browser-gpu-release.py` reproduce these checks. `starter-deck-build.json`,
`RELEASES.md` and the artifact pin in `scripts/format.mjs` record publication.

Physical mobile GPUs remain unverified. Record the integrated/publication
commits and exact CI/live outcome in the sole worklist; no additional roadmap
was created. Other stable editions and all save namespaces are preserved.
