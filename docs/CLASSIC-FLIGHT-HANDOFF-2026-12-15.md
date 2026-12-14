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

Source browser checks and the exact publication checks are recorded below in
the publication follow-up. Physical phones and iOS require owner playtesting.

Next step: finish touch/keyboard and course/EVA browser checks, then publish the
verified current-source compact artifact for the owner's requested rollback.
