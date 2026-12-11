# Phase 4 sound integration — Issue #5

Status: **partial acceptance; ready for Developer/QA review, not a runtime approval.** This is a sound-domain specification and audit, not a second worklist or a gameplay change. Existing [manifest](sound-manifest.json), [runtime policy](sound-runtime-policy.json), [v0.2 audit](sound-AUDIT.md) and [phase specification](PHASE-4.md) remain authoritative. All proposed integrations below require Developer/Planner review.

## 1. Immutable baseline and asset integrity

- Main inspected: `68d35b6a4099b053979e0daebe39252253000849` (42c typed source). Published stable 42d and experimental 42e are distinct from that source.
- Runtime references: [immutable recovery snapshot](https://github.com/SamuelGimse/idle-space-game/tree/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery), `b4b6d39b8fcf6405b69130b47c94646b3599dcac`.
- Both recovered builds have the same `platform/shipAudio.mjs` blob `3558621c57b677f423ecc75827fefc3e05abaabb`, scene blob `888f4d1acd2b10d4249d75091d82ece1678dce72` and camera blob `b79ab690b1fbd41938e37f28d8e4f303802e2fb9`. Thus one manager-level probe covers the identical audio module in both builds, not the full game flows.
- Fresh Git tree/manifest check: 43 unique asset IDs and 43 unique OGG paths; 43 non-empty runtime OGG blobs under `src/assets/audio/`; zero missing, extra, or changed OGG blob SHAs relative to recovery. Manifest paths have an `ogg/` prefix from the original sound package; map them to the basename under the runtime directory. All top-level policy keys/values are identical in both JSON files. Eight assets are loops, nine are default-muted, including both music tracks.
- Original archive comparison is historical evidence from [RECOVERY-STATUS.md](RECOVERY-STATUS.md), not a new archive comparison. No WAV files exist in the inspected main tree; original WAV masters were unavailable. Preserve and import them separately if recovered; never regenerate lossy OGG into a supposed original WAV master.
- New embedded-asset check: each of the 13 data URLs in the recovered audio module was compared to the corresponding main file's fetched base64 bytes. All 13 match exactly. A binary Ogg page walk found complete page boundaries, Vorbis identification headers, 2 channels, 32,000 Hz and final granule durations matching the manifest for all 13. This is a container/header check, not PCM decode, loop-seam listening or an audible browser test.
- No asset gain was modified. Baked gain is already applied; do not reapply old suggested gain, normalize, amplify or substitute OGGs. No new binary assets are justified before listening and event review.

## 2. Current runtime coverage (static wiring + isolated manager probe)

Sources: `src/platform/shipAudio.ts`, `src/render/scene.ts`, `src/render/camera.ts`, `src/ui/useDeckView.ts`, `src/ui/DeckView.vue`, `src/preview/main.ts`; corresponding recovered `platform/shipAudio.mjs`, `render/scene.mjs`, `render/camera.mjs` and `preview/main.mjs`. The source manager imports 13 OGGs and the recovered manager embeds the same 13. The adapter calls update with camera world center, interior/exterior, Callum feet, optional Pip feet, moving flag, furnace power/working flag and arrived coffee activity. No Ellie or meal/restoration event is passed. Recovered preview only supplies Pip feet when `session.botAvailable` is true.

| Existing asset(s) | Trigger implemented in manager | Current scope / discrepancy |
| --- | --- | --- |
| amb_cabin_24s, amb_cockpit_24s, amb_engine_room_24s | Camera center in cabin/kitchen, cockpit or engine | One room slot. Other rooms/corridors silent; engine room tone is not an engine-running loop. |
| furnace_work_loop_8s | Powered and working furnace | One machinery slot; radius 144 px = 9 tiles instead of 5. |
| furnace_ignite | Furnace false → true | Uses same 9-tile distance; no 15 s cooldown. |
| robot_roll_loop_4s | Pip moving | One robot slot; radius 112 px = 7 tiles instead of 3. |
| door_slide_open, door_slide_close | Difference in indexed door open flags | Radius 128 px = 8 tiles instead of 4; no 4 s cooldown; first door tile is source. Indexed identity is fragile under layout mutation; use stable IDs on integration. |
| coffee_brew | Callum arrived at coffee activity, rising edge | Actor position instead of coffee fixture; radius 112 px = 7 tiles instead of 3; no 20 s cooldown. No guarantee activity arrival is actual brewing. |
| step_metal_a/b/c/d | Callum accumulates at least 0.75 tiles of movement (single-frame jump ≥1 tile resets distance) | Round robin; radius 112 px = 7 tiles instead of 2; no shared 0.35 s interval; not animation contact events. |

All 13 are statically reachable under the conditions above. Probe exercised room, furnace, robot, door, coffee and step paths using synthetic state. This does not prove a player can reach all those paths in a running build. No other manifest asset is currently loaded by this manager. The 30 remaining assets are not missing:

- Ambient/EVA: `amb_eva_inside_suit_24s`.
- UI: `ui_confirm`, `ui_cancel` (default off).
- Machinery: `furnace_batch_complete` (off), `pc_boot`.
- Navigation: `radar_ping`, `radar_interesting_signal`, `engine_start`, `engine_idle_loop_8s`, `engine_accelerate`.
- Solar: `solar_panel_deploy`, `solar_panel_service`.
- Robot: `robot_task_done`, `robot_battery_empty`, `robot_dock`, `robot_charge_loop_8s`, `robot_full_charge`, `robot_sleep` (only dock/charge default audible).
- Airlock/suit: `airlock_inner_seal`, `airlock_depressurize`, `airlock_outer_open`, `eva_helmet_radio`, `eva_tether_reel`, `eva_weld_contact`, `airlock_repressurize`.
- Other: `soft_system_warning`, `garden_water`, `cup_set_down`, `music_home_in_the_dark_60s`, `music_unidentified_signal_32s` (music default off).

Settings presently expose a Sound On/Off toggle; `active` starts false and consent is explicit. There is no master/bus volume slider or persisted sound level in the reviewed audio adapter. The separate light ambience slider is not sound volume. Local attenuation is quadratic in world-pixel distance, with a one-shot cutoff below gain 0.025 and loop cutoff at 0.001. The camera is exterior below Fit; at Fit and closer it can select an interior tone by camera center. Room changes fade out before starting the new loop (1.5 s per full-scale leg, delta clamped to 0.25 s); this is not a simultaneous 3 s crossfade. Hidden, exterior, toggle and explicit reset stop current voices and clear baseline; scene disposal removes the visibility listener. Load/import/new expedition invoke resetAudio in the reviewed adapters. Engine, EVA, radar, charging and music cannot play through the current manager. Never describe the existing asset library as fully integrated.

## 3. Executed verification — separate evidence levels

**Mock manager results:** 19 checks executed against the actual recovered 42d JavaScript text, fetched from the immutable commit; the 42e blob is identical. Evaluated the original manager body and embedded URL table in a JavaScript isolate, removing only the module import/export wrapper and injecting the documented 16 px geometry function, a synthetic ship, FakeAudio and a FakeDocument visibility event listener. FakeAudio records play/pause, volume, loop and ended events; it does not decode or play sound. Baseline fixture: cabin (0,0,4,4), cockpit (4,0,4,4), engine (8,0,4,4), furnace at (2,2), door and Callum/Pip at (1,1); pixel origin (88,48), listener (112,72). Advance time in 0.25 s updates unless noted; simulate ended between rapid one-shots. Fresh manager and fixture for each check. Distance tests use fixture center (128,88) or Pip center (112,72).

| Check | Expected | Observed | Status |
| --- | --- | --- | --- |
| Before consent, active signals supplied | No audio objects | 0 | PASS (mock) |
| Start all 3 loop sources; 20 unchanged updates | 1 each, no duplicate creation | 3 distinct loops | PASS (mock) |
| Toggle off, update, toggle on | All paused; no prior one-shots; 3 ongoing loops return | 0 active while muted, 0 old cues, 3 loops | PASS (mock) |
| Coffee event, hide, change coffee twice, show | 0 while hidden; no missed one-shot replay | 0 active, 0 new cues, 1 room loop on show | PASS (mock) |
| Coffee then exterior then return | 0 exterior, no replay | 0 active exterior, 0 new cues, 1 room loop | PASS (mock) |
| reset then changed door/coffee/furnace/position | First update is baseline only | 0 one-shots | PASS (mock) |
| Dispose with active loop and voice | 0 playing, listener removed, disabled | 0, 0, false | PASS (mock) |
| Door + furnace + coffee start together | ≤2 short voices | 2 | PASS (mock) |
| Door + furnace transition then 50 unchanged updates | Only initial 2 cues | 2 | PASS (mock) |
| Door open, close, open in <1 s | 1 open within 4 s | 2 opens | FAIL |
| Furnace on/off/on in <1 s | 1 ignition within 15 s | 2 ignitions | FAIL |
| Coffee on/off/on in <1 s | 1 brew within 20 s | 2 brews | FAIL |
| Furnace listener at (176,88), 48 px / 3 tiles from source | Positive, attenuated gain | 0.4444 | PASS (mock; curve, not policy radius) |
| Furnace listener at (224,88), 96 px / 6 tiles | No loop beyond 5 tiles | 1 loop | FAIL |
| Pip listener at (176,72), 64 px / 4 tiles | No loop beyond 3 tiles | 1 loop | FAIL |
| Cabin → cockpit, settle over 4 s | At most 1 loop; cockpit replaces cabin | Max 1; cockpit | PASS (mock) |
| Stop furnace/Pip and settle over 2 s | No active machine/robot loops | 0 | PASS (mock) |
| 2,400 idle updates, 10 simulated min | No music or discrete events | 0 one-shots | PASS (mock) |
| Two 0.8-tile steps, 0.1 s apart, end voice between | 1 step in shared 0.35 s interval | 2 steps | FAIL |

Totals: **13 PASS, 6 FAIL**; no failures were patched in the baseline. Additional static discrepancies (not counted as executed failures): no user volume control, door/coffee/step radii exceed policy, no generic event/asset-policy routing, sequential rather than overlapping room transition, no rare story integration. A single global short-voice cap alone is not event deduplication. In particular, new short sounds may be dropped when all voices are busy, irrespective of priority. One-shot tails are not stopped on ordinary activity flag loss; distinguish a completed physical contact from cancelled ongoing work in the eventual adapter.

**Not executed:** real browser playback/decoding of 42d, 42e, Vue, audible listening, real zoom/drag interactions, physical routes, save/load, autoplay rejection and browser visibility throttling, mixer volume controls, loop seams, clipping, headphone/speaker comparison, busy fleet acceptance. The existing `tests/browser-audio.py` targets historical step 23c HTML, not the current builds; do not count historical results as a fresh current pass. Local environment has Node 22 rather than required Node 24 and GitHub network clone was unavailable; connector reads and mock evaluation worked. Full Node 24 `npm ci`, lint, typecheck, build and `npm run verify` were not run. The actual ESLint/Prettier/TS/EditorConfig/package configs were read; .eslintrc.cjs, .prettierrc.cjs, jsRules.md, vueRules.md, sqlRules.md and O365DataObject.md are absent in the inspected tree. Documentation-only delivery: no production or test code changed and no lint-compliance claim.

## 4. Proposed event mapping for 42d restoration / 42e family

The event names below are **proposed presentation vocabulary**, not existing event APIs, approved assets, new simulation systems or new work orders. Emit from a committed model/animation transition only; UI selection, route request, queue insertion, per-frame progress, save restore and rejected orders are not sound events. Existing runtime IDs are case-sensitive.

| Proposed event / owner | Existing asset, or silence | Binding rule and locality |
| --- | --- | --- |
| restoration.materialsCollected — RoomRestoration.advance, physical withdrawal | Silence | No order/reservation beep; only actual contact foley if later approved. |
| restoration.workStarted / workContact — restore:<room>:work with positive work progress and physical tool contact | Silence initially; audition solar_panel_service or eva_weld_contact for specific indoor tool/weld contact only | Both existing files carry EVA semantics; reuse indoors requires review. Do not trigger merely on arrival or progress tick. No repair loop. |
| restoration.completed — actual unlock / Pip commissioning | Silence | No success chime, no ignition merely because unlocked. Apply visual light/function transition; no repeat on save/load. |
| cargo.scrapRecovered — successful one-time cargo action | Silence | No reward jingle; optional single metal handling sound only after asset approval. |
| machine.firstPower — actual Construction PC off → powered after Workshop unlock | pc_boot | Only if a real off→on state exists, radius 3 tiles, ≥30 s. Not PC menu open. |
| furnace.processingStarted / processingActive | furnace_ignite / furnace_work_loop_8s | Actual powered smelting after restoration; radius 5, ignition ≥15 s; no loop in locked/off/blocked room. |
| furnace.batchFinished | furnace_batch_complete (muted) | Visible inventory update, no routine cue. |
| pip.commissioned / moving | Commission silent; robot_roll_loop_4s on movement | No start beep; only nearest actually moving commissioned Pip within 3 tiles; no sound before commissioning. |
| food.tomatoHarvested — DomesticFood.harvest, accepted carry | Silence | Harvest is not watering; no success chime. |
| food.fridgeDelivered — DomesticFood.deliver, successful physical stock increment | Silence | Optional short soft fridge/handling contact asset later; no repeat when delivery is blocked or stock changes through load. |
| food.cultivatorActive / portionReady | Silence | No furnace substitute, no constant hum, no per-portion beep; use status/progress display. |
| family.gardenWaterContact — actual water animation/contact | garden_water | Radius 3, ≥12 s; Ellie tending-plants goal alone is not watering. Wait for real contact marker. |
| family.coffeeStarted — real brew start | coffee_brew | Source coffee fixture, radius 3, ≥20 s. No sound merely opening menu. |
| family.cupPlaced — cup touches surface | cup_set_down | Radius 3, ≥3 s; avoid repeated same contact during idle animation. |
| meal.portionsCollected — DomesticMeals.collect | Silence | After real stock decrement and reserved plates; no sound on offer/begin. |
| meal.served — both required diners physically seated / serving contact | Silence; cup_set_down audition only if matching prop actually touches table | Existing cup is not automatically a plate. No looping cutlery. Radius 3/≥3 s if approved contact. |
| meal.eatingStarted / completed — advance only after required arrivals; commit consumption/bonuses | Silence | No consumption sound required; never trigger on reservation, partial progress, cancel/return or bonus restore. One subtle contact only after approved animation/asset. |
| meal.cancelled / released / resumed | Silence | Return held portions via existing model; stop any hypothetical ongoing action loop; never replay past one-shots. |
| family.sleep, reading, drawing, sitting, playing, TV, gaming, wash, looking out window | Silence by default | No TV/music bed, dialogue or new effects required. Consider isolated prop contacts later; no automatic voice or music. |
| family.uniqueAuthoredStoryBeat | music_home_in_the_dark_60s (default off) | Planner-approved story cue only, opt-in and shared ≥1,800 s music cooldown. No trigger from recurring meal, garden or sleep. |

Recovered sources used for mapping: `content/restorationCatalog.mjs`, `sim/roomRestoration.mjs` (collect, work and unlock; includes storage/smelter/collection/makerLab/airlock/robotBay/greenhouse/researchLab/probeBay and separate Pip commissioning), `sim/domesticFood.mjs` (physical delivery to foodFridge, cultivator tick), `sim/domesticMeals.mjs` (42e offer/begin/collect/advance/cancel/release, consumption counters and bonuses), `sim/ellieRoutine.mjs`. No audio dependency inside these simulation systems.

## 5. Proposed later EVA, robot, exploration and probe coverage

Do not implement before the active plan permits. Existing policy and 43 assets are sufficient for initial design review.

| System / event | Existing asset and rule | Gap / proposed decision |
| --- | --- | --- |
| Manual scan / unique meaningful contact | radar_ping ≥60 s only on explicit successful manual scan; radar_interesting_signal ≥60 s and unique discovery ID | No auto-sweep sound. Rare story track music_unidentified_signal_32s only opt-in authored beat, shared ≥1,800 s; no automatic replay on revisit/load. |
| Engine state / significant thrust | engine_start ≥20 s and engine_accelerate ≥10 s, radius 7; engine_idle_loop_8s only running in engine room, radius 5 | Engine loop competes for single machine slot. No exterior engine bed or whoosh. Significant thrust edge threshold needs Developer approval. |
| Solar deploy/service | solar_panel_deploy ≥10 s radius 5; solar_panel_service ≥2 s radius 3 | Inside/contact perspective only. No generic exterior sound. |
| Real EVA airlock sealing, depressurization, opening, repressurization | airlock_inner_seal, airlock_depressurize, airlock_outer_open, airlock_repressurize, each radius 5 and ≥5 s | Only real dedicated airlock, never the six expansion hatches. Exterior sound permitted only as transmitted suit contact. No simulated pressure events just to play audio. |
| EVA suit perspective | amb_eva_inside_suit_24s; eva_helmet_radio ≥60 s; eva_tether_reel ≥3 s and eva_weld_contact ≥3 s on direct contact | Distinguish remote exterior camera and suit POV. No propagation through vacuum. No additional suit bed needed before listening. |
| Robots | robot_roll_loop_4s radius 3, robot_dock ≥12 s radius 3, robot_charge_loop_8s radius 3, one bay-level loop | Moving/charging share one global robot slot. Task done/battery empty/full charge/sleep all remain muted. No audio dependency on charging logic or robot return. |
| Asteroid cannon / magnetic collection / salvage | Silence outside; potential existing contact foley inside after audition | Dedicated interior impact/collector contact sounds are optional gaps; no exterior explosions, no repeated projectile cues. |
| Probe floor hatch, clamp, seal, release and return | Actual seal may reuse airlock_inner_seal if pressure semantics match; door_slide_open/close only if matching physical movement | Specific quiet docking clamp or interior floor-latch contact may need a new asset; no external propulsion noise. Loading/unloading and routine resource transfers silent. No new probe gameplay. |
| Critical fault | soft_system_warning, ≥60 s only a new unresolved critical fault | Key by distinct fault occurrence; no periodic reminders or warning on loaded fault. Fully readable visually when muted. |

Optional new source assets after actual listening/animation review, in order: one restrained interior hand-tool/metal repair contact, one short fridge or plate handling contact, one quiet probe docking/latch contact (later phase). These are proposals, not required deliverables now. Keep masters and runtime exports if created; measure and audition against the existing near-silence peaks/RMS before adding manifest entries. No destructive replacement or music bed.

## 6. Developer integration contract — proposals requiring review

1. **Ownership and ordering:** #1 ports 42d first; #8 ports 42e afterward. Sound owner supplies mapping, asset IDs and acceptance tests; Developer owns typed adapter/scene integration. No modifications to shared scene, gameplay, saves, worklist, manifest or published HTML in this branch. Coordinate one follow-up integration with Developer after baseline port; QA #2 runs actual browser gates. Do not merge without Planner review.
2. **Presentation-only API:** keep ShipAudio and scene ownership; extend through bounded typed event records and current loop candidates. Do not add a gameplay subsystem for audio. On each frame reconcile actual loop state, never enqueue an event solely on a tick. Stable entity IDs, session generation and event occurrence identities (for example actor, action instance, animation contact index) prevent replay/duplicate render dispatch. Cooldown uses real monotonic presentation time, not accelerated game time. Shared step cooldown across variants, shared music cooldown across tracks. Apply manifest per-asset intervals; UI off and routine notifications remain muted. Explicit authored story playback is separate opt-in. Stable ordering for ties, no simulation RNG consumption.
3. **Distance:** convert radius tiles to world pixels using sourceTileSize=16; source = actual fixture/contact center, listener = camera world center (or suit POV for EVA). Preserve quadratic falloff as proposed, 0 at radius. No camera zoom gain multiplier or arbitrary 7–9 tile radii. Local one-shot below threshold can be dropped, never queued for later. Recalculate loop gain as camera moves. Keep unrelated locked/dark rooms silent; no sounds from unavailable fixtures. Exterior gate is hard silence except policy-approved UI/story or genuine suit perspective.
4. **Mixer:** use one master gain [0,1], mute hard stops/pauses immediately, optional separate ambience/machinery/UI/music/voice controls per existing policy. No gain above baked asset level. Suggested defaults 1 (unity), initially consent-gated and no audio creation before explicit user gesture. Whether to persist volume/mute in user settings needs approval; never persist playing voices. Keep gameplay and UI fully usable when muted or device playback rejected. User volume changes should affect already playing voices immediately. Verify no stale play promise can revive a paused/disposed element.
5. **Loops and voices:** at most one room, one machinery, one robot, two short voices and one explicitly allowed rare music track. Select nearest eligible audible candidate, with stable ties; proposed shared robot rule chooses moving vs charging by nearest valid source, one charge loop per bay; machine and engine share one slot. Stop on disable, power loss, cancellation, out-of-range, lock, hidden, exterior or dispose; ordinary completed contact one-shot can decay naturally, but no ongoing work sound on cancel. For room changes propose serial fade (1.5 s out + 1.5 s in, hard one-room cap); existing policy says 3 s crossfade, so confirm whether to accept serial fade or a narrowly bounded transition exception. No overlapping permanent tones. Real device volume must never clip; mix against measured levels in the existing audit.
6. **Interruption / persistence:** clear loops and voices on mute, hidden, exterior, import, load, new session, or scene disposal. On return rebuild current eligible loops from a fresh baseline only. Suppress all events inferred from restored snapshots, hidden frames or first sample; drop rather than replay late events. Keep current event identity/cooldown history within a live session across toggling/visibility/zoom so no rapid toggle bypass; establish fresh baseline after load and use model discovery uniqueness for story. No audio promises block game state. No audio data in gameplay saves or changes to deterministic simulation.

## 7. QA acceptance still open — real browser and listening

Run current stable HTML and 42e experimental HTML independently with isolated saves, then the Developer's typed Vue candidate on Node 24. Use native Audio instrumentation (wrap constructor and track actual element events/volume/paused/currentTime/readyState and errors, do not stub play for this gate). For old vs candidate builds, label expected baseline failures rather than changing acceptance to pass. Use consent click, fresh local save namespace, browser pages and actual playable OGGs. Do not promote releases from this audit.

| Gate | Evidence required |
| --- | --- |
| Consent, master mute/volume | No playback before gesture; native readyState ≥2, currentTime advances after consent; sound off stops immediately; 100%/50%/0% volume scales existing voices without reapplying baked gain. Current slider absent; candidate requirement. |
| Spatial attenuation and camera | At source/half radius/radius/beyond: compare expected quadratic gain, bounded world-pixel source; actual pan and zoom Fit → below Fit (including 3.1% Fit) silence, back to interior loops only. |
| Hidden tab and interruption | Switch real tabs; check document.hidden, no advancing active sources, return resumes only ongoing eligible loops. Interrupt restoration, furnace, coffee, meal and robot; no repeated or stale action cues. Test rapid hide/show and autoplay rejection. |
| Duplicate suppression | Rapid open/close, furnace start-stop, coffee cancel/restart, shared four-variant step cadence; unchanged render and save/load do not emit. Verify interval table and stable identity, UI redraw and model rehydrate independent. |
| Concurrency/fades | Cabin→cockpit→engine; test actual gain over transition and one room cap. Busy machinery and multiple robots when feature exists; assert shared slots, no duplicate charging. Verify stop after source off/unlocked or out-of-range and no retained listener on disposal. |
| Quiet identity | 10 minutes real idle at ordinary zoom, zero music/discrete cues; exterior silence; no regular notification chorus. Check headphone/speaker/laptop, seam/clicks, clipping and subjective levels against sound-AUDIT. |
| Family/restoration | Real 42d route/restore, 42e harvest/physical delivery, both diners seated and meal committed, cancellation/return and resumed orders; assert only approved contact cues, no audio from queues/stock increment/load, no impact on save or simulation. |
| Later systems | Once implemented, isolated EVA suit vs remote camera, robot dock/charge, manual radar vs auto and unique discoveries, probe floor hatch/return. Not a phase 4 blocking feature implementation. |

Execution commands when checkout/dependencies are available: `node --version` (24.x), `npm ci`, `npm run verify`, adapted current-build browser audio test and candidate QA smoke tests. Review existing browser-audio.py for instrumentation approach, not proof. Log build SHA, browser version, real playback timeline, assertions and listening setup. Retest all six mock failures against the actual integration; don't close #5 until required playback checks have evidence and Developer/Planner accept mappings. New audio assets optional only if identified and approved.

## 8. Handoff

Developer: review proposed mapping/contract with #1 and #8; confirm cooldown clock, room transition convention, user-volume UI and any indoor tool/plate reuse. No source integration is included to avoid parallel conflicts. QA: repeat the 19 manager checks in an actual reproducible candidate harness plus the above browser/listening gates; current mock observations are baseline evidence only. Planner: retain #5 open until these gates and review are complete. This branch changes only this document; stable and experimental releases, audio assets, gameplay and plan remain unchanged.
