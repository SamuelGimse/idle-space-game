# Classic flight restoration — 15 December 2026

Owner request: restore the flight controls used before gradual ship-relative
steering. This is a handoff to the owner of `Arbeidsplan.md`, not a new worklist.
Implementation branch: `codex/restore-classic-flight`, based on main
`679ce5ac0b1e63ec6d57b3b16dcc1663ceea0690`.

## Behavior and compatibility

WASD and the four touch arrows apply screen-axis thrust regardless of heading.
Q/E and curved touch arrows perform one immediate 90° turn per press, retaining
the turn cooldown and whole-sweep collision check. Release coasts; Space and
the centre touch button brake. The existing 12 m/s base speed, acceleration,
cargo handling, upgrades, autopilot and compact UI remain.

Fractional geometry remains because saves from the replaced controller can have
arbitrary headings. Loading preserves position, heading, velocity, inventory,
machinery and paid work; legacy angular records are validated, then released.
The next save no longer writes retired angular input. No save namespace change
or reset is used.

## Changed files

- `src/sim/flight.ts`: classic thrust and immediate turns; angular-save migration.
- `src/ui/TouchFlightControls.vue`, `src/ui/useDeckView.ts`, `src/ui/DeckView.vue`
  and `src/preview/main.ts`: restored input and help text.
- `tests/ship-steering.test.ts`, `tests/propulsion.test.ts` and
  `tests/starter-probe.test.ts`: movement, coast/brake, turn safety, loaded
  production and legacy/fractional save regressions.
- `qa/phase4/browser-touch-flight.py`, `qa/phase4/browser-deep-space.py` and
  `scripts/smoke-starter-industry.mjs`: restore the real input expectations.
- `docs/ship-design/COMPACT-STARTER.md`, `docs/RELEASES.md` and the historical
  steering handoff: document the current controls and superseded behavior.

## Validation and acceptance

`npm run verify` passed without relaxed timeouts: format, lint, Vue/TypeScript,
532 tests in 77 files, Vite build and all 13 configured smoke suites. The full
suite includes the played-save regression with a paid production order.

Source browser checks passed: real multi-touch at 320×568, 390×844, 844×390 and
768×1024, plus desktop keyboard, exported fractional-save migration and brake.
Touch cancellation, capture, hidden/blur/menu release, once-per-press turning
and heading reload passed. Deep Space courses, orbit, EVA and save migration
also passed.

The exact compact artifact passed minimal target/Settings/flight and real
available-material furnace/crafting Auto at 320×568, 390×844, 844×390 and
1440×900. Roof preference, automatic cutaway, reload and blocked storage passed
in WebGL2 and Canvas at 390×844 and 1440×900. A byte-identical artifact copy
passed automatic full-scene WebGL2 drawing, resize, explicit Canvas,
unavailable-GPU and context-loss fallback. Commands and scope are recorded in
`docs/starter-deck-build.json`; local logs are in `qa-output/classic-flight-*`.

PR [#123](https://github.com/SamuelGimse/idle-space-game/pull/123) merged source
`c5f61478cf00f103672d5917e38856c063c59459` as
`a3bed9c19cafa5995c44f9a108fc43f22162b9e8`. CI run
[49420229811](https://github.com/SamuelGimse/idle-space-game/actions/runs/49420229811)
passed the standalone single-worker test matrix, format, lint, typecheck, build
and smoke jobs. Its parallel full verify hit the unchanged 5000 ms limits in
`basic-propulsion` and `humanoidBot`, with no assertion failure. The publication
therefore makes `vitest.config.ts` use one worker in CI, matching the existing
test matrix; development parallelism, workload and timeouts remain unchanged.
The repeated `CI=true npm run verify` then passed all 532 tests, 88 smoke tests,
format, lint, typecheck and build with default timeouts. Applying the documented
publication transforms to that repeated build reproduces the exact artifact
bytes below.

## Publication and next step

The compact artifact is rebuilt from the source above, with only starter/live
layout flags, source meta tags and renderer-auto URL bootstrap added. The normal
`idle-space-game` save namespace is preserved. Other published HTML editions
and approved assets are untouched. Publication files are
`docs/starter-deck.html`, `docs/starter-deck-build.json`, and its Git blob pin in
`scripts/format.mjs`.

- Artifact SHA-256: `a9433224567a8f7307d8c6282d6e0e250c9d955158ebbc5c98c063eeb7bf7e1a`.
- Git blob: `2f5d47fcd4e5d7a3dfd891b71c29946977518dc6`; 24,015,122 bytes.
- Acceptance: source regression and exact-artifact checks above pass. Remote
  publication and live results are reported in the owner's chat after push;
  publication CI runs separately and must not be assumed green from local checks.
- Next owner step: physical phone/iOS playtest of the restored flight feel.
