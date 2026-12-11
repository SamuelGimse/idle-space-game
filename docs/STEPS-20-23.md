# Steps 20–23, 23b — checkpoints, build queue, Pip and space zoom

## Changes

- Step 20: versioned, manual `home-v1` checkpoint in IndexedDB with JSON file fallback. The checkpoint stores the material ledger, reservations, production and construction orders, actors and their current step, clock, family and robot state. Load explicitly restores the saved session; no offline progress is added. The current fixed ship layout is required.
- Step 21: the Build PC displays Workshop module and Storage module test orders, sharing PC queue capacity with production and work.
- Step 22: drag-and-drop and accessible move buttons reorder construction orders. The order survives a checkpoint reload.
- Step 23: the first build order reserves the one available iron bar. Reordering and cancellation release and reassign the reservation without consuming stock. Each test order costs one bar. Blueprint placement and construction are not yet implemented.
- Step 23b: Pip DK-01 is a third actor in the existing movement/reservation system. Assign transport to Pip in its panel to let it carry ore and finished bars, including when Callum sleeps. Changing transport ownership is blocked while carrying material. The prototype uses the existing robot atlas (see PIP-ASSET.md) and test power; battery, charging, upgrades and other robot roles are not implemented.
- Space overview: the same camera now has six overview levels below Fit (75%, 50%, 25%, 12.5%, 6.25%, 3.125%). The lower limit is 1/32 of the fitted ship size; detail zoom still reaches 8× native pixels. Zoom-out centers the ship when it fits inside the viewport. Resize preserves the overview ratio. The Fit control and key 0 reset the view. The ship simulation continues at every zoom level. The surrounding space is still the existing decorative background, not a navigable sector map.

## Executed verification

| Check | Result |
| --- | --- |
| `tsc -p tsconfig.corecheck.json` | Passed (content, simulation, renderer and offline adapter) |
| `npm run smoke:09b`, `smoke:10`, `smoke:10b`, `smoke:10c` | Passed, including 12,544 path comparisons, prior family/door checks and new overview checks |
| `npm run smoke:13`, `smoke:19`, `smoke:23` | 24/24 test groups passed (9 + 9 + 6) |
| `smoke:23` | Checkpoint in all four physical production stages, partial step, invalid version/overlapping actor rejection, reorder and cancellation, Pip during Callum's sleep and blocked route |
| `npm run build:offline` | Passed |
| `tests/browser-build-and-save.py` | Passed. Actual drag-and-drop, save-file download during Pip carrying ore, import in fresh page, production completion, bar reservation/reassignment and cancellation |
| `tests/browser-camera.py` | Passed. Desktop picking and panning, Callum arrival, mobile, maximum PC level and clock without RAF |
| `tests/browser-space-zoom.py` | Passed. Mouse wheel, six zoom levels, min/max, resize, Fit, picking. Actual ship raster width 58 pixels on 1920×1080 canvas at maximum zoom-out |
| `tests/browser-indexeddb.py` | Blocked before page initialization: browser policy ERR_BLOCKED_BY_ADMINISTRATOR on intercepted HTTP origin |

The existing offline production and complete iron-chain tests were run before the final camera-only change. All smoke checks and the above browser build/save, camera and space tests were rerun after that change. Browser tests load the generated HTML as page content, with external requests disabled; direct file:// navigation is blocked in the test environment. The JSON checkpoint was verified across fresh pages. Full IndexedDB persistence on a normal origin still needs verification, and full hostile/corrupt save validation is not established.

## Remaining approval gate

Node.js 22.16.0 / TypeScript 5.8.3 were available. The project declares Node.js 24 and locked dependencies; an offline npm ci attempt failed with ENOTCACHED for yocto-queue. Full Prettier, ESLint, vue-tsc, Vitest and Vite verification remain open, as does testing the actual Vue interface. No dependencies or existing style policies were relaxed. The original external project rule files are not included. Run `npm ci`, `npm run format:check`, `npm run verify` and the browser tests on the target machine. Do not mark the milestones fully approved until those pass.

Manual checkpoint only: no automatic backup rotation, concurrent-tab write coordination or automatic save/load. These remain in steps 32–36. Camera and visual light settings are not saved. The build queue uses provisional costs and Pip uses provisional power and animations. No new room is physically built yet; step 24 is next.
