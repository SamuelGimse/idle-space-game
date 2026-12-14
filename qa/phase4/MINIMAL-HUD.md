# Minimal starter UI candidate — 14 December 2026

Branch: `codex/minimal-mobile-ui`, reconciled with GitHub `main` at
`a44812d` through merge `e4fd41c`. This is a source candidate;
published HTML, save namespaces, simulation and approved assets are unchanged.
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
