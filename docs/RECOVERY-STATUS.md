# Recovery status — 11 December 2026

This is a recovery audit, not a release or competing worklist. The active plan is [Arbeidsplan.md](../Arbeidsplan.md).

## Verified on GitHub

- Stable 42d HTML and separate experimental 42e HTML are unchanged. Main contains 42c TypeScript/Vue source.
- [Immutable runtime recovery](https://github.com/SamuelGimse/idle-space-game/tree/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery), commit `b4b6d39b8fcf6405b69130b47c94646b3599dcac`: all 65 stable and 66 experimental module entries were recovered from the published HTML. Each Git blob SHA-1 matches the original embedded bytes. The recovered entry points use a local import map instead of data URLs. [Module manifest](https://github.com/SamuelGimse/idle-space-game/blob/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery/manifest.json). This secures actual executable behavior, not missing original TypeScript types, Vue SFC updates or test sources. No fresh browser acceptance was run.
- All 43 OGG runtime filenames declared by sound-manifest.json v0.2 are present in src/assets/audio. Each Git blob SHA-1 matches the original Sound-Web-v02-Integration.zip exactly. Runtime playback and WAV masters were not verified.
- Audio manifest, runtime policy and integration audit are committed.
- Available current text documents are preserved: 42d test report, character/family plans, design/system/robot/skill/animation/drawing catalogs, ship brief and lore chapters 01–08. JSON was parsed before transfer; transferred text size matched the original files except one added final newline in the ship-systems JSON.
- Current phase, worklist, entry instructions and domain documents are independent of chat memory.
- The following seven graphics files are recovered and byte-identical to the available original archives (Git blob SHA-1):

| File | Original Git blob SHA-1 |
| --- | --- |
| [walk-approved.png](../docs/characters/assets/walk-approved.png) | `e7433bc70fb7231ca6660d117e9814201755af09` |
| [action-drafts.png](../docs/characters/assets/action-drafts.png) | `6bccc35507d44a8b3628db9d71036eedaacaba9b` |
| [actions.json](../docs/characters/assets/actions.json) | `4baf017e5a4c9f361f8711119ec0f5549a687fa1` |
| [Review.html](../docs/characters/assets/Review.html) | `214e246fa1a4e9692d11f3901f573767bfb12182` |
| [sprites.json](../docs/characters/assets/sprites.json) | `5cc04f9e5723111792653fe410ff5c98648c0f5a` |
| [atlas.png](../docs/design/assets/art-v2.1/atlas.png) | `2597fa1ad27daec3045b3b25e14b14d44081fa2a` |
| [Idle-Space-Art-Book.html](../docs/design/assets/art-v2.1/Idle-Space-Art-Book.html) | `24bcc14cd32d8353f1bd412e959814601df039d5` |

The approved walking sheet and its metadata must not be replaced with older rejected v4 art. P0–P4 action drawings remain drafts, not approved runtime animations. The art atlas and artbook preserve the v2.1 visual collection, not every separate original export or authoring file.

## Remaining limitations and handoff

| Required item | Status |
| --- | --- |
| Original project42d.zip / 42d TypeScript/Vue | Not recoverable from visible files. Actual 42d/42e generated modules are now secured. Port them to existing typed source. Do not wait for historical chat recovery. |
| Original plan42d.md | Not visible. Current plan was reconciled from the surviving plan, report and published releases. |
| Original WAV masters / full sound v0.2 package | Not visible; all 43 web OGG files are verified byte-identical. Missing masters do not block runtime development. |
| Original graphics packages | Approved walk, draft action atlas, corresponding manifests, review HTML, v2.1 art atlas and artbook now verified on GitHub. Remaining unique robot/character/master assets need an independent copy and import. |
| Latest modular ship concept references / image-generated source art | Written specifications and existing in-game art preserved; not every unique concept image is verified. |
| Original named coding-rule documents | Not present in the repo baseline. Actual ESLint/Prettier configuration exists. Report any missing applicable rules; never claim that unrun checks passed. |

No files or chats were deleted during the audit. Core game work can resume without old chats. Do not discard the only surviving copy of a unique asset; retain an independent backup before deleting the conversation that contains it. The repository is public; commit only game-related material intended for publication.

## One-time asset handoff

The four original ZIPs were materialized and passed ZIP integrity checks. They are included in the 33,285,136-byte `Idle-Space-asset-recovery.zip` handoff; SHA-256 `ce4d623997af0e552052a713faddd9437d5a3eff98f1d903bd6b775cf6270d62`. This archive is not itself a verified GitHub backup. It contains originals beyond the seven individually recovered files. Save an independent local copy, then use Codex with filesystem access to import only remaining unique authoring/export assets and verify the push. Do not overwrite runtime source or approved assets, or commit redundant historical build archives.

| Original archive | SHA-256 |
| --- | --- |
| Reid-P0-P4-Prove.zip | 9f908e953f5b6ca80b409dddf38203083b1bddcadfd8cd5c04c036c7964c63a1 |
| Reid-Character-Atlas-v4.zip | 1fdabbf51927aed6cf85fb9023008f67d64f1b9d4f77803cfbd88cfc14062998 |
| Robot-State-v2-Integration.zip | 632426b915bab09faadb85e74fb6b59be0ec212488908c0a9e18f6065c54cc2e |
| Idle-Space-Art-v2.1.zip | 2be30be3e6b08dbf41663c842882b177558244de19f10e57910fa1b92d6b1869 |

The old v4 character pack is reference material only. Full source-package binary upload is not supported by the available connection from the isolated file container. The recovered files listed above were instead extracted from accessible original material and checked against the archive hashes.
