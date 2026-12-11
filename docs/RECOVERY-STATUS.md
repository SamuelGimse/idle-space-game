# Recovery status — 11 December 2026

This is a backup audit, not a release or a new worklist. The active plan is [Arbeidsplan.md](../Arbeidsplan.md).

## Verified on GitHub

- Baseline main: `491f159b764ad486dd0629bf3d93cf4baeaa68d9`. Published 42d and 42e HTML are present, with 42c source.
- All 43 OGG runtime filenames declared by sound-manifest.json v0.2 are present under src/assets/audio. Each file's Git blob SHA-1 calculated from the recovered original Sound-Web-v02-Integration.zip matches the remote tree exactly (43/43). No missing, extra or differing OGG files. This is a byte-identity check for the web audio; original WAV masters and runtime playback are not verified.
- Audio manifest, runtime policy and integration audit are committed.
- Available current text documents are preserved: 42d test report, latest character/family plans, design/system/robot/skill/animation/drawing catalogs, ship brief and lore chapters 01–08. JSON was parsed before transfer; transferred text size matched the original files except one added final newline in the ship-systems JSON.
- Current phase, worklist, entry instructions and domain documents are now independent of chat memory.

## Not yet secured; do not delete the only remaining copies

| Required item | Status |
| --- | --- |
| project42d.zip / 42d TypeScript source | Not present on main; source archive no longer visible in the current file inventory. Stable 42d HTML is not a substitute for the source. Recover from original chat/local backup before deletion. |
| plan42d.md | Original no longer visible; current plan reconciled from 42c plan, 42d report and published 42e release. Do not claim byte-identical recovery. |
| Original WAV masters / latest full sound package v0.2 | No WAV/FLAC masters in repo. Runtime OGG collection complete and byte-identical to the original web ZIP. Preserve masters or recover them from local backups; verify binary checksums before deleting. |
| Reid-P0-P4-Prove.zip, Reid-Character-Atlas-v4.zip, approved walk/source sheets | Specs preserved, but repo has temporary character PNGs; full approved animation source/export set not verified or committed. |
| Robot-State-v2-Integration.zip and Idle-Space-Art-v2.1.zip | Runtime robot/art assets exist, but not all original prototype/export files or master sheets have been compared. |
| Latest modular ship concept references and image-generated source art | Phase 4 and written briefs preserved; complete set of latest binary references not verified. Older layout drafts are not authoritative. |
| Original coding-rule documents listed in LLM-ENTRY.md | Not in baseline repo. Actual ESLint/Prettier configs exist. Recover applicable originals before claiming full rule compliance. |
| Embedded/linked PDFs, concept illustrations and prototype HTML in recovered guides | Text and data catalogs preserved. Original references may still point to unavailable project attachments. Audit unique assets; do not treat every linked file as already backed up. |

No files or chats were deleted during this audit. Keep any chat that contains a unique approved asset or source archive until the remote commit contains it. The repository is public; commit only game-related assets intended for publication. Never publish secrets or personal information.

## Recovered binary handoff (not yet on GitHub)

Four original asset archives were materialized and passed ZIP integrity checks. They were packaged for a one-time Codex handoff as Idle-Space-asset-recovery.zip (33,285,136 bytes). This is not a remote backup. The user must retain/download the package and commit unique assets with Codex before deleting their only source. Do not commit redundant historic game builds.

| Original archive | SHA-256 |
| --- | --- |
| Reid-P0-P4-Prove.zip | 9f908e953f5b6ca80b409dddf38203083b1bddcadfd8cd5c04c036c7964c63a1 |
| Reid-Character-Atlas-v4.zip | 1fdabbf51927aed6cf85fb9023008f67d64f1b9d4f77803cfbd88cfc14062998 |
| Robot-State-v2-Integration.zip | 632426b915bab09faadb85e74fb6b59be0ec212488908c0a9e18f6065c54cc2e |
| Idle-Space-Art-v2.1.zip | 2be30be3e6b08dbf41663c842882b177558244de19f10e57910fa1b92d6b1869 |

Reid-P0-P4-Prove contains walk-approved.png, the approved walk atlas, and incomplete P0–P4 action drafts. Its approved walk must not be replaced by the older v4 atlas. All other new action drafts still require approval. The v4 pack is a reference for unique master assets, not an approved integration. Keep runtime source unchanged during recovery. Binary upload from the isolated file environment to GitHub is unavailable through the current connector; Codex with filesystem and repository access is needed for this handoff.
