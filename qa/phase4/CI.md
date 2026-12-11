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
