# Ship roof and automatic cutaway

Requested by the owner on 14 December 2026: design the top of the ship, allow the
roof to be switched on or off, and always remove it when the camera is close.
This is a bounded design/implementation handoff under the existing
[worklist](../../Arbeidsplan.md), not a separate roadmap.

## Appearance

Previews captured from the actual game renderer. The owner authorized publication
on 14 December 2026 with “Push” after reviewing the roof handoff.

![Roof enabled at exterior zoom](assets/roof-draft-v1/roof-on.png)

![The same camera with the roof disabled](assets/roof-draft-v1/roof-off.png)

- Broad, weathered grey metal plates with brass edges, recessed seams and small
  fasteners match the existing source-pixel ship art.
- Room roofs have service hatches and ventilation grilles. The engine section has
  larger radiator grilles. A darker service spine joins the corridors.
- The cockpit has blue-green panoramic glazing with narrow structural ribs. Its
  curved outline follows the same per-pixel bow geometry as the existing ship.
- Roofs follow actual floor, wall and doorway cells, including newly constructed
  rooms and corridor shapes. Empty space between modules remains empty.
- Existing solar panels, engines, exterior mining equipment, EVA and construction
  previews keep their exterior layers.

## Controls

The **Ship roof** button sits beside the zoom buttons. In the compact starter
edition, open **Menu** to reach those camera controls.

| Button text | Behavior |
| --- | --- |
| Roof · On | The roof is enabled and the camera is below Fit; the exterior is shown. |
| Roof · Auto | The roof is enabled, but Fit/closer zoom automatically shows the interior. |
| Roof · Off | The player has chosen the interior at every zoom level. |

The roof is enabled by default. Close view always wins, including smooth wheel
zoom, touch zoom, Fit, room focus and viewport changes. Zooming back out restores
the player's choice. A separate browser display preference stores that choice;
game checkpoints and progression are unchanged. When browser storage is blocked,
the choice still applies for the current session.

Covered interior fixtures, crew and doors are not clickable through the roof.
Visible exterior mining controls, solar controls and expansion ports remain
available. Turn the roof off or zoom in to interact with the interior.

## Implementation and review

The roof is a cached native-resolution drawing, rebuilt alongside the deck when
ship geometry changes. Canvas 2D and WebGL use the same source artwork. It is
composited after interior lighting, so room lights do not darken the outer hull.
Approved sprite sheets and archived 42d/42e builds are preserved. The compact
starter publication packages this source using its existing normal-save launcher.

- Source artwork: `src/render/roof.ts`.
- Scene integration: `src/render/scene.ts`.
- Controls/preferences: `src/ui/DeckView.vue`, `src/ui/useDeckView.ts`,
  `src/platform/displayPreferences.ts`.
- Geometry/camera checks: `tests/roof.test.ts`.
- Browser acceptance and previews: `qa/phase4/browser-ship-roof.py` writes
  `qa-output/ship-roof/`.

Automated results and the delivered commit are recorded in the task handoff.
The owner authorized promotion to the published compact game. Physical-device
checks remain owner playtest scope.

Browser acceptance on 14 December: all eight combinations of starter/modular,
WebGL/Canvas and 1440 × 900 / 390 × 844 passed, plus blocked browser storage.
Checks included saved preferences, automatic cutaway, viewport rotation, covered
room picking, visible camera controls and a deliberate WebGL context loss with
roof behavior preserved after Canvas fallback. No page errors occurred. These
are automated desktop Chromium checks with mobile emulation, not physical-device
or final art approval.

Final local verification: `npm ci --no-audit --no-fund` and `npm run verify`
passed with Node 24.18.1: format, lint, Vue/TypeScript, 508 Vitest tests, production
build and all 88 smoke tests. Five roof tests cover old/current ships, open
doorways, the curved bow, chamfered corners, separated modules and camera modes.
The browser run used `python qa/phase4/browser-ship-roof.py --angle d3d11`.
An earlier full run timed out in the existing propulsion test; that test passed
on its isolated rerun and in the final full verification without a timeout or
configuration change.

Verified implementation: `e7df986`, including current `main` at `79a7f5b` and
its reward, skill-tree and 55% ambient-lighting changes. The only merge overlap
was the scene's imports; both implementations are retained. Delivery branch:
`codex/ship-roof`, [draft PR #121](https://github.com/SamuelGimse/idle-space-game/pull/121).

Publication source: `9df125a1e1ff7da187736f4365afa96878d5f58b`. Exact artifact
SHA-256: `a15416c8319163cd330139665a493c225cb4c6882e120db21b61040903e86638`.
`starter-deck-build.json` pins the byte count, Git blob, launcher transforms and
final artifact acceptance. The roof harness accepts `--artifact` and `--url` to
check that publication directly, including its source marker.

Exact compact release acceptance passed: four desktop/mobile × WebGL/Canvas
combinations plus blocked browser storage, then automatic GPU selection, URL hash
preservation, resize, context loss, explicit Canvas and unavailable-GPU fallback.
The normal live-feedback namespace and source marker were verified. No page errors
occurred. Release packaging changes `docs/starter-deck.html`,
`docs/starter-deck-build.json`, `docs/RELEASES.md` and its existing immutable-artifact
pin in `scripts/format.mjs`; this handoff and the two browser harnesses record the
acceptance procedure.

The initial remote standalone test job timed out in an existing humanoid repair
test while the full verification job passed. The GPU browser harness also checked
the backend before asynchronous sprite loading had finished. It now waits for
scene readiness before asserting the exact backend; all automatic/Canvas/
unavailable-GPU/context-loss cases passed locally. Publication-head CI is separate
from these results.

Planning owner handoff: record the delivered source/publication SHA and acceptance
in the existing worklist. Next: reload the compact game on the owner's device and
inspect **Menu → Roof**, zooming between the exterior and interior.

## Publication verification

PR #121 merged as `1ffac37b5e8d99d1686579fbcdf1c9148a860ff1`.
[Pages deployment 49401253980](https://github.com/SamuelGimse/idle-space-game/actions/runs/49401253980)
succeeded. The live metadata, source marker, byte count and SHA-256 matched the
accepted artifact exactly. All four live desktop/mobile × WebGL/Canvas roof
scenarios and blocked-storage handling passed.

The live harness accepts the specific recovery warning only after deliberately
losing the WebGL context; it rejects unexpected fallback before that action and
in all other scenarios. HTTPS navigation has a separate 60-second download budget
for the 24 MB self-contained page. Renderer/readiness and UI assertions retain
their normal limits.

The CI test-matrix job now runs the same Vitest suite with one worker to avoid
competing simulation workloads consuming individual five-second test budgets.
Test assertions, timeouts and game code are unchanged. The full verification job
continues to run the configured `npm run verify` command.
The local single-worker reproducer passed all 508 tests in 74 files with the
unchanged default timeout. Workflow formatting and `git diff --check` also passed.
