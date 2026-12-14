# Continuous manual ship steering — 14 December 2026

Implementation commit: `da8889fad7e9ec7ec0176e58e3e1a94444d9bbe7` on `codex/ship-steering`.
Development base: `3d7c25169d3876269b5b38697bd32c8fd36ddb02`, preserving the current
quiet-start branch and incorporating main `4c4036d`. The original checkout's
uncommitted work was left untouched. This report is a handoff to the owner of
`Arbeidsplan.md`, not a separate worklist.

## Result

Compact manual flight uses W/S for bow-relative forward/reverse thrust and A/D
or Q/E for held left/right steering. Touch arrows use the same commands. The
ship gains and sheds angular speed gradually; cargo mass slows its handling.
Existing velocity persists, so applying thrust through a turn bends the course
instead of instantly redirecting travel. Space stops thrust and steering.

The shared geometry now supports fractional quarter-turn headings. Collision
scanlines conservatively cover rotated pixels while preserving module gaps;
the orientation cache is bounded. Whole-sweep clearance still blocks unsafe
rotation. Cannon aiming, exterior points, EVA/drone transforms and the forward
survey light share the continuous heading. Saves retain partial headings and
in-progress turn commands, and still accept earlier quarter-turn saves.

The original bridge/legacy controls and automated route controllers retain their
earlier behavior. Held thrust before reaching the pilot seat is preserved.
Stable HTML releases and approved assets were not republished or edited by this
implementation.

## Changed files

- `src/sim/flight.ts`
- `src/sim/shipGeometry.ts`
- `src/sim/physicalMining.ts`
- `src/sim/deepSpaceExpedition.ts`
- `src/ui/TouchFlightControls.vue`
- `src/ui/DeckView.vue`
- `src/ui/useDeckView.ts`
- `src/ui/FlightInstrument.vue`
- `src/preview/main.ts`
- `tests/ship-steering.test.ts`
- `tests/propulsion.test.ts`
- `tests/starter-probe.test.ts`
- `scripts/smoke-starter-industry.mjs`
- `qa/phase4/browser-touch-flight.py`
- `docs/ship-design/COMPACT-STARTER.md`
- This handoff.

## Verification and acceptance

Node 24.18.1 / npm 11.16.0; `npm ci` passed. Full formatting and lint passed,
followed by changed-source formatting/lint checks after the final adjustments.
Full Vue/TypeScript checking and the Vite production build passed.
`npx vitest run --maxWorkers=2` passed all 507 tests in 74 files on the final code.
The initial default-concurrency run had timing failures; limiting worker count
kept the existing test timeouts and assertions unchanged.

All thirteen standard smoke commands from `npm run verify` passed, 88 tests in
total. The extra starter-industry script passed its updated gradual-turn,
save/reload, EVA repair and collision scenarios, but finished 9/13: four existing
fabrication/construction failures also reproduce on the untouched development
base. Those are not steering regressions. The initial `npm run verify` invocation
did not complete green; its gates were subsequently exercised separately.

Chromium touch checks passed at 320×568, 390×844, 844×390 and 768×1024: combined
thrust/steering, brake, capture/cancel, hidden/blur/menu release, partial headings
and reload. Desktop keyboard checks passed at 1440×900 on the final production build,
including curved travel, settled steering, explicit save-file export and braking.
The desktop fixture waits for restored manual mode before sending input; its
assertions read explicit save exports rather than a potentially pending autosave.
Local logs and captures are retained under `qa-output/ship-steering/` and
`qa-output/touch-flight/`.

Acceptance: automated implementation checks passed; owner handling/play-feel
acceptance and physical-device performance testing remain outstanding. No stable
publication was performed. Next step: playtest the steering and turn rate, then
have the planning owner record acceptance and decide on publication.
