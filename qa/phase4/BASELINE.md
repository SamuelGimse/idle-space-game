# QA #2 — Phase 4 baseline

Date: 2026-12-11. Status: partial verification, acceptance blocked. This is an evidence record,
not a roadmap, release, gameplay change, or Planner approval. Scope coordinated in issue #1.
All new test files live under this QA directory; existing tests and source are untouched.

## Immutable inputs

| Target | Commit or Git blob SHA-1 |
| --- | --- |
| Main (42c TypeScript/Vue) | `68d35b6a4099b053979e0daebe39252253000849` |
| Recovery (reference modules, not typed source) | `b4b6d39b8fcf6405b69130b47c94646b3599dcac` |
| Stable 42d `docs/index.html` | `50b782823727bb5e69f3ef2c82278f5f2eba3ec6` |
| Stable Legacy `docs/legacy.html` | `78584222e6dd46fd095ec1f1cf43f3e39ce89c06` |
| Experimental 42e `docs/42e-meals.html` | `8950cc33948829828f2340b1f20aad94e44506e0` |
| 42d save module | `95c5f7c96907074f85fb3504679435619de8d7cc` |
| 42e save module | `6d76e595ccbd8a482d6a15b1eccaeacd93dee109` |

Main was rechecked before branch creation. GitHub tree responses were not truncated. Fresh
metadata comparison: 65/65 stable and 66/66 experimental recovery module entries match
their manifest Git blob SHA-1; both published paths match the manifest; all three HTML
blob IDs match between main and recovery. Six changed modules between 42d and 42e:
crewDirector, domesticFood, ellieRoutine, saveSlot, session, preview/main. One added:
domesticMeals. No removed modules. This verifies repository metadata/identity, not
live deployment, browser behavior, or fresh extraction of all embedded HTML bytes.

## Environment and new results

Linux Debian 13 container; Node 22.16.0; npm 10.9.2; global TypeScript 5.8.3;
Chromium 144.0.7559.96; Python 3.13; Playwright 1.57.0.
Repository target is Node 24 and pinned TypeScript 5.9.3, not the local toolchain.
Git clone/ls-remote failed (DNS: Could not resolve host github.com). GitHub connector
can read and commit repository files, but cannot install dependencies or execute a
full checkout. The two save modules were reconstructed locally from fetched text,
then verified byte-for-byte against their Git blob SHA-1 before execution.

| New check | Result | Scope |
| --- | --- | --- |
| Main/recovery tree and manifest comparison | PASS | 131 module entries, three HTML identities |
| `node --test qa/phase4/storage-module.mjs` | PASS: 16/16, 0 failed | Exact two save modules with a minimal fixture session; 8 tests each |
| `python -m py_compile qa/phase4/browser-storage-module.py` | PASS | Python syntax only |
| `python qa/phase4/browser-storage-module.py recovery` | BLOCKED | Both module SHA checks passed. Chromium started; first real HTTP navigation failed: net::ERR_BLOCKED_BY_ADMINISTRATOR. No IndexedDB/Web Locks/UI behavior reached. |
| Node 24, npm ci, npm run verify | NOT RUN | Required runtime/dependencies and checkout unavailable |
| Separate offline build, Vite and game browser tests | NOT RUN | Checkout/dependencies/HTTP browser policy |
| Actual deployed GitHub Pages | NOT RUN | Files identified, deployment not tested |

Fresh Node checks cover checkpoint revision/backup, invalid envelopes, newest valid
record, corrupted newest state fallback, rejection preserving fixture state, valid
portable import, malformed/oversize/version/layout/fixture-invalid import, and slot/
journal/lock naming. The fixture's restore method validates a tiny synthetic state;
these checks DO NOT validate CrewSession, IndexedDB, actual locks, actual game saves,
or real actors. The browser harness uses a disposable persistent browser profile and
real loopback HTTP; its first navigation was blocked. Subsequent assertions remain
unexecuted. The harness is proposed for review, not a passing browser acceptance suite.

Historical evidence, not rerun: STEPS-42D.md reports 91 core smoke tests, offline
Chromium checks and a failed full verify due to unavailable ESLint. The experiment
README records 13 passing mock/patch tests. Neither establishes current Vue acceptance.

## Reproduce on a capable machine

Use a clean QA checkout and a separate pinned recovery worktree. Never test using a
player's browser profile or overwrite the stable/experimental HTML entry points.

```sh
git fetch origin
git worktree add --detach ../idle-space-recovery b4b6d39b8fcf6405b69130b47c94646b3599dcac
nvm use 24
node --version
npm --version
npm ci
npm run verify
npm run build:offline
node --test experiments/42e-meals/test-*.mjs
IDLE_SPACE_RECOVERY_ROOT=../idle-space-recovery/recovery node --test qa/phase4/storage-module.mjs
python qa/phase4/browser-storage-module.py ../idle-space-recovery/recovery
```

Use installed Chromium/Playwright (a fresh virtual environment). Record each
command, exit status, full output, OS/browser version and exact git rev-parse HEAD.
Run individual format/lint/typecheck/test/build/smoke scripts if verify stops early;
do not report unexecuted downstream stages as failed/passed. Run the existing
browser-42c.py against generated offline 42c at baseline; browser-42b.py can use the
legacy build via IDLE_SPACE_TEST_HTML. Old tests referencing earlier generated HTML
names need matching artifacts; do not rename 42c to 42 and claim equivalence.
Run published HTML via an actual HTTP server serving docs/ (all three paths on one
origin), built Vue via its own HTTP origin, and generated offline HTML separately
using its own test origin/profile. Repeat actual browser matrix on exact candidate
SHA when handed off; a recovery fixture test cannot replace a real game test.

## Actual game acceptance matrix (open)

P = published 42d; E = published 42e experiment; L = Legacy; V = built Vue;
O = generated offline. Execute on clean profiles; P/E/L isolation tests intentionally
share one HTTP origin. Test reference versions first, then 42d/42e typed candidates.
All rows below are NOT RUN in this QA session; compare outcomes, not just UI text.

| ID | Builds | Reproduction and expected behavior |
| --- | --- | --- |
| G01 | P/E/V/O | New game: export initial snapshot. Exactly 12 ordinary slots, Cabin/Galley/Workstation active, nine locked; cockpit/engine permanent; one solar panel; Pip not installed. Verify locked rooms dark and machines disabled. Main 42c limitations recorded below. |
| G02 | P/E/V/O | Click Smelter before scrap; disabled. Click Cargo Hold's own room menu; queue without materials, Work PC tracks order. Complete, recover exactly 5 scrap once, repeat recovery attempt and save/reload. No duplicate. |
| G03 | P/E/V/O | Restore Smelter and Collection Room with early scrap; check reserved vs available, physical pickup and progress. Cancel before pickup releases reservation; cancel after pickup must not consume twice. Save during pickup, work and completion, compare resource counts and order identity. |
| G04 | P/E/V/O | Test all nine room recipes and dependency graph against 42d restorationCatalog; use clearly marked test stock only after natural early progression. Verify Workshop unlocks Construction PC, new construction stays separate, Robot Bay then Pip commissioning at dock with one ironBar. No active robot prematurely. |
| G05 | P/E/V/O | Exercise every ordinary entrance, both ends and six sealed hatches. Block route with hard wall/closed door; actor waits or reroutes, reopens path and resumes. Check human/robot contention, no infinite deadlock, no teleport/overlap through hard walls, correct hitboxes at several zooms. |
| G06 | P/E/V/O | Cultivator starts at 2/4, pauses without power, respects capacity. Garden harvest reserves fridge capacity, food only appears after physical arrival at fridge. Interrupt en route, save/reload and deliver once; full fridge prevents harvest. No food in industrial inventory. |
| G07 | E/42e V/O | At all three meal windows test tomato priority, fallback culture, Ellie first when only one portion, separate seats, real actor routes, 5s consumption, single consumption per recipient/day, bonus only after actual eating and expiry/no stacking. Values provisional per experiment spec. |
| G08 | E/42e V/O | Suspend manual work without cargo for meals; do not suspend active transport/cargo, manual flight, sleep or scheduled family activity. Force blocked food/dining route, cancel and resume; restore held portion once. Save during held portion and eating; compare food conservation and job progress. |
| G09 | P/E/V/O | Run full day/night with Callum, Ellie and family activity; sleep interruption/resume, correct separate beds, Ellie never industrial work. Inspect actual sprite anchors and collision while sitting/eating/working. Graphics drafts cannot pass visual gate. |
| S01 | P/E/L/V/O | Actual HTTP: Settings Save, inspect real IndexedDB record and local journal; close/reopen tab and browser process with same profile. Verify exported state/resources/orders and no loss. |
| S02 | P/E/L/V/O | Two tabs same origin/edition. Second read-only, Save rejected; first continues; close first, reopen second and confirm lock acquisition. Test independent legacy/experimental writer and DB/journal keys. |
| S03 | P/E/L/V/O | Export portable file; import on matching edition. Malformed JSON, unsupported version, invalid door/layout, inventory and restoration/food states rejected atomically. Corrupt newest journal, valid previous checkpoint restores; corrupt both, current game unchanged. |
| S04 | P/E/L/V/O | Import copied legacy modular mismatch and experimental-to-stable save only in disposable profile. Reject mismatches or explicitly migrate safely; never silently drop resources/held meals. Check stable saved state unchanged. |
| U01 | P/E/L/V/O | Work PC/Construction PC separation; queue height, real progress, inventory, object hitboxes, mobile, zoom, flight HUD, settings and audio. Record console/page errors and screenshots. Verify equivalent UI in actual Vue, not only offline adapter. |
| M01 | Typed candidates | Migration of representative old saves preserves IDs, rooms, stock, production, cargo, build orders, discoveries; no illegal blueprint overlap. Explicitly test both layouts and versions. |
| A01 | Integrated phase 4 | Compare approved graphics/animations, not drafts; full hull, room lighting, anchors, activities, and state-dependent visuals. Planner signs after all gates. |

## Fresh source audit / reproduction candidates

**QA-F01 — 42c feature gap, known rather than regression.** At baseline,
src/sim/roomRestoration.ts has only storage and smelter recipes. DeckView.vue labels
food as prototype and unsupported room restoration as planned. Expected 42d source
has nine recipes and physical food. Actual static baseline matches recorded 42c scope;
#1 owns port. Do not fail 42c for not already being 42d. An in-progress #1 branch head
`4db5fee9802d33dbd99c7b1226807ea886e7c955` was visible with restoration core changes,
but no developer acceptance handoff yet; no candidate tests executed.

**QA-F02 — experimental portable-save compatibility risk (static finding, not
reproduced in game).** Recovery 42e domesticFood.snapshot adds meals and subtracts
held portions from stock. 42d saveSlot.importCheckpoint accepts version 1 then calls
session.restore; 42d session checks modular vs legacy, and DomesticFood.restore
validates base fields without checking meals. Database, journal and lock separation
does not isolate manually imported portable JSON. Both versions use the same export
filename. Reproduction: in experimental disposable profile start a meal with a held
portion; export; open stable modular in a disposable profile; import copy, compare
held portions, stock and job state. Expected: reject experimental save without
mutating current game, or explicit approved lossless conversion. Static actual:
no explicit experimental format guard at these entry points; meals may be discarded
or other validation may reject. Do not claim reproduced data loss. Planner/Developer
must decide explicit version marker/rejection or migration; no QA gameplay fix.

**QA-F03 — environment and historical test gap.** Chromium navigation to real local
HTTP blocked by administrator policy. Direct git network blocked; only Node 22 local.
Expected Node 24 and real browser run. This is not a game defect. No bypass attempted.

## Gate and handoff

Original named rules .eslintrc.cjs, .prettierrc.cjs, jsRules.md, vueRules.md, sqlRules.md,
O365DataObject.md absent from the baseline tree. Read actual eslint.config.mjs
(including Vue plugin), .prettierrc.json, .editorconfig, .nvmrc, package.json and both
TypeScript configs, plus LLM-ENTRY.md, active worklist, PHASE-4.md, RELEASES.md and
RECOVERY-STATUS.md. No lint config changes. Full automated formatting/lint/strict
typecheck not verified; new JS test uses multiline named imports, semicolons,
single quotes and explicit node --test command (not Vitest discovery).

Keep #2 open. Next evidence required: clean Node 24 verify and actual browser
matrix (including actual Vue and published HTML); candidate SHAs from #1/#8;
approved graphics/animations and migration evidence. QA does not merge or release.
Planner owns final acceptance and worklist updates.
