# Phase 4 CI — issue #16

Base: `034f2fff3cfa46a4f1480f438adb886f906468a2`. No existing workflow directory was present. The candidate runner uses Node 24, the checked-in lockfile, separate format/lint/typecheck/test/build checks, the complete verify command, a fresh offline build, and Chromium against the actual Vite output over loopback HTTP. The pinned recovery storage harness runs separately; it is not a substitute for candidate tests.

Run locally after installing Node 24 and Python 3.12:

```sh
npm ci
npm run verify
npm run build:offline
python -m pip install playwright==1.55.0
python -m playwright install chromium
python qa/phase4/browser-vue.py
python tests/browser-42c.py
```

The browser smoke uses only synthetic game state, an isolated browser profile and local HTTP. No deploy, release HTML changes, secrets or lint exclusions. The recovery tests require the immutable recovery checkout; see BASELINE.md.

This is CI infrastructure, not acceptance of #2. Node 24/npm dependencies and direct GitHub DNS are unavailable in the editing container; full runs must be checked on GitHub Actions. Original named rule files are missing; current ESLint, Prettier, TypeScript and LLM-ENTRY configurations were inspected. No checks are claimed passed before a run is observed.

## First CI run

[PR run 1](https://github.com/SamuelGimse/idle-space-game/actions/runs/48869530710): Node 24 installation and npm ci succeeded, Vite and offline builds succeeded. Format and lint failed (existing 1,100 lint errors and 231 warnings); vue-tsc reported unused canvas/loadFile/actionButton bindings in DeckView.vue; Vitest 73/74 passed with an existing sprite-grid assertion failing. Recovery module tests and recovery browser harness passed; candidate browser smokes were skipped after Playwright 1.55 rejected ubuntu26.04-x64. Pin the workflow to ubuntu-24.04, and run all simulation smokes independently of the aggregate verify's fail-fast chain. No checks relaxed. Candidate browser and other failed checks still need a fresh run.

## Second CI run

[PR run 2](https://github.com/SamuelGimse/idle-space-game/actions/runs/48870370717): Ubuntu 24.04 fixed browser installation. Vite build, offline candidate browser smoke, all 13 independent simulation smoke scripts and recovery module/browser tests passed. Vue HTTP smoke reached the locked construction panel but used an incorrect Close button label; update its selector to the existing accessible name `Close panel`. The corrected smoke needs a new run. Baseline format, lint, typecheck and sprite test failures remain; no checks disabled.
