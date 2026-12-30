# Five audit fixes — 16 December 2026

Task branch: `codex/fix-five-audit-bugs-20261216`. The audit started at main
`02e0a20ba9cf235f37014dfdc79d07b19b27bfbe`; the fixes were rebased onto
`d6bbdf02d9819a63d5e766d432e7147f43884951` after the approved asteroid health-drop
release landed during verification. That release and its updated HUD assertions
are preserved.
Three agents implemented and reviewed the save, input and automation fixes;
the coordinating agent implemented manual-order validation and integrated verification.
This is a bounded handoff to the owner of `Arbeidsplan.md`, not a new worklist.

## Resulting behavior

- **Autosave after browser Back:** cached pages capture the final journal and suspend
  persistence rather than disposing it. Pending writes finish before that specific
  writer lease is released. On return, the page reacquires an available lease and
  validates the newest checkpoint before enabling saves. Another writer keeps exclusive
  ownership; a cached reader retains its separate in-memory game while it remains
  read-only, and adopts the newest checkpoint only if it gains write access. Stale
  asynchronous work cannot revive a disposed page or release a newer lease. The
  standalone adapter retains its scene and controls during cached navigation.
- **Touch turning:** the turn buttons distinguish a pointer-generated click from native
  keyboard activation. Holding a touch past the turn cooldown issues one quarter turn.
- **Focused keyboard controls:** Space/Enter retain native activation on controls in
  both adapters. Editors and ARIA widgets retain their keys. Flight key release and
  Escape behavior remain available, and WASD/Q/E still work immediately after clicking
  into manual flight.
- **Legacy Auto stock targets:** preserved saved Auto modes use the same target check
  as industrial automation, retain their chosen ore and priority, and display their
  actual status. Pending output excludes units already delivered. Existing paid work
  and batch sizes are retained; an admitted whole batch can finish above the target.
- **Malformed manual-order imports:** restoration rejects invalid counters, duplicate
  queued/active manual IDs and counters which would reuse an ID before mutating the
  live session. Legitimate background ID zero is retained. Exhausted safe counters
  cannot allocate an unsafe next ID.

Save schema, namespace keys, prices, approved assets and published HTML are unchanged.
These are source fixes; the current published game is not rebuilt by this task.

## Validation

The completed browser-cache regression covers six real full-Chromium scenarios:
writer, reader and takeover for both Vue and the generated standalone game. It checks
the same cached JavaScript page identity and persisted navigation events, automatic
and manual saves, repeated Back, portable export, read-only protection, newer checkpoint
adoption and later ownership reacquisition. All six passed with no page errors.

The input browser suite passed at 320×568, 390×844, 844×390 and 768×1024.
It also passed desktop native manual-entry, focused Space/Enter, key release after
focus change, editable/ARIA controls, body braking and Escape checks, plus the
mirrored standalone keyboard controls. The minimal HUD suite passed at 320×568,
390×844, 844×390 and 1440×900, checking the current five named dock controls.

On the integrated source, `CI=true npm run verify` passed in full: formatting,
zero-warning lint, strict Vue/TypeScript checking, **592 unit tests in 83 files**,
the Vite build, and **88 tests across all 13 configured smoke suites**. The unit
run took 111.51 seconds. The standalone build also passed. Detailed output is in
`verify-final-reader.log` and `build-offline-final-reader.log` in the evidence directory.

Journal-observation waits in the touch regression skip redundant presentation frames
while retaining catch-up settling. Native touch/mouse hold, tap, release, coasting,
braking and lifecycle timings, all viewports and all assertions are retained.

Reproduce from Node 24 with the checked-in dependencies:

```powershell
npm ci
$env:CI = 'true'
npm run verify
npm run build:offline
python qa/phase4/browser-bfcache.py
python qa/phase4/browser-bfcache.py --artifact Idle-Space-Game-Steg-42c.html --query starter=1 --adapter standalone
python qa/phase4/browser-touch-flight.py --standalone Idle-Space-Game-Steg-42c.html
python qa/phase4/browser-minimal-hud.py
python qa/phase4/browser-station-work.py
```

The cache regression uses full Chromium (`channel='chromium'`) with Playwright's
default cache-disabling argument removed. The ordinary headless shell does not
reliably exercise this navigation path. Browser jobs in `phase4.yml` now run the
cache regression for both adapters and the focused standalone keyboard regression.
The existing Vue touch/keyboard step runs immediately after the cache regression,
so these regressions execute before the later general station checks.
The inherited HUD assertion checks the current five named dock buttons. The station
browser test now addresses the separate Materials required and Technology benefits
lists by accessible name; its old `.inputs` selector matched both and stopped the
main browser job before later regressions could run. Its settings check also uses
the current direct upgrade button and Settings/Crafting tabs. Product behavior is
unchanged by these assertion corrections.

### Separate browser acceptance blocker

The supplemental `browser-station-work.py` run passed all six portrait station cases
at 320×568 and 390×844, including research, visible costs, real queues, direct upgrades,
Settings/Crafting navigation and automatic-product selection. It then failed the
initial primary-action visibility assertion at 844×390: the action's top was
431.78125 px and its height 44 px, below the 390 px viewport. The assertion remains
intact. `StationWork.vue` and its layout were not changed by this task.

The main branch's [browser job](https://github.com/SamuelGimse/idle-space-game/actions/runs/49837399604)
was already failing earlier in the same station harness because of the ambiguous
list selector. The selector/navigation corrections reveal the landscape acceptance
issue; they do not fix or accept that layout. Full station/browser acceptance is
still blocked, independently of the five targeted regression results. Exact local
output: `station-work-integrated-final.log` in the evidence directory.

New unit regressions are in `tests/persistence-lifecycle.test.ts`,
`tests/manual-order-restore.test.ts` and `tests/legacy-auto-target.test.ts`.
Existing save, progression, production, family, flight and industry tests are retained.

| Fix | Runtime sources | Regression coverage |
| --- | --- | --- |
| Cached autosave and reader preservation | `src/sim/saveSlot.ts`, `src/preview/main.ts` | Lifecycle unit tests and `browser-bfcache.py` |
| One touch turn per press | `src/ui/TouchFlightControls.vue` | Native touch, mouse and keyboard cases in `browser-touch-flight.py` |
| Focused keyboard controls | `src/ui/useDeckView.ts`, `src/preview/main.ts` | Vue and standalone keyboard cases in `browser-touch-flight.py` |
| Legacy Auto stock targets | `src/sim/session.ts`, `src/sim/industry.ts` | `legacy-auto-target.test.ts` |
| Safe imported manual IDs | `src/sim/crewDirector.ts` | `manual-order-restore.test.ts` |

All six final cache scenarios, including divergent reader preservation, passed after
the final runtime change. Logs: `bfcache-vue-final-reader.log` and
`bfcache-standalone-final-reader.log`. The complete input and HUD runs passed;
see `touch-flight-integrated.log` and `minimal-hud-integrated.log`.

Local detailed logs: `C:/Users/Bruker/.codex/worktrees/idle-five-fixes-evidence-20261216/`.
No physical phone/tablet, Safari/iPad or hardware-GPU acceptance is claimed. Review,
integration and any later publication remain separate from this source handoff.
