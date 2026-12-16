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

## Accepted compact publication

PR #130 merged as `4c618a91fd18c16ba10bd2218660b74220889acd`. The release is
built from that exact main source. Its runtime, tests and build configuration
match the verified `42bd88d` source; the follow-up only adjusts QA and this handoff.
The compact wrapper adds the existing starter/live flags, renderer-auto bootstrap
and source meta tags. The normal save namespace and other published editions remain.

- Artifact: 24,043,222 bytes.
- SHA-256: `953b4c94762be3178dfa50c38a6986404fccbe3f196c0f0c5c0818dc95b311d2`.
- Git blob: `1f0122ea784c16a81074675d8311803aad9cca70`.
- The exact release passed asteroid impact, surface drop and portable-save checks
  in Canvas 2D and WebGL2 at 390×844 and 844×390.
- Exact-release dock, instant payment, research lock and save/load checks passed
  320×568, 390×844, 568×320, 844×390 and 1440×900.

Publication files are `docs/starter-deck.html`, `docs/starter-deck-build.json`,
its pin in `scripts/format.mjs`, `docs/RELEASES.md` and this handoff. The source
follow-up CI is [49836369727](https://github.com/SamuelGimse/idle-space-game/actions/runs/49836369727);
its completed code jobs passed, while the broader browser jobs were still running
when the artifact was prepared. Deployment and live hash/browser verification
follow the publication push and are reported in the owner chat.

Next owner step: playtest extraction pacing on a physical phone. No balancing
change to asteroid health or total resource stock is included.
