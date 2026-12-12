# Mining Cannon — isolated model handoff (#23)

Historical first-model handoff. The integrated opt-in candidate is described in
[MINING-CANNON-PLAYTEST.md](MINING-CANNON-PLAYTEST.md).

User decisions, 12 December 2026: automatic firing; deliberately slow initial
cadence, low precision and short range; upgrades require progressively more
material and actual work time. Publish only when the feature is complete.

The typed model is deliberately not wired into the running game while #2 and
the shared bootstrap are open. It uses actual Universe depletion and Inventory
reservations. The existing prototype and published builds are unchanged.
It cannot be run simultaneously with prototype asteroid mining in a live session.

## Candidate tuning (not a final economy decision)

| Level | Interval (s) | Travel range (world px) | Aim spread (± degrees) | Damage | Granted W | Iron bars for level | Work (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 15 | 160 | 65 | 1 | 30 | 0 | 0 |
| 2 | 13 | 210 | 55 | 1 | 30 | 2 | 30 |
| 3 | 11 | 270 | 45 | 1 | 30 | 4 | 60 |
| 4 | 9.5 | 340 | 38 | 2 | 35 | 7 | 100 |
| 5 | 8 | 420 | 30 | 2 | 35 | 11 | 150 |
| 6 | 6.5 | 510 | 24 | 2 | 40 | 16 | 220 |
| 7 | 5.5 | 610 | 18 | 3 | 40 | 22 | 310 |
| 8 | 4.5 | 720 | 13 | 3 | 45 | 29 | 420 |
| 9 | 3.5 | 840 | 9 | 4 | 45 | 37 | 560 |
| 10 | 3 | 970 | 5 | 4 | 50 | 46 | 720 |

Use iron bars rather than the finite five starter scrap; other materials
are not yet part of the approved economy. Actual accuracy is geometric,
not a fake hit percentage: dispersion plus distance determine hits.
Range is measured from the real muzzle to the asteroid surface; actual
projectile travel cannot exceed the level's range.

Auto targets the nearest in-range asteroid with stable ID tie-break.
Shots use deterministic per-shot dispersion and swept collision. Wrecks
and planets block a shot but take no damage. Power loss prevents new shots
and pauses cooldown; existing projectiles and fragments keep moving.
Lethal hits emit exactly the remaining ore as uniquely identified fragments,
never as inventory. The finite registry stops destruction rather than losing
material. Save state includes active projectiles, partial damage, fragment
motion, emission counts, firing sequence and pending upgrade stages.

Upgrade orders reserve bars, then withdraw at physical pickup, deliver
through the carrier adapter and progress only during scheduled work.
Cancellation is supported before pickup; carried material must be delivered
and work resumed, not refunded or charged a second time. The future
scheduler must validate worker identity, actual route and station arrival.

## Remaining integration and publication blockers

- Review muzzle location against #18 geometry and the starter hardware.
- Integrate a finite magnetic intake buffer and physical delivery (#23), plus
  the approved bootstrap path from #60. Do not bypass storage/cargo gates.
- Route the model through the fixed-step CrewSession, allocate real shared
  power, use existing worker/scheduler and capacity reservations for upgrades,
  and enforce exclusive ownership of asteroid extraction.
- Wire the versioned snapshot into detached session validation; the model
  snapshot alone is not a game save migration.
- Render physical projectiles and fragments and implement the separate
  Cannon menu in Vue and offline using the same model and approved art.
- Verify the existing Node 24 CI, real actor/browser/physical mining tests,
  legacy saves and fresh bootstrap; phase 4 acceptance remains open.
- No promotion of candidate or stable Pages release until complete.

Existing code-rule files named in LLM-ENTRY are absent. Follow actual
eslint.config.mjs, .prettierrc.json and TypeScript configuration; do not
weaken them or report unrun checks as passed.
