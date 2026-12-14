# Continuous manual ship steering — 14 December 2026

The owner requested the previous controls on 15 December. The [classic-flight
handoff](CLASSIC-FLIGHT-HANDOFF-2026-12-15.md) supersedes this control policy;
fractional geometry remains for saves from this version. This report records
the earlier implementation.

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

## Owner-authorized publication

The owner requested “Publiser så jeg kan prøve”. Publication source is
`1a4a6d7869a2b0eb531cb2740a2dc982bc913797` on `codex/publish-ship-steering`.
The steering implementation was cherry-picked onto current main
`bf9481f`, preserving the latest roof, reward payoffs, skill trees and 55%
ambient-light default. Unpublished changes from the earlier quiet-start branch
are not included in this publication.

The integrated source passed full formatting, lint, Vue/TypeScript checking,
Vite build and 516 tests in 75 files with one worker and unchanged test timeouts.
All thirteen configured smoke suites passed (88 tests). The exact compact
artifact passed touch controls at 390×844 and keyboard steering at 1440×900,
including coasting, settled angular velocity, saved fractional headings and
braking. Roof checks passed both sizes with WebGL2 and Canvas, and the exact
artifact also passed automatic GPU, resize, unavailable-GPU and context-loss
fallback checks.

Release SHA-256:
`a805b2337f7d9dbd9cdd980739cb4c1dfe47b9aa45be41fb2a2a66cf6add5eed`.
The normal compact save namespace is retained. Publication files are
`docs/starter-deck.html`, `docs/starter-deck-build.json`, `docs/RELEASES.md`, the
artifact pin in `scripts/format.mjs`, and this handoff. Physical-device handling
and final play-feel acceptance remain the owner's next step. Deployment and live
byte verification are reported with the publication commit in the final handoff.

## Live verification

Publication commit: `7399a9095ed6966ff39c1bf9774c2caa00c4e85e`, verified on
remote main. [Pages deployment 49404727456](https://github.com/SamuelGimse/idle-space-game/actions/runs/49404727456)
succeeded. The actual Pages path includes `docs/`:
[Play the published ship steering](https://samuelgimse.github.io/idle-space-game/docs/starter-deck.html?v=7399a90).

The live 24,002,788-byte HTML matches the accepted SHA-256 exactly. Both the
390×844 touch and 1440×900 keyboard scenarios passed against that HTTPS URL.
The remote format, lint, types, unit tests, build, full verification and independent
smoke jobs passed; the longer browser/industry jobs were still running when
checked. No full-CI completion is claimed here.

The existing Deep Space moving-flight fixture now holds W for thrust, matching
the new controls. Its speed, manual-to-autopilot handoff and moving orbit-capture
assertions are unchanged and passed locally. This QA/documentation follow-up
does not change the published application bytes. The planning owner can now
record the publication SHA and automated acceptance in `Arbeidsplan.md`; the
owner's next step is trying the steering in the live game.
