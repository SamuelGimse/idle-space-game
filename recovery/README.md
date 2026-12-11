# Recovered 42d and 42e runtime

The original 42d TypeScript archive was not recoverable. These directories contain the actual executable ES modules extracted from the stable 42d and experimental 42e published HTML on main at 7dcf2c8a448514f927c7da7e235a2cda0cb6b0b8. All 131 module entries were checked against the original embedded module bytes using Git blob SHA-1. Unchanged modules share Git blobs. The only modified files are the generated HTML entry points, whose import maps now load the extracted files rather than data URLs.

This is a recovery branch, not the active codebase, a new release, or a claim that missing TypeScript types, Vue SFC updates, original tests, comments or toolchain configuration have been recovered. Read `LLM-ENTRY.md` and `Arbeidsplan.md` on main before coding. Use 42c typed source on main as the integration base. Port 42d behavior and then the separate 42e meal experiment, preserving save compatibility. Do not merge generated JS over typed source.

Serve this directory over HTTP locally, e.g. `python -m http.server 8080` from recovery, then open /42d/ or /42e/. Use a separate origin/browser profile and exported copies of saves. These extracted entry points have not undergone fresh browser acceptance. The official stable and experimental pages on main were not modified.

See manifest.json for module names and exact Git blob hashes.
