# Published builds

| Build | Entry point | Status |
| --- | --- | --- |
| 42d | [Play](index.html) | Existing stable offline HTML, unchanged |
| 42d legacy | [Play legacy](legacy.html) | Archived legacy layout |
| 42e meals | [Play experiment](42e-meals.html) | Experimental offline HTML; browser acceptance pending |
| Phase 4 Vue candidate | [Play test build](candidate.html) | Node 24 build and browser persistence smoke passed; separate saves, not stable |

42e applies the existing meal patch to the actual 42d HTML rather than the older 42c TypeScript source. The patch introduces physical portion collection, scheduled meals, food reservation and return, and temporary food bonuses as documented in [the experiment](../experiments/42e-meals/README.md). The experimental IndexedDB database, local storage journal and writer lock have separate names. Export a stable save before testing. Do not import an experimental save back into the stable build.

## Vue candidate

The Pages root is a static launcher when served without Vite. The candidate is a snapshot of the green Phase 4 source commit `0fc78f517b1eb678a58e656848bee28a1b7dca91`, verified in [source CI 48882860865](https://github.com/SamuelGimse/idle-space-game/actions/runs/48882860865) and built in [candidate run 48945047361](https://github.com/SamuelGimse/idle-space-game/actions/runs/48945047361). The build-only persistence namespace `idle-space-game-candidate` remains independent of stable and experimental saves, and retains the previous candidate namespace. The generated HTML and [build metadata](candidate-build.json) pin the source, dependencies and exact artifact hashes. Candidate browser checks cover persistence, restoration, touch pinch zoom, audio and namespace isolation. Do not import candidate saves into stable. Later merges are not included automatically.

## Validation for this publication

- All 28 exact patch anchors found once across five bundled modules.
- Three additional exact replacements isolate experimental persistence.
- Import map validated: 65 original modules; 66 in the experimental build. Only the five patched modules and save module changed; one meal module was added. Other embedded modules remain unchanged.
- The original 42d entry point is unchanged.
- The supplied 42d report records 91 passing core tests and offline Chromium checks. Those are historical results, not a fresh run.
- The experiment's existing 13 mock/patch tests are historical results; they do not establish browser or real-actor acceptance.

## Reproduce the experimental build

```sh
node scripts/build-meal-experiment.mjs
```

The builder reads the stable 42d HTML and the existing experiment; it writes only the separate experimental entry point.

## Remaining work

The repository TypeScript/Vue source is still 42c. The newer original 42d source archive could not be materialized, so these published HTML builds are not a source integration. The [runtime recovery branch](https://github.com/SamuelGimse/idle-space-game/tree/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery) contains all 65 stable and 66 experimental ES module entries, verified byte-identical to the embedded modules. Use that recovery to port 42d and then the meal implementation to the typed source and Vue adapter, verify saves, real routes, cargo interruptions, work resumption and bonuses, then run the complete Node 24 lint/typecheck/test/build suite. Do not promote the experimental HTML to the stable entry point before acceptance. Character activity sprites, sitting/eating, and later room and expedition systems remain open.
