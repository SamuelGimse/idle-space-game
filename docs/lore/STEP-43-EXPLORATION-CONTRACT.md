# Step 43 — Svale discovery and archive integration (#22)

Status: technical proposal, not runtime implementation or lore approval.
Audited main: 43da09b88d3bc236210c3116fd258db8eb76b145. Existing [SVALE-43.md](SVALE-43.md) owns proposed English text, content IDs and narrative. This document defines how those existing proposals could be implemented; it does not duplicate or approve their text. [PHASE-4.md](../PHASE-4.md) and [Arbeidsplan.md](../../Arbeidsplan.md) are authoritative. No step 43 runtime before #2 acceptance and Planner's explicit content/design approval. Physical EVA and recovery remain #24.

## Actual source and gaps

| Source | Current behavior | Step 43 implication |
| --- | --- | --- |
| src/sim/universe.ts | Seed 20261211, sector size 4096; fixed wreck is Svale, (1100,-120), radius 48, stock 1. wreck and asteroid are known by default. Generated objects have stable sector:x:y:kind IDs. | Keep wreck; never create a second Svale or derive ID from label/coordinate. A new signal cannot depend on seeing a new discovery ID, because wreck is already known. |
| UniverseSave | version 1, seed, elapsed, radarLevel, collectorLevel, extracted and discovered. Sector cache is bounded; target(id) regenerates sectors by ID. | Discovery position follows generated world definition; durable record does not depend on current camera, nearby sector or cache. |
| src/sim/exploration.ts | ExplorationSave has expedition, coffinFound, wreckSalvaged, asteroidOre, mining, miningSeconds, miningTarget. wreckSalvaged derives from remaining(wreck) = 0. recover consumes the unique wreck stock and sets coffinFound. | Already recovered is not the same as read. Current direct salvage is prototype, not evidence of physical EVA. No second resource owner in archive. |
| src/sim/session.ts | targetReadout requires known target; salvageTarget and salvageWreck require restored Cargo Hold, stopped/in range; current action deposits later wreck ore directly. radarTargets uses known IDs; setCourse delegates ShipSystems. | Separate read-only inspection/archive from recovery command. Keep target identity and navigation independent of available loot. |
| src/sim/flight.ts | ShipSystems persists position, velocity, autoTarget/route, damage and UniverseSave. setCourse stops prototype mining; flight does not depend on lore. | Reuse course/approach API; signal or archive must not stop AUTO or start travel. |
| src/ui/DeckView.vue / useDeckView.ts | Existing Radar and Target panels; target Set course currently disabled when remaining === 0; radar list sliced to first 30. collectTarget invokes prototype salvage/mining. | Permit navigation to known depleted wreck for inspection even if no recovery remains. Provide access to Svale and archive outside nearest-30 slice. No inspect button invokes salvage. |
| src/render/scene.ts | World positions rendered using shipAnchor + target.position - ship position; labels for known target and salvaged wreck. | Reuse existing world transform and target hit test; no lore state attached to render frame, text label or camera. |
| src/sim/saveSlot.ts / session.restore | Checkpoint v1 with detached session validation, previous checkpoint, journal and writer lock. | Extend typed snapshot and existing restore transaction only after #20/#8 coordination; never use separate localStorage flags or a second save. |

Current canonical source: [universe.ts](../../src/sim/universe.ts), [exploration.ts](../../src/sim/exploration.ts), [session.ts](../../src/sim/session.ts), [flight.ts](../../src/sim/flight.ts), [DeckView.vue](../../src/ui/DeckView.vue). Main is not the published build. Historical Svale lore and family rules in 04_Lyset_i_15.md, SVALE-43.md and LLM-ENTRY.md remain unchanged.

## Proposed integration boundary

Keep Exploration as the owner of exploration history and Universe as the owner of location and depletion. Introduce a small typed, deterministic lore substate attached to the existing ExplorationSave/session snapshot, with a separate static content catalog sourced from the approved revision of SVALE-43.md. No new global event bus, random story generation, separate economy, or unrelated roadmap. Proposed API names below are illustrative, not existing functions.

- observeSignal(targetId): validate known target; register existing svale.signal once. For new expedition, check the already-known fixed wreck on initialization/first simulation update, not on render or archive open. Keep discovery and notification separate; never mark signal as new on every load.
- decodeSignal(targetId): after signal available, add svale.broadcast; allow remote decode if approved. No navigation, stock or worker mutation.
- inspectKnownWreck(targetId): require known wreck and valid existing interaction range; use stopped condition if needed for safe near inspection, not Cargo Hold or Airlock. Record inspect/coffinLocated only on successful inspection; no reward. Inspection can be repeated.
- acceptRecoveryCommit(receipt): invoked only by the model's authoritative recovery transaction owned by #24 (or explicit validated migration). Requires verified unique delivery receipt and installed coffin for the same wreck. The operation consumes the wreck's single unique stock, establishes coffinFound and releases archive together once; do not let separate calls independently own the same reward. #22 must not implement a new immediate salvage callback.
- openArchiveEntry(contentId): validate available and prerequisite read IDs; mark read once but always allow reopening. Reading is pure with respect to movement, power, inventory, jobs, elapsed simulation and RNG. Derived availability must be stable after reload.
- recordFirstCoffinDelivery(receipt): future physical storage owner reports actual successful delivery to installed coffin. Existing key14 can also be revealed by approved physical handling/inspection path. Both paths use one stable ID and may never deposit a material or create another key. No key merely for opening the UI.
- beginExpedition: explicitly reset lore with the new expedition snapshot only through current confirmed reset action; no accidental reset on sector change, view switch or restore.

### Lifecycle and authority

| State / transition | Preconditions | Persistent effect |
| --- | --- | --- |
| Signal observed | Existing wreck known; expedition eligible | signal available; optional once-only quiet unread indicator |
| Broadcast decoded | signal available | broadcast available, read only if explicitly opened |
| Near inspection | Known wreck, valid range, safe approach | inspect, coffinLocated; no stock removal |
| Recovery pending/reserved | #24 starts a physical job | #24 owns reservation and cargo; coffinLocated may be registered; no installed coffin/complete archive yet |
| Physical delivery committed | #24 verifies installation and unique receipt | One consistent snapshot: wreck exhausted, coffin installed, recovered and archiveRecovered available |
| Archive opened | Recovered or explicitly approved archive-only legacy case | Available documents read independently; no reward |
| Private note unlocked | floor611 and unaRule have both been opened | lastDay available; order-independent |
| Drawing/reaction | Player opens eligible lastDay and drawing | reaction/drawing can register once; no Home Light installation |
| Key revealed | Valid physical delivery or handling with installed coffin | One non-consumable key fact; independent of reading order |
| Home Light moment | Later approved installed light and completed eligible family scene | Optional existing E10/T19 handoff only, not new #22 runtime |

Signal, inspection and reading never require salvage equipment, a paid upgrade, extra trip or mandatory popup. Existing lore's archive consists of four documents plus attached notes/recording/drawing; preserve IDs exactly as reviewed. All IDs below are proposed in the existing lore spec and not new approved canon. No real living-human confirmation, forced audio, timer/deadline or explanation of Stillheten.

## Save contract and invariants

Proposed nested schema: lore.version = 1; available, read, notified are unique content-ID sets serialized in deterministic lexical order; recovery receipt identity is either the existing authoritative recovery job/commit or null, not a parallel inventory. Record archive-only legacy provenance separately if approved. Optional key reveal is an available ID, not a new consumable stock. Avoid storing text or positions redundantly; stable catalog IDs are sufficient. Preserve original approved ID strings and mapping if later text changes.

Validate before applying to a detached CrewSession, then use existing checkpoint commit. Reject unsupported lore version, unknown IDs unless a reviewed migration maps them, duplicates, read/notified IDs not available, unavailable prerequisite states, contradictory receipt/stock/install, and any use of key or archive as a resource. A notification may be intentionally suppressed on migration (notified state should record suppression explicitly, without pretending the player read a log).

The following truth cases are proposed migration policy, not automatic migration on current main:

| Valid legacy snapshot | Proposed handling |
| --- | --- |
| expedition=true, coffinFound=false, wreck stock 1 | Preserve stock; no archive or key; initialize signal for known wreck without duplicate popups. |
| expedition=true, coffinFound=true, wreck exhausted | Preserve existing coffin and depletion; archive becomes retrospectively readable once, initially unread; no reward, auto dialogue or inferred key. Existing Exploration.restore may infer wreckSalvaged only when the old flag was absent and other state is valid. |
| expedition=false, coffinFound=true, wreck stock 1 (legacy/test start) | Preserve existing storage; this is not proof of Svale recovery. Do not mark found or claim archive. Review optional archive-only inspection path; never remove existing storage or grant second coffin. |
| expedition=false, coffinFound=true, wreck exhausted | Do not assume a real Svale delivery; old prototype may have consumed the wreck even when storage was already present. Require explicit legacy policy for archive provenance, retain inventory and depletion. |
| expedition=true and inconsistent coffin/depletion, invalid world stock, unknown IDs or conflicting receipt | Reject according to existing source validation/stronger new contract. Keep live state and source bytes. |

Do not infer which documents the player read or that the key was discovered because storage stock is nonzero. New saves with lore must maintain valid read prerequisites and unique receipt/ID state. Old saves without lore should preserve all unrelated fields, including 42e meals when loaded in their correct edition. Do not silently import experimental data into stable. Test prior checkpoint fallback and both adapters under real HTTP(S), coordinated with #20.

## UI and rendering handoff

Radar: use existing targetReadout/radarTargets, add signal/known/inspected/recovered state from model; allow course to known depleted wreck, and pin a tracked signal or provide lookup by ID so nearest-30 limit cannot hide it. Target panel separates Set course, Inspect, Decode/Read log and eventual Recover via #24. A stock-zero wreck can still be a valid destination; show honest unavailable reason for recovery. Existing prototype remains visibly prototype until coordinated replacement. Archive is a voluntary panel accessible aboard from existing Workstation/ship UI; it is not Work PC job creation. Group four entries and attached notes, show unread count from actual sets, preserve selection/scroll on reactive updates. Use existing panel types and queue revision or an isolated model revision; no new renderer-driven triggers.

Canvas: retain Svale's same position, radius and pixel art; optional weak icon or label, no forced flashing. Detached text remains accessible even after flying far from Svale. Audio uses quiet existing policy; transcript sufficient and playback user-triggered only. Do not trigger family events or render Home Light until approved design and actual implementation. Ellie remains aboard and never takes recovery work.

## Test contract and approval

See [step43-discovery-cases.json](../../qa/phase4/step43-discovery-cases.json) for scenario fixtures. They specify setup, action, expected model invariants; they are not executable game tests. Test exact target IDs, not names, and use real sessions and route APIs. Compare detached snapshot before/after read, duplicate triggers and invalid restore. Test at least one long detour across enough sectors to evict the bounded cache, then revisit the original ID. Verify matching Vue and generated offline UI, actual navigation, archive access, no automatic audio/dialogue, save/reopen and no duplicate loot.

Decisions requiring Planner: approval of SVALE-43 text/IDs; remote decoding and inspection preconditions; retrospective archive and archive-only legacy route; Home Light values and later implementation; #24 physical recovery commit protocol and #7/#23 bootstrap; #20 save schema and #8 meal compatibility. No changes to existing source, balance, assets, plan or releases. Missing original named rule files (.eslintrc.cjs, .prettierrc.cjs, jsRules.md, vueRules.md, sqlRules.md, O365DataObject.md) reported in LLM-ENTRY and absent from audited baseline. Actual ESLint, Prettier, TypeScript and package config read. Static content-ID and source-ID checks only; Node 24, lint/format/typecheck, game and browser tests not executed in this session.
