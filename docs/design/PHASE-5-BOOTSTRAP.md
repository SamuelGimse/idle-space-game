# Phase 5 shared bootstrap decision record — #60

Status: **proposal for Planner/user review, not approved balance or runtime**.
Audited typed main `9536b3c44beebfa0d8f17f653360b61f4cbe03c9`. Phase 4 acceptance and explicit
bootstrap approval remain prerequisites of #22–25. No change to lore IDs, saves,
release artifacts, recipes or worklist.

## Source of truth and current gap

| Rule | Status | Source |
| --- | --- | --- |
| Cargo Hold restore needs no material; unique coffin stays a historical discovery; real finite pre-coffin storage is required; no industrial Ellie | Approved design | PHASE-4, LLM-ENTRY |
| One solar panel, no active robot, three operational ordinary rooms at start | Approved design | PHASE-4 |
| Cargo 0 scrap/10 s, recover 5 scrap once; Smelter 3/15 s, Collection 2/20 s | Existing 42d prototype | restorationCatalog, roomRestoration |
| Airlock 1 bar/22 s, Smelter prerequisite; Workshop 2 bars/24 s; Lab 3/30 s; Probe Bay 4/40 s; Robot Bay 2/28 s; Pip 1/18 s | Existing 42d prototype | restorationCatalog |
| Svale stock 1, first asteroid stock 8, smelt 1:1/12 s; later generated asteroids 6–16 | Existing 42d prototype | universe, recipes |
| Current direct salvage can recover coffin without EVA; ore/mining/smelting and pre-coffin ore save gated by coffinFound | Existing 42d prototype | session, exploration |
| Physical cannon, collector buffer, EVA/suit/tether, probe launch/orbit and research | Proposals, not implemented Phase 5 | #22–25 contracts |

42d's order is cargo → scrap → smelter/collection; cargo → direct Svale →
coffin → direct mining → bar → Airlock. Replacing salvage with physical EVA
without changing the gate creates Airlock → coffin → ore → bar → Airlock.
A new cannon/collector hardware cost in iron or a Workshop requirement makes
another cycle: hardware → ore → bar → hardware. A robot, research or probe
required to obtain the first resource used to commission itself is another
cycle. An equipment repair that consumes all initial power/material without
a fallback is a liveness blocker even in an acyclic resource graph.

## Two bounded proposals

Both preserve physical custody: source → fragment → finite collector buffer →
carrier → storage → furnace input → bar carrier → storage → restoration. A
reservation is not an additional unit. Scrap recovery is a single event;
Svale yields one coffin and **zero ore**. Reading/inspection never creates stock.
The ledger below records completed transfers, not animation or real travel.

### A — ore first (recommended)

Keep observed 5 scrap and Airlock 1 bar. Cargo restoration grants 5 scrap
exactly once, pays 3 + 2 to open Smelter and Collection. The latter exposes
minimum already-installed starter cannon and collector, with no iron,
Workshop, robot or tech prerequisite. Use a finite real Cargo Hold crate
(proposal: 8 material units total, including inbound capacity reservations)
as valid pickup/delivery endpoint before the coffin. Allow only physically
reachable pre-coffin ore and bar custody/processing, not a global inventory bypass.

| Step | Scrap | Ore | Bar | Remaining first asteroid | Unique coffin installed |
| --- | ---: | ---: | ---: | ---: | --- |
| Fresh | 0 | 0 | 0 | 8 | No |
| Cargo + recover | 5 | 0 | 0 | 8 | No |
| Smelter + Collection | 0 | 0 | 0 | 8 | No |
| First ore physically delivered | 0 | 1 | 0 | 7 | No |
| First bar delivered | 0 | 0 | 1 | 7 | No |
| Restore Airlock | 0 | 0 | 0 | 7 | No |
| Equip starter suit/tether, EVA and install Svale coffin | 0 | 0 | 0 | 7 | Yes |

The remaining seven units include any fragments already emitted; no new
asteroid stock is created. Minimum first-coffin spend 5 scrap + 1 bar.
Restoration work 67 s and furnace 12 s, excluding travel, shots, capture,
manual EVA and scheduling. Requires finite pre-coffin storage and a matching
save validation change; original `Storage not recovered` gate cannot remain
unchanged for these valid physical states.

### B — coffin first

Change the *proposed* finite onboard scrap budget to 6 (one additional
guaranteed physical salvage unit, not repeatable), Airlock to 1 scrap and
Cargo Hold prerequisite instead of Smelter. Retain 3 + 2 for other rooms.
No ore needed to equip minimum EVA. Keep coffin gating for industrial ore
and smelting, then first cannon/collector readiness same as A.

| Step | Scrap | Ore | Bar | Remaining first asteroid | Unique coffin installed |
| --- | ---: | ---: | ---: | ---: | --- |
| Fresh | 0 | 0 | 0 | 8 | No |
| Cargo + recover | 6 | 0 | 0 | 8 | No |
| Smelter + Collection | 1 | 0 | 0 | 8 | No |
| Restore Airlock | 0 | 0 | 0 | 8 | No |
| Physical Svale EVA/delivery | 0 | 0 | 0 | 8 | Yes |
| First ore then bar delivered | 0 | 0 | 1 | 7 | Yes |

Minimum 6 scrap for all three early rooms, zero iron for coffin.
Airlock-first option could spend its 1 scrap immediately after Cargo;
this is the same budget, not a second source. The current 5 scrap budget
cannot fund all three rooms. A migration for already claimed scrap and
in-flight orders must define whether/how a *separate* one-time source exists;
no automatic refund or second scrap reward.

## Shared DAG and downstream minimum

    Cargo → finite storage, one-time scrap
      scrap → Smelter
      scrap → Collection → starter cannon + magnet
      A: starter equipment + temporary storage → first ore → first bar → Airlock
      B: extra one-time scrap → Airlock
      Airlock + starter EVA equipment + Svale inspection → unique coffin
      B: coffin + starter equipment → first ore → first bar
      remaining fragments / additional asteroids → later bars
      later bars → Workshop → Research Lab → Probe Bay
      later bars → Workshop → Robot Bay → Pip

A successful room-only progression must not require operating a research
technology, robot, or probe before acquiring its room materials. Probe
room needs Workshop 2 + Lab 3 + Bay 4 = 9 bars; adding Airlock (A) is 10,
or 9 (B). Adding Robot Bay/Pip costs 3 more, total 13 (A) or 12 (B).
First asteroid supplies 8 total, so deficits are respectively 2/1 for probe
chain, 5/4 with Pip. A concrete next source is the generated asteroid
`sector:2:0:asteroid` (existing deterministic generation guarantees at least
6); discover by movement within radar range, no mandatory research or robot
upgrade. Actual physical navigation/clearance and range need browser QA.
No need for later wreck ore, planet ore or a second Svale. All nine rooms
plus Pip require 15 bars in 42d (14 in B); do not promise enough from one
asteroid. Construction, Greenhouse, hardware upgrades, research costs and
probe build/energy are additional and not included in room-only totals.

## Power, capacity and outstanding approvals

Observed generation is 100 W, furnace 60 W, cultivator 5 W; prototype mining
40 W is **not** approved cannon power. Proposed sequential starter grants:
turn off optional loads when necessary; fire/capture/pressure/launch and
smelting must each individually fit actual 100 W supply, and total grants
per tick must not exceed generation. No invented battery or persistent free
power. No launch or mission readiness until actual technology, energy,
orbit, crew capability, safe return and capacity rules are approved. Minimum
starter EVA suit/tether availability without a further metal gate is required
by both proposals. Finite source/collector/temporary storage, capacity
reservations, blocked routes and cargo ownership must all be modeled by
#23/#24/#20; never assume an unlimited storage workaround.

Recommend **A** because it preserves current material prices and provides
the reusable pre-coffin storage mechanism required by Phase 4. B is a valid
alternative only if the extra finite scrap source and revised Airlock recipe
are explicitly approved. Resolve starter hardware geometry/availability,
power and capacity, EVA readiness, post-coffin capacity, research/tech and
probe/robot costs before implementation. Do not make phase 5 runtime changes
until #2 acceptance and user/Planner selection.

## Reproducible reference evidence

`tests/phase5Bootstrap.test.ts` imports actual room recipes, smelt recipe,
starter targets and deterministic next-sector generation. It checks both
proposal DAGs (including negative cycles), finite ledger/capacity,
one-time rewards, exact first-coffin budgets and the room-only probe/Pip
chain with additional ore. Run `npm test -- tests/phase5Bootstrap.test.ts`.
It is **not** a physical game implementation, path test, save migration,
or final balance approval. Follow with fresh-game real actor/browser runs,
all custody-phase save/reloads and actual power/geometry tests after approval.
The six older named rule files remain absent; use current actual configs.
