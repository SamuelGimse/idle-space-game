# Minimal starter UI candidate — 14 December 2026

Branch: `codex/minimal-mobile-ui`, reconciled with GitHub `main` at
`a44812d` through merge `e4fd41c`. This is a source candidate;
published HTML, save namespaces, physics and approved assets are unchanged.
The owner selected **Nedre dock** on 14 December 2026. The existing
`Arbeidsplan.md` remains the only planning worklist. Publication is a later step.

## Implemented behavior

- Idle starter view has two visible buttons: **Radar** and **Menu**.
- The ship menu contains crew, clock, task status, camera and ship shortcuts.
  It closes on a destination, Escape or an outside tap, and returns keyboard focus.
- Wreck panels contain **Set course** and **Salvage**. Asteroid panels contain
  only **Set course**. Availability comes from the existing session readout.
- Compact flight shows radar, speedometer and one fixed-size **Enter manual mode** /
  **Exit manual mode** button. The chosen dock centres Radar, that toggle and Menu
  in one bottom row, with the speedometer centred above. The button stays in the
  same position and has the same dimensions on both labels. Menu returns from the
  cockpit controls; there is no extra close button in the flight dock.
  Autopilot/coasting retain a small stop control; EVA retains recall access.
- Speed uses **m/s**, including accessible labels. The presentation scale is one
  metre per 16 world pixels (one deck tile), independent of camera zoom. For example,
  an internal speed of 80 becomes 5.0 m/s. Cruise inputs convert back to the same
  internal world-pixel speeds. Acceleration uses the corresponding m/s² scale.
- Settings exposes sound, lighting effects and save-file import/export. Local
  checkpoint controls are inside a closed disclosure. The newly merged saved
  Advanced lighting preference remains available inside the Graphics disclosure.
  Development controls and the
  detailed target/flight panels remain available through `?starter=1&debug=1` for QA.
- Legacy editions retain their existing HUD. Mobile close buttons and the new
  menu, target and flight actions have at least 44-pixel touch heights.

## Changed runtime files

`src/ui/DeckView.vue`, `deckView.css`, `ShipMenu.vue`, `ShipShortcuts.vue`,
`CompactTarget.vue`, `CompactSettings.vue`, `FlightInstrument.vue`, `RadarHud.vue`,
`CruiseControl.vue`, `flightUnits.ts`.

QA includes two new default-UI browser regressions, CI steps and adjustments to
existing navigation helpers so simulation tests explicitly open the ship menu.
Tests requiring development-only controls use the debug URL. The legacy HUD
layout test advances and freezes its simulation clock before measuring rectangles,
avoiding status text changing height between measurements.

## Observed checks

- Node 24.18.1, locked `npm ci`.
- `npm run verify`: 455 tests in 67 files, all 13 smoke suites, formatting, lint,
  types and build passed after the chosen dock and main reconciliation.
- `npm run build:offline`: passed for the standalone lighting regression.
- `browser-minimal-hud.py`: passed 320×568, 390×844, 844×390 and 1440×900;
  quiet startup, menu/shortcuts, scroll containment, Escape/focus, rotation and reload.
- `browser-minimal-flight.py`: passed the same four viewports; Settings toggles,
  save-file round trip, exact target actions, no target telemetry and fixed manual
  toggle position/size. The unit correction also passed a saved 80-world-pixel/s
  velocity displaying 5.0 m/s and a 2 m/s cruise input persisting as 32 world pixels/s.
- The final dock test also checks the left-to-right Radar/manual/Menu order,
  their shared bottom row, the centred speedometer above, three flight buttons
  and the absence of an additional flight close button.
- `browser-upgrade-benefits.py`: passed against the reconciled candidate;
  upgrade/build/material effects, costs, research locks and mobile layout remain.
- `browser-advanced-lighting.py`: passed for Canvas and WebGL; Graphics opens the
  existing independent saved preference, switching remains live after reload,
  standalone and mobile remain supported, and blocked preference storage is safe.
- Earlier candidate `browser-mobile-hud.py`: passed narrow, landscape and desktop
  legacy HUD checks, Settings, room selection, large inventory, queue scrolling
  and rotation.
- Earlier candidate `browser-starter-progression.py`: passed before and after panel
  integration. The final rerun used the explicit debug URL for Svale/EVA save/load,
  physical mining, smelting, Workshop, Pip and hull-room construction.

Browser evidence is under `qa-output/minimal-hud` and `qa-output/minimal-flight`.
These are desktop Chromium and emulated touch results; no physical-phone or
iOS Safari result is claimed. Layout selection and reconciliation with PR #112 are
complete. Reviewer acceptance, integration and publication remain pending.
No new stable build was generated or published.

## Restoration, output and magnet follow-up

Source baseline: `35730a9db208bce3eaa0bf137454ac98f3b44e6a` on the same branch.
This bounded owner request adds clickable room repair markers, finished-output
signals and the ordinary compact magnet menu. It does not change the worklist.

- Locked supported rooms show a spanner and **Restore**, blue when available and
  amber when requirements remain. Queued work shows its percentage; restored rooms
  lose the marker. Clicking opens the existing room menu with actual requirements.
- Finished machine output shows a green check and **Ready** until collection.
  The pulse becomes steady under reduced effects. Signals use 44-pixel hit areas,
  follow pan/zoom/ship heading, and hide in exterior and construction placement views.
- Magnet controls contain current stats, paid upgrades and **Transfer to storage**.
  Repeated requests share the physical Callum/Pip unloading workflow. No inventory
  moves on click. Cargo capacity, route access, carried goods, exterior missions,
  manual flight and pending equipment work remain guarded. Automatic unloading remains.
  Its actions have 44-pixel minimum height and appear first on short landscape screens.

Changed runtime files: `src/render/deckSignals.ts`, `fixtures.ts`, `scene.ts`,
`src/sim/session.ts`, `src/ui/DeckView.vue`, `useDeckView.ts`, `deckView.css` and
`MagnetConsole.vue`. Tests: `tests/deckSignals.test.ts`, `physicalMining.test.ts`,
`qa/phase4/browser-deck-signals.py` and its `.github/workflows/phase4.yml` step.
Documentation: this handoff and `docs/ship-design/COMPACT-STARTER.md`.

Observed checks on this follow-up:

- Targeted repair/output/mining checks: 21 tests passed. Full formatting, lint and
  types passed; changed sources were formatted and checked again after UI adjustments.
- Default `npm run verify` reached 451 passed and six five-second test timeouts.
  The serial full-suite rerun reached 456 passed and one timeout in basic propulsion.
  That last test then passed alone with the default timeout (2.51 seconds).
  All 457 test cases passed across these runs; the original full verify command
  itself did not finish green. Test assertions and repository timeout settings are unchanged.
- All 13 smoke suites passed. The final Vite build passed.
- The new browser regression covers the three repair markers, correct room menus,
  queued state, a saved physical furnace output, opening its console and the two
  magnet actions. It and the existing minimal HUD regression passed 320×568,
  390×844, 844×390 and 1440×900. Screenshots are under `qa-output/deck-signals/`.

Initial candidate: `bb8cce4` on the UI branch. Publication and integration evidence
are recorded below. Physical mobile devices remain unverified.

## Publication and live overlap correction — 14 December 2026

The owner explicitly requested publication. PR #114 was merged at `832cd57` after
all eleven UI source jobs passed in run `49339813167` on accepted head `35730a9`.
A concurrent authorized publisher then released the combined dock and feedback
artifact at `fb5cc30` from source `8e6e9d4`. The earlier prepared UI-only artifact
was not pushed, preserving that newer publication and its game feedback.

Live verification reproduced the feedback summary intercepting clicks on
Settings → Graphics. Source `75ded697f8ba0126214059469cbf138a7b81d358` embeds FeedbackShowcase in the existing
Ship Menu in the compact edition, keeping all thirty previews available and
removing the floating obstruction. The source change touches DeckView,
FeedbackShowcase and the two UI browser harnesses. The publication changes the
compact HTML, metadata, artifact pin, release notes and this handoff. Other
published editions, the independent playtest and all approved assets are preserved.

Final artifact SHA-256: `fad0d7e01f9d361255866b91b497d617b467bb063eb5a3fd205ef44e228a352a`; Git blob: `efb920df4b1759d2b76d712bd8704a01dd30aac6`. Its exact bytes passed both
default UI suites at 320×568, 390×844, 844×390 and 1440×900, including actual
Graphics/Advanced-lighting pointer clicks, save round trips and fixed toggle
geometry. All thirty auditions, audio/mute, focus/Escape, mobile/reduced motion,
old normal-journal physical restoration and catch-up passed. Direct GPU ownership,
resize and Canvas/context-loss fallback passed. Format, scoped lint, full Vue types
and build passed. Final publication-head CI is not claimed complete here.

Separate development-tree check: the newer combined main source hit 14 wall-time
limits with the default parallel suite (451 passed), and nine with two workers
(456 passed); no assertion failure was observed. The preceding combined publisher
records 465 passing tests with one worker and an explicit 30-second budget.
No timeouts, assertions or simulation behavior were changed in this overlay fix.
The previous-artifact full-WebGL save probe also stopped at the known old floating
summary blocking Close; final save coverage above uses the corrected default UI
round trips and the existing physical old-journal feedback test.

Planning owner: record the publication SHA and live outcome in the sole worklist.
The remaining acceptance scope is physical-phone/iOS behavior and separate
development performance/CI follow-up; no physical-device result is claimed.

## Room signal publication — 14 December 2026

The owner's Push request authorizes integration and publication of the room,
finished-output and magnet follow-up. Source `1094df3e0a0051c76cc2ab9c0f650244f5486dd0`
includes the follow-up, current game feedback and the latest embedded-preview
correction from main. Both small integration conflicts retained the existing
feedback fields/imports alongside the new controls. The browser harness now also
accepts the exact published artifact and freezes simulation while selecting rooms.

The final source passed 467 tests in 69 files using
`npx vitest run --maxWorkers=1 --testTimeout=30000`; test assertions and repository
configuration are unchanged. Formatting, lint, full Vue types, Vite build and all
13 simulation smoke suites passed. The exact release HTML passed:

- Clickable room repair, queued state, saved finished output, machine selection and
  visible magnet actions at 320×568, 390×844, 844×390 and 1440×900 using Canvas.
- All 30 feedback auditions, audio/mute, modal focus/Escape, mobile/reduced effects,
  normal compact save history and catch-up without duplicate rewards.
- Automatic direct-scene WebGL, resize, explicit Canvas, unavailable WebGL and
  context-loss fallback.

Runtime changes remain the eight files listed in the follow-up above. Publication
also updates `docs/starter-deck.html`, `starter-deck-build.json`, `RELEASES.md`,
this handoff and its exact artifact pin in `scripts/format.mjs`. Metadata records
the source tree and exact HTML hashes; the final publication SHA is in Git history.
Existing normal save namespaces and other published editions are preserved.
Planning owner: record the verified main/publication SHA in `Arbeidsplan.md`.
Publication-head CI and physical phones/iOS remain unverified by these local checks.

## Icon-only markers and explicit radar follow-up

Owner corrected the permanent captions and unwanted radar opening. Source
`bd8d4428aeddbc9141e13bd62803d0b0443c2b94` removes all marker captions and percentages,
centres each symbol in its 44-pixel hit area and uses a progress ring for queued
repairs. Hover descriptions and the room/machine menus retain their information.
The normal compact radar now depends on explicit selection. Closing it while
manually flying returns to the existing cockpit controls and keeps the map closed.

Runtime changes: `src/render/deckSignals.ts` and `src/ui/DeckView.vue`. The two
browser harnesses and compact specification were updated. Publication updates the
compact HTML/metadata, exact artifact pin, release notes and this handoff.

Checks actually run: scoped source formatting and lint, full Vue typecheck, Vite
build, two existing deck-signal tests, and both updated browser regressions on the
exact publication at 320×568, 390×844, 844×390 and 1440×900. The symbol check rejects
painted captions and still clicks the correct repair/ready menus. Flight checks
cover fresh startup, Navigation, coasting/autopilot, manual flight, both ways to
close radar, unchanged manual toggle geometry and reloading/importing an active
manual-flight save. GPU ownership, explicit Canvas, unavailable WebGL and
context-loss fallback passed on the same artifact bytes.

The full 467-test/13-smoke result belongs to the preceding publication; this UI
follow-up did not repeat that simulation suite. Main publication is authorized by
the continuing owner request. Metadata pins the source and final tested artifact;
the task handoff provides the verified publication SHA. Physical devices and
publication-head CI remain separate from these local browser results.
