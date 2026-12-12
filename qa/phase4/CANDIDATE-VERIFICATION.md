# Candidate verification (#61)

The current candidate was generated from source `0fc78f517b1eb678a58e656848bee28a1b7dca91` by [source CI](https://github.com/SamuelGimse/idle-space-game/actions/runs/48882860865) and [build run](https://github.com/SamuelGimse/idle-space-game/actions/runs/48945047361). The previous transient workflow verified Node 24, lockfile, actual Vue/Chromium persistence/restoration/touch/audio and published isolated HTML. It was removed from main after publication. This task adds read-only verification, not a second deployment pipeline.

From a clone with the intended source commit available:

```sh
python -m unittest discover -s qa/phase4 -p test_candidate_verification.py
python qa/phase4/verify_candidate.py --expected-source 0fc78f517b1eb678a58e656848bee28a1b7dca91 --browser
```

Install Playwright 1.55.0 and Chromium as in the existing Phase 4 workflow before the browser command. For promotion evidence add `--github` (authenticated GitHub CLI with repository Actions read permission). The expected source must come from the intended release decision, not blindly from the manifest. The script checks the exact dependency lock at that commit, SHA-256 and Git blob hash, Node/npm provenance, namespace and browser flag. With GitHub evidence it verifies successful source CI at that SHA, build run identity and workflow-only source diff, successful candidate browser/isolation steps, and downloads the retained artifact to compare both HTML and manifest byte-for-byte. If the artifact expired, verification fails; rebuild and reverify instead of trusting stale evidence. The GitHub evidence check supports the currently recorded candidate workflow; a future builder with different step names/artifact structure needs explicit review.

HTTP browser checks serve the actual Pages root without caching using a fresh disposable context, verify the four links, open candidate from the launcher, make a real local save, and check IndexedDB opens, lock requests and unchanged synthetic stable/experimental journal sentinels. No real user data, no deployment, no stable or candidate HTML modification. Static validation alone is not promotion evidence; even successful GitHub and browser checks do not replace Phase 4 acceptance (#2) or explicit authorization.

CI integration: the existing browser job runs negative tests and checks the current published candidate snapshot; GitHub artifact retrieval is opt-in because CI artifacts expire. Source checkout uses full history only in that job. No expanded permissions or auto-promotion.
