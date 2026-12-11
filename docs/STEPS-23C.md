# Step 23c — Pip, audio and first ship-design pass

## Implemented

- Imported the newer DK-01/Pip robot atlas from `Idle_Space_Robot_State_Prototype_v2.zip`, using its named sequence rectangles rather than the old catalogue sheet. Normalized base/emission frames to 24 × 24 cells, with a visible body of approximately 12 × 14 pixels at 1×. Retained the tile anchor and existing cardinal movement model. See `PIP-ASSET.md`.
- Pip patrols available interior targets and pauses for idle/look/inspect behaviour when not working. A transport assignment has priority, and a carried resource is never abandoned for a patrol. The existing manual transport-worker toggle is retained.
- New game UI starts with 20 iron ore for production testing. Existing save files are not refilled. The inventory and production-reservation rules are unchanged. Build orders reserve resources but cannot build rooms until step 24.
- Integrated the supplied remastered Sound Web v0.2 assets and runtime policy. The sound switch defaults to off. Active audio includes room tone, active furnace and robot loops, door transitions, ignition, coffee and Callum's movement footsteps. Audio is distance-attenuated. Exterior overview and hidden tabs mute the interior. No continuous music or routine completion chimes. The offline HTML embeds the 13 active clips; all 43 source clips remain in the WebStorm project for later systems. No gain normalization was applied. Sound settings are not saved.
- First design pass: expanded front/side cockpit glazing, independent subtle lamp variation and a light-effects switch. Copied the new design brief and reference images to `docs/ship-design/`. Existing room coordinates, paths and fixtures were retained.

## Actual verification

Environment: Node.js 22.16.0, global TypeScript 5.8.3, Playwright with system Chromium. Full project dependencies were not available; the isolated strict core typecheck and standalone build were used.

| Test | Result |
| --- | --- |
| `tsc -p tsconfig.corecheck.json` | Passed |
| `npm run smoke:09b`, `smoke:10`, `smoke:10b`, `smoke:10c` | Passed |
| `npm run smoke:13`, `smoke:19`, `smoke:23` | All 24 test groups passed |
| `npm run smoke:23c` | All 3 new groups passed |
| New simultaneous-work test | Pip explored, transported two orders, Callum completed a manual task, conservation and distinct reserved actor tiles checked on each tick; save/restore during test, patrol resumed |
| Legacy save test | Existing one-ore stock retained and missing patrol metadata accepted |
| Independent light test | Opposite lamp phases and deterministic reduced-effects mode passed |
| `browser-production.py` | Passed, new 20-ore stock, reservation/cancellation/capacity and mobile |
| `browser-iron-chain.py` | Passed, two complete Callum production orders, 18 ore and 2 bars remaining |
| `browser-build-and-save.py` | Passed, Pip transport, real drag reorder, file save/load in new browser page and construction reservations |
| `browser-camera.py`, `browser-space-zoom.py` | Passed, picking, arrival, mobile, PC maximum, clock without RAF and 58-pixel exterior overview |
| `browser-audio.py` | Passed, actual OGG playback after user gesture, loop bound, exterior silence, sound off and light switch |

All browser tests ran offline using the generated HTML as page content. The audio test instruments real media elements rather than replacing playback. Actual acoustic balance should still be auditioned on the user's speakers. Full Vue/Vite/ESLint/Prettier/Vitest verification, IndexedDB persistence on a normal origin, and direct file:// navigation are not certified here. Original external project-rule documents are still absent. No new npm dependencies were added.

## Deferred / limitations

The imported robot is still the supplied v2 prototype, not a newly approved final sprite; four cardinal directions are used. Charging and battery simulation are deferred. The new design brief is only partially implemented: expanded family cabin and galley, furniture and use points, TV/gaming, real food production, refrigerator, automatic meals and bonuses, personalization, future rooms and save migration remain outstanding. Audio for narrative events, EVA, robot charging and other unimplemented systems is retained but not connected. No steps beyond numbered step 23 were implemented.
