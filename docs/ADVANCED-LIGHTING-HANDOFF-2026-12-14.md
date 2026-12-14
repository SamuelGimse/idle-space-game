# Advanced lighting preference

Base: `e07dc0949ba3fcdaf7803d14e7f456415a8a1036` on `codex/performance-upgrade-previews`. Owner requested an independent Advanced lighting On/Off setting after the lag investigation. The owner resumed publication on 14 December 2026.

- Settings → Display has a labelled, keyboard/touch-accessible Advanced lighting switch. Default is On, retaining the existing appearance. Off renders the original sprite art without the dynamic pixel-lighting/shadow pass; inexpensive indicators, furnace emission and ordinary animations remain available independently of the existing Effects switch.
- The device preference is saved immediately in local storage, independently of game checkpoints, and shared by Vue and the standalone adapter. Storage failure falls back to the existing On default and does not prevent toggling during the current session.
- `src/render/scene.ts` skips lighting-field construction, releases its cached field and bypasses per-frame getImageData / lighting / putImageData when disabled. Re-enabling rebuilds the current lighting field. The default shared SceneOptions behavior remains unchanged for existing callers.
- Changed files: `src/platform/displayPreferences.ts`, `src/render/scene.ts`, `src/ui/useDeckView.ts`, `src/ui/DeckView.vue`, `src/preview/main.ts`, `qa/phase4/browser-advanced-lighting.py` and this handoff.

Validation: `npm run verify` covers formatting, lint, TypeScript/Vue, the 453-test suite, production build and thirteen configured simulation smoke suites. `npm run build:offline` verifies the shared preference is included in the standalone import map. The browser regression checks live Off/On, continued rendering, saved Off on reload, separate Effects state, both adapters, 390-pixel layout and unavailable preference storage.

During 45 frame callbacks, the isolated Vue sample counted 390 pixel reads / 390 writes with advanced lighting On and zero reads / zero writes when Off; rendering continued with 2,239 image draws. Re-enabling resumed pixel reads, and reloading with Off retained zero reads. These counters prove the expensive pixel pass is bypassed; they are not a device FPS benchmark. Screenshots and counter JSON are in ignored `qa-output/advanced-lighting-*`.

Acceptance: implementation and automated browser behavior are verified; physical-device performance remains for the owner to assess. Game save formats, simulation, assets and published artifacts are unchanged. Planning owner: record the delivery commit in the single worklist; integrate this branch with the upgrade previews when the owner resumes publication, retaining the current compact release's automatic sky-backend selection.

## Full-scene WebGL integration for publication

Integrated current `main` at `1a107ba`, retaining PR #111's full-scene GPU renderer and fivefold Pip/fleet endurance. The switch now disposes and skips the GPU lighting field/shader as well as the Canvas pixel pass. Re-enabling reconstructs the current field; the complete scene continues using WebGL while advanced lighting is Off.

The browser harness instruments the real lighting shader and verifies its draw calls stop while ordinary GPU scene draws continue, including reload with Off and live re-enabling. Native Canvas, standalone, preference-storage failure and mobile-width checks remain. CI now runs this combined regression and the upgrade-benefits browser. Source acceptance and exact-artifact publication are recorded in the release metadata after verification; the previous paused handoff above describes the initial delivery.

The first integrated CI run also exposed rapidly replaced standalone radar/header buttons during EVA telemetry updates. A local element-identity probe reproduced detachment on all four updates; retaining the visible radar controls and the Close button kept all four attached. The unchanged full standalone EVA/salvage/import/repair browser and the strengthened radar input test pass. The humanoid browser now observes actual walking within a bounded patrol interval instead of sampling the wrapping inspection counter at exactly twelve seconds; commissioning, materials, welding and maintenance assertions remain.


## Integrated publication — 14 December 2026

Owner-authorized publication from source `166ac4cf1aab6e894eb50f9545a22423fc2882a4`, accepted head `8e6081a793ae74cccf0a51595c64b9dbbcb47719`, identical source tree `67d817c358b9c3df615f5e33518a7865ea856605`. All eleven source jobs passed in [CI 49322366857](https://github.com/SamuelGimse/idle-space-game/actions/runs/49322366857), including 455 tests. Exact-artifact browser checks passed lighting/preferences and upgrade previews, GPU operation/fallback, previous-active-save continuity, robot endurance, fresh progression, Industry and manual flight. Artifact SHA-256: `c5022d543d11792560a9b80d2456132b35c3803607534ae77e051b1d06b4f908`. The current full-scene renderer and fivefold robot endurance are retained. Publication changes only the compact HTML/provenance, its artifact pin, release notes and these handoffs; other editions and the planning worklist remain unchanged. The planner should record the source/publication commit and live result in the sole worklist.
