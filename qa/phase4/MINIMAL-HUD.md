# Minimal starter UI candidate — 14 December 2026

Branch: `codex/minimal-mobile-ui`, based on GitHub `main` at
`1a107baae39c1b943aed0ba7eb74b160d1f5462f`. This is a source candidate;
published HTML, save namespaces, simulation and approved assets are unchanged.
The owner is choosing between mobile layout concepts in the design chat before
any publication. The existing `Arbeidsplan.md` remains the only planning worklist.

## Implemented behavior

- Idle starter view has two visible buttons: **Radar** and **Menu**.
- The ship menu contains crew, clock, task status, camera and ship shortcuts.
  It closes on a destination, Escape or an outside tap, and returns keyboard focus.
- Wreck panels contain **Set course** and **Salvage**. Asteroid panels contain
  only **Set course**. Availability comes from the existing session readout.
- Compact flight shows radar, speedometer and one fixed-size **Enter manual mode** /
  **Exit manual mode** button. The button stays in the same position on both labels.
  Autopilot/coasting retain a small stop control; EVA retains recall access.
- Speed uses **m/s**, including accessible labels. The presentation scale is one
  metre per 16 world pixels (one deck tile), independent of camera zoom. For example,
  an internal speed of 80 becomes 5.0 m/s. Cruise inputs convert back to the same
  internal world-pixel speeds. Acceleration uses the corresponding m/s² scale.
- Settings exposes sound, lighting effects and save-file import/export. Local
  checkpoint controls are inside a closed disclosure. Development controls and the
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
- `npm run verify`: 450 tests in 66 files, all 13 smoke suites, formatting, lint,
  types and build passed before the final panel integration. Simulation did not
  change. Lint, types, formatting and build were checked again for the integrated UI.
- `browser-minimal-hud.py`: passed 320×568, 390×844, 844×390 and 1440×900;
  quiet startup, menu/shortcuts, scroll containment, Escape/focus, rotation and reload.
- `browser-minimal-flight.py`: passed the same four viewports; Settings toggles,
  save-file round trip, exact target actions, no target telemetry and fixed manual
  toggle position/size. The unit correction also passed a saved 80-world-pixel/s
  velocity displaying 5.0 m/s and a 2 m/s cruise input persisting as 32 world pixels/s.
- `browser-mobile-hud.py`: passed the existing narrow, landscape and desktop
  legacy HUD checks, Settings, room selection, large inventory, queue scrolling
  and rotation.
- `browser-starter-progression.py`: passed both before and after the final panel
  integration. The final rerun used the explicit debug URL for Svale/EVA save/load,
  physical mining, smelting, Workshop, Pip and hull-room construction.

Browser evidence is under `qa-output/minimal-hud` and `qa-output/minimal-flight`.
These are desktop Chromium and emulated touch results; no physical-phone or
iOS Safari result is claimed. Layout selection, reconciliation with subsequent
`main` changes (including PR #112), integration and publication remain pending.
No new stable build was generated or published.
