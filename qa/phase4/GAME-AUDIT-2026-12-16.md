# Game audit — 16 December 2026

Three audit agents and the coordinating agent reviewed 16 areas of the game. This is an evidence report for the owner of `Arbeidsplan.md`, not another worklist or release approval.

## Baseline and disposition

- Audited GitHub `main`: `02e0a20ba9cf235f37014dfdc79d07b19b27bfbe` (PR #129, strategic gameplay flow). `git ls-remote origin refs/heads/main` confirmed this SHA at the end of verification.
- Audit checkout: `idle-audit-20261216`, detached at that SHA. The user's original branch remained `codex/quiet-start-work-strip` at `a7870eec08069b3185228d8fdf06cc0e45c5afc5`; its existing untracked audit and patch were preserved.
- Five reproduced product defects are detailed below: one P1 save-lifecycle defect and four P2 input, automation and import-validation defects.
- First review: A5, local saving stops after a cached browser Back return. Portable Save file remains available as a workaround.
- No runtime source, saves, approved assets, published HTML, workflow, or planning file was changed. The only repository deliverable is this report. No commit, push, PR, or deployment was performed.
- Local environment: Windows, Node `24.18.1`, npm `11.16.0`, Python `3.15.2`, Playwright `1.55.0`.

## Reproduced product defects

### A1 — P2: holding a touch turn arrow can turn the ship twice

**Trigger:** in manual flight, hold a turn arrow for 800 ms, then release. One press should issue one quarter turn. On the unchanged Canvas build at 320 × 568, a left press changed heading `0 → 2`, rather than `0 → 3`.

`src/ui/TouchFlightControls.vue:67` turns on pointerdown. Its click handler at lines 34–35 treats `event.detail === 0` as keyboard input, but the actual Chromium touch-generated click also had `detail=0` and `pointerType=touch`. Release therefore dispatches another turn. The 0.3-second turn cooldown in `src/sim/flight.ts:550` has expired by then. The right control has the same structure at line 75.

**Impact:** one held control can rotate the ship 180 degrees and change the intended maneuver.

**Evidence:** `ui/probe-input-results.json` records pointerdown at 1419 ms, then pointerup and click at 2219 ms. The existing `browser-touch-flight.py` also failed at line 94: heading `1 → 3`, where one left turn should produce `0`. Its later viewports and keyboard checks did not execute.

**Acceptance for a correction:** one turn per physical press, including a long hold, while retaining keyboard activation of the buttons.

### A2 — P2: Space on a focused control is intercepted as a flight command

**Trigger:** with manual flight active, focus the bottom Radar button and press Space. Radar stays closed; Enter opens it.

`src/ui/useDeckView.ts:1647` exempts Space only on buttons inside `.radar-map`. The later `session.setFlightKey` branch consumes Space and calls `preventDefault()` for the ordinary bottom dock button.

**Impact:** standard keyboard button activation unexpectedly brakes the ship and fails to open the intended UI. Other moving flight modes use the same Space flight handler, but those modes were source-reviewed rather than separately reproduced.

**Evidence:** the isolated browser probe records `space_opens=false`, `enter_opens=true`; the Space event on Radar was default-prevented, while Enter was not.

**Acceptance for a correction:** focused interactive controls retain native activation; flight shortcuts remain available when focus is on the game surface.

### A3 — P2: preserved legacy Auto ignores the displayed stock target

**Trigger:** restore a compact checkpoint using the preserved legacy Auto state (`machinePriority='normal'`, no industrial `furnace.autoRecipeId`), then select a stock target already satisfied by cargo.

The furnace exposes the target and industrial status at `src/sim/session.ts:2554`, and renders `StockTarget` at `src/ui/FurnaceConsole.vue:354`. Industrial scheduling checks the target at `src/sim/industry.ts:556`; the legacy scheduling path at `src/sim/session.ts:2754` does not.

**Impact:** the furnace spends ore on additional bars despite the selected target, while the automatic status misleadingly says `Off`.

**Evidence:** synthetic stock of 3 iron ore and 2 bars, saved and restored with target 2. The legacy mode reserved `auto-iron-1` on the next tick. An extended probe completed the unwanted batch, leaving 3 bars and 2 ore. The industrial Auto control fixture created no order and correctly reported `Stock target reached`.

**Acceptance for a correction:** both supported Auto states respect the target and show their actual status, preserving existing ore selection and paid orders.

### A4 — P2: malformed imported work counters can poison later saves or lose an order

**Trigger:** import an otherwise valid save with an invalid `director.nextId`, then enqueue ordinary work.

`src/sim/crewDirector.ts:212` checks `nextId` only as a finite nonnegative scalar. It checks individual work IDs as safe integers at line 252, but does not enforce uniqueness or require the next counter to exceed existing IDs. Enqueue uses `this.nextId++` at line 520; selecting an order removes matching IDs at line 840.

**Impact and reproduced cases:**

1. `nextId=1.5` imports successfully. Enqueuing Garden produces order ID `1.5`. Exporting or autosaving that resulting game yields a checkpoint which restoration rejects with `Invalid saved work order`.
2. Existing order ID `1` plus `nextId=1` also imports. Enqueuing Coffee creates another ID `1`; restoring the duplicates is accepted. The next tick selects Garden and removes both matching queue entries, silently dropping Coffee.

These cases require a malformed/imported checkpoint; the audit did not observe normally generated saves producing these counters.

**Acceptance for a correction:** reject nonpositive/noninteger/unsafe counters, duplicate manual order IDs and counters behind queued/active manual IDs before changing the live game. Background jobs intentionally use ID zero; preserve those and valid historical saves.

### A5 — P1: returning with browser Back can permanently stop autosaving

**Trigger:** navigate away from a writable game tab and return with Back when Chromium restores the same page from its back/forward cache.

`src/sim/saveSlot.ts:198` disposes persistence on every `pagehide`, including `persisted=true`. Disposal at line 266 permanently marks the instance disposed and removes autosaving; `open()` cannot reopen it. There is no corresponding `pageshow` recovery. An event-level probe reproduced writable `true → false`, active autosave timers `1 → 0`, and rejected subsequent saves.

**Browser evidence:** full Chromium (`channel='chromium'`, with Playwright's default back/forward-cache disabling argument removed) restored the same JavaScript page ID with `pagehide.persisted=true` and `pageshow.persisted=true` for **both the exact published compact HTML and the current Vue build**. After Back and another 6.2 seconds, the compact journal remained at revision 2 / elapsed 6.5333: only the final pagehide capture had been written. The Vue journal likewise remained at revision 2 / elapsed 6.4333. No subsequent autosave arrived and no page errors were raised. The autosave interval is five seconds.

A strengthened check against the exact compact artifact exported a portable save with live elapsed **13.0667**, while the local journal was still frozen at **6.5333**. Clicking local Save returned `Local save locked or unavailable. Use Save file in Settings.` This directly demonstrates play continuing beyond the last persisted progress. Portable export still works as a workaround.

**Impact:** the returned page loses local checkpoint writing for that surviving instance; further play can be lost on a later reload. This is a save-lifecycle failure in an ordinary navigation path, rather than a malformed-save-only issue.

Earlier headless-shell attempts reloaded instead of caching and therefore did not reproduce it. Full Chromium also successfully cached read-only tabs, which correctly lacked the writer-only disposal handler. Those control results do not negate the owner-tab reproduction. The separate standalone adapter has additional permanent cleanup at `src/preview/main.ts:2368`; no standalone freeze is claimed from the published artifact, which uses the Vue adapter.

**Acceptance for a correction:** a real cached Back/Forward return resumes or safely reacquires the writer lease and periodic saves, handles another tab taking ownership, and preserves the final departure checkpoint without silently disabling persistence.

## Verification and test-quality findings

### Current GitHub browser CI stops at an obsolete HUD expectation

[Main run 49571349543](https://github.com/SamuelGimse/idle-space-game/actions/runs/49571349543) completed with **10 of 11 jobs successful**. The Vue browser job failed at `qa/phase4/browser-minimal-hud.py:54`, which expects two visible startup buttons. It observed five, matching the current documented Radar / Upgrades / Research / Skills / Menu design. Twenty later browser test steps were skipped because the workflow stops subsequent normal steps after failure.

This is a stale acceptance expectation and a coverage gap, not evidence that five buttons are a gameplay regression. The newer `browser-upgrade-dock.py` passed locally at all five configured sizes, including instant upgrades and research gates.

### Roof test rejects a successful context-loss recovery path

`qa/phase4/browser-ship-roof.py:119` accepts only the warning `WebGL scene switched to Canvas. Incomplete GPU scene layer`. Intentional context loss instead produced the valid explicit `WebGL scene context lost` reason from `src/render/gpuDevice.ts:290`.

Before this assertion, the test successfully observed Canvas fallback, roof staying on, and the expected Fit cutaway. Prior preference, zoom, resize and roof-hit assertions passed for the first starter/WebGL case. The remaining matrix and blocked-storage case did not run. Classify this as a brittle assertion, not a demonstrated renderer defect.

### Standalone compact smoke has three failures requiring maintenance or clarification

`node --experimental-strip-types scripts/smoke-starter-industry.mjs` produced **10 passes and 3 failures**. It is separate from the 13 smoke suites configured in `verify`.

- Line 63 seeds one input per recipe, including salvage recipes which now cost two: stale fixture.
- Line 109 assumes special expansion rooms must be unique; current runtime and newer tests intentionally permit repeats: stale expectation.
- Line 183 expects an identical checkpoint immediately after Robot Bay geometry completes. Loading adds `bayRobotDock`, which same-tick live synchronization had not yet added. Industry synchronization runs before construction completion (`session.ts:5125`), while restore performs `sync(true)` (`session.ts:1564`). This demonstrates normalization timing; no resource or progress loss was demonstrated.

Documentation drift: `docs/ship-design/COMPACT-STARTER.md:90` still describes growth to twelve ordinary rooms, while current runtime/tests support further expansion. Reconcile with the planning owner; this report does not change the design.

## Actual checks

| Check | Observed result |
| --- | --- |
| `npm ci` | Passed; 187 packages installed; audit reported 0 vulnerabilities |
| `format:check`, lint, typecheck | Passed in the first aggregate verification attempt, which reached Vitest |
| `npm test -- --maxWorkers=1` with `CI=true` | **553 passed in 79 files**, 133.90 seconds |
| `npm run build` | Passed; 508 modules; `dist/index.html` 24,042.02 kB |
| All 13 smoke suites configured in `verify` | **88 passed, 0 failed**, each run independently |
| Focused economy tests | 35/35 passed across strategic-flow, starter-economy, instant-upgrades and production; overlap the full unit suite |
| Additional reward/research checks | 14 filtered unit tests passed, 12 deliberately unselected; direct unique-sample, progress-credit, active-slot and immediate-upgrade accounting assertions passed |
| Focused save/family/EVA tests | 58/58 passed across 7 files; overlap the full unit suite |
| Detached valid checkpoint roundtrips | **1,830 passed** across 6 edition variants and 5 schedule times |
| Malformed import rejection controls | 12/12 rejected with live state unchanged; A4 documents the counter exceptions |
| Namespace key inspection | 8 edition/mode combinations had distinct journal/lock and database-slot combinations |
| Real browser-cache return | Full Chromium restored writer tabs for published compact and current Vue; reproduced A5's stopped autosaves |
| `browser-gpu-scene.py` | 8 software-WebGL/Canvas comparison groups passed, including clipping, lighting, bounded targets and context-loss fallback |
| `browser-audio.py` | Passed: real OGG decoding/playback after consent, one stable ambient loop, exterior silence, return and mute |
| `browser-upgrade-dock.py` | Passed at 320×568, 390×844, 568×320, 844×390 and 1440×900 |
| Touch input probe | Reproduced A1 and A2 independently against the unchanged built Canvas game |
| Touch / roof broad browser harnesses | Partial failures as explained above; do not claim their complete matrices passed |
| Published compact artifact provenance | SHA-256, byte count, Git blob, package lock, source tree and source ancestry all matched metadata |

The first `CI=true npm run verify` was deliberately stopped during Vitest after timing failures while concurrent browser/software-GPU tests were running. The serial rerun passed all 553 tests; remaining components were then completed independently. **The interrupted aggregate command is not claimed as a local pass.** Exact-main GitHub full verification and smoke jobs passed separately. Focused reruns overlap the 553 tests and are not additional unique tests.

Published artifact metadata pins source `adb7d9c3f513378b83fea9d2bd5cfbc8fb7c0eb5` and explicitly records `browserSmoke: "not run for this build"`. Artifact provenance passed; this does not establish a fresh full browser acceptance of that HTML or prove the current live Pages deployment.

## Coverage across 16 audit areas

| Area | Evidence and result |
| --- | --- |
| 1. Starter bootstrap and repair progression | Starter economy tests and fresh 42d progression smoke passed; no new soft lock demonstrated |
| 2. Resource reservation, custody and cancellation | Production tests passed; physical delivery, reservation rollback and partial trips reviewed |
| 3. Automation and stock targets | Strategic-flow tests passed; additional saved-mode probe found A3 |
| 4. Craft chains and research gates | Planner admission/order/rollback reviewed; focused tests and browser research gate passed |
| 5. XP, rewards and sample research | Progress-delta crediting, instant receipts and unique sample/active-slot handling reviewed; no additional proven exploit |
| 6. Robots and industry expansion | Unit coverage passed; standalone smoke exposed two stale fixtures and one normalization difference |
| 7. Valid save/load and edition compatibility | 1,830 exact detached roundtrips passed, plus save/migration unit coverage |
| 8. Malformed imports and atomic rejection | 12 rejection controls passed; A4 exposes counter and uniqueness gaps |
| 9. Save namespaces, writer lifecycle and recovery | Eight namespace combinations isolated; real owner-tab cache return reproduced A5; read-only controls resumed |
| 10. Family scheduling and actor interruption | Activity, journey and meal tests passed; roundtrips sampled breakfast/work/bedtime schedule boundaries |
| 11. Flight navigation and keyboard input | Unit coverage passed; A2 reproduced; hidden/blur release and turn-collision guards reviewed |
| 12. Mobile touch and UI access | Five-size dock acceptance passed; A1 reproduced; broad touch matrix stopped at its failure |
| 13. EVA/mining interaction and delivery | EVA unit coverage passed; flight locks, airlock ownership, route/recall and delayed custody guards reviewed |
| 14. Rendering, roof and fallback | Eight actual Chromium parity groups passed; roof matrix stopped at its stale warning assertion; cache/framebuffer budgets reviewed |
| 15. Sound consent and silence | Native audio browser check passed; visibility, event cooldown and voice-limit paths reviewed |
| 16. Build, CI, release provenance and dependencies | Unit/build/smoke checks passed; stale HUD gate blocks later CI coverage; six artifact provenance checks passed; dependency audit reported no vulnerabilities |

## Reproduction evidence and handoff

Evidence root: `idle-audit-evidence-20261216/`.

Run the additional defect probes from PowerShell after `npm ci` and `npm run build` in the audit checkout:

```powershell
python idle-audit-evidence-20261216/ui/probe-input.py
node --experimental-strip-types idle-audit-evidence-20261216/economy-stock-target.mjs
node --experimental-strip-types idle-audit-evidence-20261216/saves/malformed-id.mjs
node --experimental-strip-types idle-audit-evidence-20261216/saves/malformed-id-collision.mjs
python idle-audit-evidence-20261216/saves/bfcache-full-owner.py
python idle-audit-evidence-20261216/saves/bfcache-progress-loss.py
```

Supporting files include `tests-serial.log`, `smokes.log`, `verify.log`, `npm-ci.log`, `artifact-check.json`, `audio-browser.log`, `upgrade-dock-browser.log`, `economy-stock-target.log`, `economy-smoke-starter-industry.log`, `economy-xp-reward-focused.log`, `economy-reward-integrity-probe.log`, `ui/probe-input-results.json`, `saves/bfcache-progress-loss.log`, and the save probe sources. Browser harness screenshots are ignored under the audit checkout's `qa-output/`.

Planning-owner handoff: audited SHA `02e0a20ba9cf235f37014dfdc79d07b19b27bfbe`; changed repository file `qa/phase4/GAME-AUDIT-2026-12-16.md` only; audit complete, product acceptance remains open for A1–A5 and the incomplete browser matrices. Next step is to triage these bounded findings into the existing UI, automation and save work in `Arbeidsplan.md`, giving the save-lifecycle defect first review, then implement and rerun the relevant complete matrices. No release approval is implied.

Limits: source review and automated synthetic fixtures are not an exhaustive game audit. No physical phone/tablet, Safari/iPad, hardware-GPU performance acceptance, extended uninjected campaign, human game-feel review or fresh live Pages verification was performed. Ordinary checkpoint roundtrips passed; browser lifecycle A5 and malformed-import A4 are separate failure paths. Existing GitHub campaign results are evidence for their exact commit, not a fresh local campaign.
