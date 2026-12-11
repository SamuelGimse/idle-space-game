# Step 43c — Physical planet expedition and Mining Probe Bay (#25)

Status: technical proposal and acceptance fixtures, not approved runtime, economy or art.
Audited main: 95f2afe6cebabd93d3bdc069904bbec0ab8e1d16. The active plan and PHASE-4 require a separate physical probe, never a permanent planetary landing of the main ship. No implementation until #2 approves phase 4, #22–24 are accepted and Planner approves the dependencies and design. Reuse [physical mining](STEP-43A-PHYSICAL-MINING-CONTRACT.md), [EVA contract](STEP-43B-EVA-CONTRACT.md) and [migration contract](LAYOUT-MIGRATION-CONTRACT.md). No new research, robot, energy or progression system just to bypass a prerequisite.

## Source audit

| Source | Actual capability and missing work |
| --- | --- |
| content/home.ts / restoredEquipment.ts | Modular probeBay is a 7×7 ordinary room at (33,15); probeCradle fixture is local (2,2), 3×3, with approach (3,1) facing south, empty sprite. Existing infrastructure is not a launched probe or moving floor hatch. |
| content/restorationCatalog.ts | Probe Bay restoration costs 4 ironBar, 40 s, after researchLab; researchLab costs 3 after makerLab (2 after Smelter). These are prototype room recipes, not probe/research unlock requirements. |
| sim/universe.ts | SpaceTargetId, deterministic sector:x:y:planet, stock/deepStock, orbit radius/period/phase for some generated objects. target(id,time) calculates world position; UniverseSave retains time, discoveries, extracted, radar/collector levels. remaining/consume currently expose deep stock at collector L2. No terrain, mineral-specific or stable main-ship orbit state. |
| sim/flight.ts / exploration.ts | ShipSystems position, velocity, AUTO course, collision and stopped state. Prototype planet collection is range/stopped/power gated, calls direct ore deposit after work. No orbit insertion, detached probe trajectory or landing. |
| sim/session.ts / crewDirector.ts | Existing queue, Callum Journey, Pip transport, domestic food and family scheduling. No actor absence or mining-droid control; Pip is not implicitly a mining droid. |
| sim/inventory.ts / production.ts | Integer material stock, owner reservations and physical smelter transport. No probe cargo compartment, destination capacity reservation or planetary extraction ledger. |
| sim/shipGeometry.ts / corridorGeometry.ts / render/scene.ts | 16 px tiles, ship anchor and collision union, real exterior world transform. #18 route-only corridor projection is not actual hull geometry. No animated opening floor collision. |
| sim/saveSlot.ts / session.restore | Existing detached validation and checkpoints. Extend compatible save transaction only after #20 and scheduler review; do not add second storage namespace just for one mission. |

## Room and probe geometry

Use the existing probeBay room and probeCradle ID. Proposed conceptual local grid (not an approved collision asset):

    y0  .......
    y1  ...A...
    y2  ..PPP..
    y3  ..PPP..
    y4  ..PPP..
    y5  .......
    y6  .......
        0123456

P = current central cradle footprint and candidate under-probe hatch, A = current north approach, dots = potential walkable ring (subject to fixtures and actual doors). Keep ordinary room entrance from main corridor, and a free route around all four cradle sides. Exact ship dimensions and probe silhouette require #18/graphics review. Floor hatch is dedicated below cradle, not any of the six side expansion ports, not an EVA airlock and not the normal corridor door. Draw distinct hull/closed hatch, lowering mechanism, landing clamps, probe body and open floor foreground. Do not mark ring cells walkable merely from diagram; use actual ship geometry, blocked fixtures and door rules. Need enough area to move crew, unload cargo and protect approach from open shaft. A probe is separate from main-ship hull after physical release; no dynamic main-ship hole affects unrelated rooms.

Proposed chamber safety: close pressure-rated inner boundary before depressurization; open floor hatch only when chamber safe, crew seated/sealed, no actor in drop zone, clamps controlled and exterior clearance reserved. A sealed probe maintains its own cabin state; Ellie/Pip cannot enter a cycling chamber. Pressure mechanics should reuse the #24 interlock contract, not copy a conflicting pressure system. Restore safe chamber after launch; reopen for normal access when hatch closed and pressure normal. Recovery re-reserves chamber and approach, clears unrelated occupants and equalizes before the floor opens. Floor never closes on probe, actor, cargo or moving mechanism. Reserve swept launch/recovery clearance against actual hull, expansion modules and nearby planetary collision; block geometry changes that invalidate it.

## Eligibility, orbit and ownership

- Restored probeBay and actual commissioned probe, required approved mining tech/mineral level, operational launch/return hardware, explicit mission destination and available compatible operator. Current restored cradle alone is insufficient. Prototype collector upgrade is not a real research unlock. Do not reuse it silently for new deep-mining progression.
- Callum or future explicitly compatible mining droid only, never Ellie and not currently installed Pip by default. No concurrent EVA or another probe using the bay. Before Callum boards, finish physical cargo/meal delivery; suspend ordinary work via existing scheduler, preserving ID, reservations and progress. Callum absent means no manual piloting, industrial tasks, maintenance, sleep/meal or family job assigned aboard. Ellie continues independent safe onboard activities; no new neglect penalties or forced scenes. Compatible droid absence blocks its transport/other jobs while Callum can work aboard if safety permits.
- Stable orbit requires a real relative position/velocity and orbit-hold model. Current ShipSystems.stopped merely means negligible speed/no AUTO; it is not orbit. Define target center at simulation time using Universe.target, distance r, relative velocity v (ship minus moving planet), target orbital band and safe clearance from full hull. Approved orbit-hold controller maintains bounded relative radius/velocity and phase; require actual stability across consecutive fixed ticks, not one instantaneous flag or UI checkbox. No invented gravitational physics or fake orbit readout.
- Proposed kinematic reference: planetCenter(t) + orbitRadius*(cos phase,sin phase), relative tangential velocity derivative, phase evolves deterministically at approved angular rate. Follow actual planet motion; finite, continuous pose; verify collision/clearance. Numeric radii, period, tolerances, minimum hold duration and energy requirements need approval. Keep main ship on this orbit while probe away; lock manual/AUTO course changes, departure, incompatible hull edits and conflicting EVA. Allow only approved autonomous orbit hold and safe corrections. If orbit stability fails, stop new extraction, preserve rendezvous plan and recover via safe hold/return, not teleport either craft.

## Proposed deterministic mission lifecycle

One mission ID, operator and targetId; use existing Work PC task tracking, not a competing queue. Model guards each transition and advances only via fixed simulation ticks and actual arrival/work. Planet approach/release states distinguish physically on main ship from detached probe.

| Phase | Guard/action | Next |
| --- | --- | --- |
| queued | Validate bay, tech, operator, approved capacity and energy/return plan; reserve mission slot. | establishOrbit |
| establishOrbit | Use actual course/orbit controller; wait for verified stable orbit and safe release clearance. | board |
| board | Operator physically reaches probeCradle approach and boards; seat/cargo clear, lock bay and exclusive crew. | seal |
| seal | Seal probe and chamber; both ordinary inner boundary and floor hatch closed; equalize chamber. | lower |
| lower | Safe pressure and verified clearance; open floor, lower clamped probe through physical mechanism. | release |
| release | Probe clears hull; unclamp at actual world pose, initialize separate velocity from main ship/orbit and launch mechanism; close floor when clear. | outbound |
| outbound | Start motor and traverse deterministic safe route toward target's landing/extraction site; main ship stays in orbit. | extract |
| extract | Probe arrives at actual approved site; extract discrete mineral units through work/power, reserve local stock, transfer to probe cargo; no direct ship deposit. | return |
| return | Stop extraction on recall, full cargo, completed order or safety threshold; follow saved ascent/return route to moving main-ship rendezvous. | rendezvous |
| rendezvous | Match relative pose/velocity within approved safe tolerance, reserve bay; verify chamber, hatch clearance and return approach. | recover |
| recover | Equalize/open floor, physically raise and clamp through same hatch; clear threshold then close; repressurize to safe interior. | unload |
| unload | Operator exits to actual safe tile. Reserve storage and unload physically from cradle/bay through existing transport orders; loaded carrier fixed. | complete |
| complete | All remaining cargo is valid bay custody or delivered according to approved policy; close mission and release operator/locks once safe, preserve receipt IDs. | terminal |

Clarify complete semantics at review: recommended release operator after safe reentry, but mission/bay remains occupied until all cargo delivered or explicitly stored in a finite bay buffer. Don't permit a new launch that overwrites held cargo. During unload a compatible already-commissioned transporter may help; no duplicate carrier. If crew is Callum and family/sleep interrupts unloading, maintain custody and resume actual work.

### Return and interruption rules

One Recall command, no continuous input required. Before release, reverse lower/seal/boarding steps safely, release unused reservations. After release, return through same physical bay; don't teleport or credit cargo. Extraction ends when approved mission capacity, target remaining stock or requested amount exhausted; also return before reserve energy/time envelope becomes unsafe. No permanent loss of crew/probe/unique items: proposed emergency safe-return/hold mode independent of ordinary ship solar interruption, modeled explicitly, not unlimited free extraction. Need approved fallback propulsion, orbit behavior and pressure mechanism before launch can be accepted. No invented battery or oxygen mechanic now. If destination full, retain real cargo in probe/bay, block additional launch and expose storage requirement; no overflow. If blocked hatch or orbit unsafe, hold at validated safe rendezvous point and retry after clearance; no docking through solid hull or silent lock release. Power loss freezes powered work, never generates ore; restoration resumes valid stage. A recalled mission retains acquired cargo and existing source depletion; release only unextracted reservations.

## Mineral and material authority

Use Universe target IDs and actual planet location at simulation time. Proposed mission-local deposit references derive deterministically from planet ID and approved mineral catalog/stratum, independent of visit order, label or RNG. First increment may use existing ironOre only, but actual allowed minerals, mining level/tech, accessible/deep stock and capacity must be explicit approved catalog decisions. Existing MaterialId only ironOre/ironBar/scrap; do not claim new minerals exist or introduce recipes here. Existing planet stock/collector upgrade is prototype, not a mandate to keep same deep access rule.

Reserve extractable source quantity by mission/planet/stratum before processing; source available = remaining - outstanding reservation. Upon one completed extraction interval at actual site, atomically consume/reserve-to-cargo transfer of exactly one valid unit (or approved batch). One owner; no extraction if cargo would exceed capacity, power/work incomplete, operator invalid or source depleted. Existing Universe.extracted stays authoritative for historical and new stock depletion, but a future multi-mineral extension needs reviewed compatible mapping. Do not debit on launch/reading target/restore. Track cargo separately from ship inventory and bay buffer. On physical arrival and actual unloading, cargo moves probe -> finite bay buffer (if approved) -> reserved carrier -> storage; optionally direct pickup from docked probe via real route. Only deposit at actual valid endpoint. Storage may be finite pre-coffin; destination reservation and available capacity before pickup. No ore appears from target button, when probe starts return or upon save/load.

For mission initial remaining stock R, extraction committed E, source remaining R-E. E = probe cargo + bay buffer (including outgoing reservations) + carrier cargo + delivered cumulative units. Incoming or destination reservation is capacity only, not an extra unit. Never double count reserved materials as separate physical stock. Compare actual inventory separately because later smelting/spending changes delivered stock. Validate nonnegative safe integers, source/stratum/quantity and unique IDs, cargo+reserved capacity, exactly one custody stage per unit and receipt idempotence. At full cargo stop extraction; continue mission return. Never re-roll planet or duplicate deep stock on revisit or upgrade.

## Save contract

Proposed versioned mission substate in existing session snapshot: nextMissionId; missionId, targetId/stratum, operatorId/compatibility, phase, phaseProgress, requested/remaining/reserved quantity, extraction counter/receipt IDs, probe position/velocity/route nodes and cursor, target approach reference, orbit hold controller state and main-ship lock, return rendezvous state, crew custody/location (interior Journey vs probe exclusive), bay pressure/doors/floor hatch/clamp/lowering position, cargo and transfer reservations, power/return safety state, recall flag, paused previous job reference. All fields must represent actual model state; no wall clock or separate autosave. Serialize canonical stable ordering. Persist Universe time, depletion, target position calculation and main-ship pose consistently, including active dynamic return plan.

Detached restore validates known planet and eligible mineral/source, phase/stage, finite world/relative coordinates, route and cursor, legal hatch/pressure/occupancy, operator absent exactly when physically aboard probe/mission exclusive, no conflicting jobs, safe orbit/hold state, stock ledger/ownership, reservations, cargo and monotonic receipts; reject contradictions atomically. No extraction, teleport, deposit or launch from load. Resume from same stage/pose/progress/custody; next simulation tick advances valid transition. If live geometry/route becomes blocked, hold/replan without deleting cargo. Old same-layout saves without probe state idle; old prototype planet extraction/depletion stays historically consumed. Active prototype miningSeconds is not a physical expedition; follow explicit reviewed migration or keep old edition until safe completion/cancel, never convert partial work to ore. Maintain separate stable/experimental save formats and original source bytes.

## Dependencies, power and review values

- #23 bootstrap must supply first iron without kiste/Airlock cycle; do not require a planetary expedition to unlock first probe. Current room-only chain needs 2 + 3 + 4 = 9 iron bars for Workshop, Research Lab, Probe Bay, beyond first asteroid's 8. Use approved later physical asteroid/other salvage sources, not injected stock. This count excludes Airlock, hardware, research/tech and droid costs. With 1 Airlock bar, minimum observed room chain is 10. These are source arithmetic, not a new economy.
- #24 safety/crew/hull interlocks accepted first. #18 actual geometry/graphics, #8 family/meal and #20/#21 save and queue integration. Future research and mining robot capability require actual approved implementation; if unavailable, gate probe or allow Callum only under approved starting tech. Don't create fake XP, tech or batteries.
- Explicit review choices: probe shape/dimensions/mass and hatch clearances; one probe initially; required mineral and technology levels; storage capacity and extraction work; outbound/return travel rates, energy/reserve and manual/emergency fallback; orbit controller tolerances; droid compatibility, mission priority, upgrade recipes and return policy. No numeric future balance approved. Existing 100 W solar and 60 W smelting are prototype; use actual shared grant allocation for launch/charging, no fabricated supplied watts or battery values. Probe independent power/return model requires approval.

## UI, art, tests

Mining Probe Bay object menu shows actual restoration/commissioning, tech/worker availability, destination/real orbit, hatch/pressure, phase, cargo/capacity and Recall; target panel only offers probe mission when eligible, never direct prototype deposit after replacement. Work PC tracks same order. Cockpit shows orbit lock and return state; no manually forced departure. Both adapters consume same model and actual disabled reasons. Canvas visualizes probe as separate world object via existing transform; orbital camera doesn't drive sim. Show launch/recovery hatch foreground, clamped/separated probe, crew board/exit, physical load; quiet existing sound policy, no vacuum propagation or auto replay. No art approval claimed.

[step43c-probe-cases.json](../../qa/phase4/step43c-probe-cases.json) records proposed phase chain, ledger/relative-orbit reference vectors and acceptance scenarios. Static math/transition checks are not gameplay tests. After gate implement real typed controller, physical mission, actual storage and shared scheduler; test both adapters, all save stages, moving planet/rendezvous, full storage and power/recall. Original .eslintrc.cjs, .prettierrc.cjs, jsRules.md, vueRules.md, sqlRules.md and O365DataObject.md absent; actual repository ESLint, Prettier, TypeScript, package and entry config read. Node 24/full verify, lint, formatter and browser tests not run for this documentation-only task. No runtime, existing assets, approved design or release changed. Issue remains open.
