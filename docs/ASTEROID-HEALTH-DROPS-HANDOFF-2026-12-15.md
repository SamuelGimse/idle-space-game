# Asteroid drops follow lost health

Bounded owner request: asteroids should drop resources when hit, controlled by
their remaining life. Based on main `02e0a20ba9cf235f37014dfdc79d07b19b27bfbe`
on `codex/asteroid-health-drops`. No changes to automatic cruising, flight controls,
approved assets or published HTML.

Compact starter asteroids release whole ore units in proportion to cumulative
health lost. At half health, roughly half the yield is outside the asteroid;
fractional beam damage accumulates toward the next unit. The final hit releases
the remainder. Drops emerge just beyond the impacted surface and move outward,
using the existing physical fragments, magnet, buffer and unloading system.
No hit credits ship inventory directly. Comet, wreck and legacy-edition mining
retain their existing yield behavior.

Universe depletion is updated when each unit leaves the asteroid. Other miners
and extraction reservations share that same finite stock. Fragment ordinals
continue across hits and delivery batches. Delivered batches compact immediately
into a cumulative prefix receipt, freeing the bounded registry before destruction.
Overkill, simultaneous shots and loading cannot emit those units again.

Compact cannon snapshots now write version 4; versions 1–3 still load. Version 4
validates partial health, consumed stock, active identities and delivered prefixes
together. Older damaged saves retain their current health and contents on load;
their next hit releases the accrued share. There is no retroactive inventory award.

Changed runtime: `src/sim/miningCannon.ts`, `src/sim/physicalMining.ts`.
Regression coverage: `tests/asteroid-health-drops.test.ts`, updated old recharge
fixture in `tests/miningCannon.test.ts`, and
`qa/phase4/browser-asteroid-health-drops.py`. Current player-facing behavior is
recorded in `docs/ship-design/COMPACT-STARTER.md`.

Acceptance evidence (Node 24.18.1):

- `CI=1 npm run verify` passed: format, lint, Vue/TypeScript, 561 tests in 80
  files, Vite build and 88 smoke tests across all 13 configured suites.
- `npm run build:offline` passed.
- The focused mining group passed 50 tests covering cannon, physical collection,
  drones, comets and the new health-based yield cases. The final full verification
  also includes the delivered-prefix replay rejection.
- `browser-asteroid-health-drops.py` passed a real in-flight projectile, a living
  asteroid at 3/4 health with two physical ore drops, unchanged storage, and actual
  save-file download/import. Canvas 2D and WebGL2 each passed at 390×844 and 844×390.
  These are headless Chromium checks, not physical-phone acceptance.

The owner accepted publication with **Publiser** on 16 December.

Source CI [49637635804](https://github.com/SamuelGimse/idle-space-game/actions/runs/49637635804)
passed all nine code, full-verify, smoke, offline and GPU jobs on
`42bd88d19c21627653d1b2470b4753893e7a5e8d`. Both broader browser jobs stopped
at the same fresh-progression radar assumption: the new surface drops leave the
ship west of the former central burst, with silicates just outside radar range.
The saved failure ledger confirmed all eight iron units delivered correctly.
The test now surveys north using the public cruise controls before selecting
silicates. The entire fresh progression then passed locally through mining,
smelting, Workshop, Pip, corridor and hull room construction.

The prior main's browser job also contained a stale two-button HUD expectation.
Its check now requires the approved five named dock controls; all four viewport
cases passed locally. No runtime behavior was changed for either test correction.
The asteroid browser script accepts an artifact path or live URL for release QA.
