# Idle Space Game — LLM entry

GitHub is the source of truth. Do not depend on old ChatGPT conversations or ZIP builds for current project state.

## Start every coding or design session here

1. Read the actual current branch and commit. Default branch: `main`. Inspect changes before editing.
2. Read [Arbeidsplan.md](Arbeidsplan.md), the only active worklist. Read [PHASE-4.md](docs/PHASE-4.md), [RELEASES.md](docs/RELEASES.md) and [RECOVERY-STATUS.md](docs/RECOVERY-STATUS.md).
3. Read the actual repository configuration: `eslint.config.mjs`, `.prettierrc.json`, `package.json`, `tsconfig.json`, `.editorconfig` and relevant rule documents. The originally requested `.eslintrc.cjs`, `.prettierrc.cjs`, `jsRules.md`, `vueRules.md`, `sqlRules.md` and `O365DataObject.md` were not present at the recovery baseline. Do not pretend they were read or relax lint rules. If applicable rules are unavailable, report the blocker before claiming compliance.
4. Read only the active section of the worklist and the domain documents relevant to your task. Do not import all historical documentation into a chat at once.
5. Until 42d/42e are ported to typed source, use the [verified runtime recovery](https://github.com/SamuelGimse/idle-space-game/tree/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery) as the behavioral reference. The original 42d TypeScript archive is unavailable; do not wait for old chats or reconstruct from memory. Do not merge generated JS over typed source.

## Roles and handoff

- Planning chat: owns `Arbeidsplan.md`, priorities, dependencies, acceptance gates and current version status. Only one active plan owner; no independent competing worklists.
- Coding chat/Codex: implements a bounded task from the plan. Reuse existing systems, preserve saves, test, commit and push. Keep the stable published build unchanged until acceptance.
- Graphics/animation chat: commits approved source sheets, exports, animation metadata and previews; never labels a draft or incomplete state approved.
- Sound chat: owns current audio assets, manifest and runtime policy. Preserve the near-silent identity. Commit both source masters and runtime exports where available.
- Lore/design chat: updates the relevant current spec, catalog or chapter. Preserve latest decisions in GitHub; ask the planning chat to reconcile changes with implementation priorities.

At the end of each task, report commit SHA, files changed, checks actually run, remaining blockers and next task. Fetch the remote branch and verify the commit is reachable before deleting a chat. The planning chat records the result in `Arbeidsplan.md`. Do not create a new full ZIP build for routine handoffs. Use Git history. Keep a unique recovery source independently backed up until its remote commit is verified. Rotate chats only after the planning owner has recorded the handoff.

## Document map

| Topic | Start here |
| --- | --- |
| Active roadmap | [Arbeidsplan.md](Arbeidsplan.md) |
| Current architecture and restoration | [PHASE-4.md](docs/PHASE-4.md) |
| Stable/experimental builds | [RELEASES.md](docs/RELEASES.md) |
| Recovered 42d/42e executable modules | [Recovery branch, immutable snapshot](https://github.com/SamuelGimse/idle-space-game/tree/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery) |
| Approved walk atlas and P0–P4 drafts | [Character assets](docs/characters/assets/) |
| Art atlas v2.1 | [Art assets](docs/design/assets/art-v2.1/) |
| 42d historical verification | [STEPS-42D.md](docs/STEPS-42D.md) |
| Meal experiment | [42e README](experiments/42e-meals/README.md) |
| Ship design | [SHIP-DESIGN-UPDATE.md](docs/ship-design/SHIP-DESIGN-UPDATE.md), [STARTER-INTERIOR-v0.3.md](docs/ship-design/STARTER-INTERIOR-v0.3.md) |
| Characters, states and family | [characters](docs/characters/) |
| Design, systems, robots, skills and art lists | [design](docs/design/) |
| Lore | [lore](docs/lore/) |
| Audio | [sound manifest](docs/sound-manifest.json), [runtime policy](docs/sound-runtime-policy.json), [audit](docs/sound-AUDIT.md), [assets](src/assets/audio/) |
| Backup gaps | [RECOVERY-STATUS.md](docs/RECOVERY-STATUS.md) |

## Current design precedence

Approved current rules override older drafts: Callum Reid is the only playable human; Ellie (3) lives aboard and never takes industrial work orders. Both keep the established original pixel design, Callum with brown hair and no beard. Preserve original approved walking directions and transparency. The modular starter ship has twelve ordinary room slots (six per side), a central two-tile corridor, six side expansion hatches connected to it, a permanent full-width cockpit with rounded bow corners and panoramic glazing, and an integrated rear engine bay with visible reactor. One solar panel at start; only cabin, galley and workstation among the ordinary rooms are operative. Repair starts from the room's own menu, even with both PCs locked. Work PC and Construction/Build PC are physically installed on opposite sides of the cockpit and locked on a new game; Work PC tracks jobs after unlock, Build PC is for additional construction. Workshop (makerLab) is the physical crafting room. Existing separate Workstation (workshop) slot and IDs are preserved pending any explicit repurposing. Owner approved north Work PC / south Build PC placement and explicitly permits resetting development saves. Bridge v2 uses a separate checkpoint slot. Work PC activation after Cargo Hold repair is provisional; Build PC retains Workshop activation. See issue #85 and docs/ship-design/BRIDGE-V2.md. Quiet and eerie, not constant music or noise. See Phase 4 for exact requirements; older lore and layouts may conflict and are reference only.

## Engineering rules

The compact starter edition is selectable with `?starter=1` or the published compact launcher.
Its six rooms and four attachment hatches use separate saves from the original bridge edition.
See [Compact starter deck](docs/ship-design/COMPACT-STARTER.md) for its progression and manual checks.

Use TypeScript strict, Vue SFC script/template/style order, typed props, scoped styles, PascalCase components, multiline sorted named imports and attributes, keyed loops, no inline styles, no simultaneous v-if/v-for, computed template logic, semicolons, single quotes, trailing commas, strict equality and existing shared systems. Follow the repository's actual lint/format configuration; do not invent an unrelated framework or declare unrun checks passed.
