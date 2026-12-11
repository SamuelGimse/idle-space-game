# Phase 4 — Work PC pause, priority and assignment audit (#21)

Baseline: 034f2fff3cfa46a4f1480f438adb886f906468a2, typed 42d. This is the first audit/contract delivery; no shared session, crew, UI or offline adapter changes. #8 owns meal porting; #18 owns hatch geometry. Proposed behavior is not approved gameplay. Existing room/machine menus create jobs; Work PC manages them; Construction PC creates new modules only.

## Current code audit

| Work PC tab / type | Existing implementation | Gap |
| --- | --- | --- |
| Work: manual station order | CrewDirector.enqueue, queueRows, activeOrderId/progress; setPriority and moveOrder on waiting orders; cancel(id) / skipCurrent for active order. WorkQueuePanel.vue emits reorder/remove/priority. Callum only. | No persistent manual pause/resume; active priority not editable; no per-row assignment. Active cancel can be a no-op if skipCurrent guards apply; no result reason. |
| Work: room restoration and Pip commissioning | CrewSession.requestRestoration/cancelRestoration, RoomRestoration.rows. DeckView shows real progress and Callum. Cancellation allowed before pickup, or for zero-material restoration. | No per-order priority, pause/resume or worker assignment. Collected materials cannot be cancelled; collected at zero progress means cargo still in transit. Status Restoring is too broad to distinguish transit from work. |
| Work: background/family | CrewDirector.suspendJob preserves manual order and non-leisure background jobs for resumption; schedule, blocked path and external priority can suspend jobs. Harvest and family have explicit eligibility. | This is automatic interruption, not user pause. Family/sleep/leisure and Ellie routines must not become industrial orders or expose arbitrary workers. |
| Work: external jobs | CrewSession.externalDestination/workExternal own food delivery, furnace repair, construction and room restoration; manual flight uses a separate destination. | Not all external jobs have independent queue rows or persisted manual pause; do not fake rows, progress, costs or ownership. |
| Production: smelt iron | ProductionOrders statuses waiting-materials, reserved, carrying-ore, smelting, ready-output, carrying-bar, completed, cancelled. Only waiting-materials/reserved can cancel. ProductionPanel assigns default/auto/pip/callum per pending order; assignment is locked while carrying. | No per-order pause or order priority; automatic machine priority is a different control. UI lists Pip even when unavailable, and useDeckView reports cargo delivery for every rejected assignment. Smelting is done by Furnace, not a selectable person. |
| Production: automatic smelt | setMachinePriority(off/low/normal/high) sets machine policy; off cancels cancellable automatic orders, not already collected work. Auto orders excluded from manual capacity. | Off is not a lossless pause. Do not equate automatic policy, per-order priority or actual machine power. |
| Construction | BuildQueue.move/cancel/place; stage carrying or building locks cancel/placement. Reservation allocated from FIFO eligible order positions. BuildQueuePanel manageOnly hides new order and placement controls. | Reorder/drag are currently allowed even on active rows; no pause/resume or worker assignment. Do not move an active site's physical progress or custody. |
| Upgrade | CrewDirector.upgradeComputer / canUpgrade adds capacity immediately; explicit prototype with no modeled cost. | No queued upgrade work exists. Keep prototype label; do not add imaginary queue rows, resource cost or pause controls. |
| Other | Room/furnace/robot/cultivator/flight/radar/target object menus manage their actual model actions. | A furnace power outage or cultivator switch is not a Work PC pause. Later EVA/probe and paid upgrades are outside this issue. |

Source: src/sim/panels.ts, session.ts, crewDirector.ts, production.ts, transportPolicy.ts, buildQueue.ts, roomRestoration.ts, domesticFood.ts, content/workCatalog.ts; src/ui/DeckView.vue, WorkQueuePanel.vue, ProductionPanel.vue, BuildQueuePanel.vue, useDeckView.ts. Existing docs/STEPS-42B.md reports older offline checks, not current browser/Vue acceptance. scripts/build-offline.mjs is a generator, not evidence that current UI has been independently tested.

### Existing scheduler semantics

- Manual work chooses smallest priority rank then queue order, skipping blocked/unready entries; active manual job is not preempted just by moving a waiting row. External priority, family schedule and blocked route can suspend/resume the same work ID.
- Global capacity counts waiting + active manual, manual production, build and restoration rows; automatic production is excluded. An active manual row is outside queueRows. Cancel removes an order, pause must not free its slot.
- Production reserves ore before pickup; a carried unit is owned by current actor until delivery. chooseTransportWorker permits Auto fallback before pickup; explicit worker waits. setTransportPolicy/assignTransport may change future policy, not switch an actor mid-cargo. Pip is transport-only and must be installed; Callum remains sole playable human.
- Construction move recalculates eligible reservation ordering; carrying/building are excluded from reallocation. Restoration requests reserve by room ID. Zero-material Cargo Hold uses work time only. Neither construction nor restoration can cancel after material withdrawal under current rules.
- Session.restore validates active ownership; production/restoration/construction reconstruct reservations from snapshots. New pause fields must be coordinated with #20 and #8. No second queue or transient UI-only pause map.

## Proposed shared capability contract

A read model should be derived from the real subsystem, never parsed from human-facing status labels. Use namespaced stable identifiers (manual:number, production:string, construction:build-N, restoration:roomId); keep original model IDs for dispatch. Suggested fields: kind, sourceId, stage, priority if supported, progress if measured, worker/effectiveWorker, requestedAssignment, allowedAssignments, capacityCost, blockers, capabilities. Each capability returns allowed plus an explicit reason when disabled. Existing APIs remain the command owners; UI and offline adapter share the same read model and validated commands.

| Action | Proposed semantics |
| --- | --- |
| Pause waiting job | Mark order explicitly paused and non-dispatchable, keep ID, reservation, progress, queue position and capacity cost. No worker selected while paused. |
| Pause active job before pickup | Stop at a valid movement boundary; release route ownership without releasing order reservation. Freeze work progress. Resume only when eligibility/route permits. |
| Pause carrying | Do not drop, teleport, transfer or refund cargo. Reject immediate pause with Cargo in transit; optionally propose pause-after-delivery only if a persisted safe boundary exists. Same actor completes physical delivery. |
| Pause machine/installed material work | Keep machine input/output and elapsed work; suspend only if the model can hold the stage safely. For unsupported stage disable with explicit reason rather than pretending. |
| Resume | Clear explicit paused state once; preserve same ID, progress, reservations and position in its priority group. Other blockers (power, schedule, route, storage) remain real blockers. |
| Cancel | Existing pre-pickup semantics release only that order's reservation and remove order. Never label cancellation pause or simulate cancellation after irreversible pickup. |
| Priority/reorder | Affect future scheduling only; stable order within each priority. Existing manual high/normal/low, production machine policy and construction FIFO stay separate until design approves per-order support. |
| Assign | Separate requested vs effective worker. Allow Callum, Pip and Auto/default only for transport stages that actually support them; disabled for carried cargo, unavailable robot and incompatible skill/station. No Ellie industrial orders. |
| Upgrade | Prototype immediate action remains separate; no queue controls until actual cost and work exist. |

Proposed disabled reasons: unsupported-action, unavailable-worker, cargo-in-transit, active-site, waiting-material, route-blocked, schedule-break, power-off, capacity-full, terminal-order, stale-order, offline-equipment. Not all blockers disable every action: waiting-material may be cancelled/paused; blocked route may be paused but not dispatched; power-off may resume user pause while retaining power blocker. Do not infer action availability from a single locked boolean.

### Integration constraints

1. Implement only after #8/#18 coordination and #20 save-field review. Add explicit user pause separately from automatic suspension. Preserve existing save defaults (no pause) and reject invalid references atomically. Resume after reload by ID, not current UI index.
2. Model is authoritative: each action revalidates current state and returns success/failure plus reason; stale UI action is harmless. Update row and queue revision from actual model transition. Both adapters show equivalent status, including route/family/power and cargo lock.
3. Work PC remains manage-only. Existing object menus create restoration, production, repair and robot orders. Construction PC is offline until makerLab restoration and creates only new construction. Do not add another queue or fake temperature/battery telemetry.
4. UI exposes disabled reason adjacent to or accessible from control; explicit Pause and Resume; Cancel distinct from Remove. For active work use its real row identity. Preserve compact scrolling, focus, stable keys, valid keyboard controls; do not close panel on queue revision.
5. Preserve family sleep, breaks, autonomous meal/food behavior and cargo priority. Ellie is never available for industrial work, transport or construction. Robot is unavailable before commissioning; no new robot capability.
6. Use test matrix in [work-queue-cases.json](../../qa/phase4/work-queue-cases.json). Cases record present behavior separately from proposed acceptance; pending behavior must not be called implemented. Run model tests plus actual Vue and generated offline browser tests at the same SHA; #2 owns final QA.

## Known defects / review targets

- ProductionPanel disables assignment only for carrying-ore/bar. A request for unavailable Pip reaches assignTransport, returns false, but useDeckView reports Current cargo must be delivered first; display reason from actual policy.
- BuildQueuePanel renders active rows draggable; move() can reorder them even when cancel/place are locked. Determine whether future priority-only ordering can be safely allowed without active site movement; until coordinated, do not change runtime.
- Active manual cancel has no typed outcome and skipCurrent has phase/activeTransport guards. Confirm visible row, command and model result are consistent rather than always hiding the row.
- RoomRestoration.rows says Restoring whenever collected (including transit before first work tick). Expose real transit/work stage from model; preserve material reservation and consumed stage.
- Turning automatic production off cancels waiting auto orders; not pause. Make clear in UI and tests.
- No persisted explicit pause exists across supported order types. Add explicit fields only after persistence contract approval. No new balance, costs, upgrade mechanics or UI changes in this audit.

## Verification and next step

Read actual eslint.config.mjs, .prettierrc.json, package.json, tsconfig.json, .editorconfig, .nvmrc, LLM-ENTRY.md. Original .eslintrc.cjs, .prettierrc.cjs, jsRules.md, vueRules.md, sqlRules.md and O365DataObject.md absent. No Node 24 checkout/dependencies or browser available. JSON cases parsed and verified for unique case keys and actual production status coverage against source. No runtime tests, lint, format, typecheck or browser checks executed. No source, release or active roadmap changes. Issue stays open for implementation and acceptance.
