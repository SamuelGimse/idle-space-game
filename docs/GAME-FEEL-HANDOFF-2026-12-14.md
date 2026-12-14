# Game feedback playtest — handoff

Owner requested implementation of the complete 30-moment audit and a playable publication.
This is an isolated compact-starter test edition, with its own save database, journal and
writer lock under `idle-space-game-feedback-test`. Normal published builds retain their
existing behavior and saves. The original audit is in PR #113; `Arbeidsplan.md` remains the
single planning worklist. The playtest also integrates the upgrade previews and saved advanced-lighting baseline published at `a44812d`.

## What to try

Open `game-feel-playtest.html`. Enable Sound in Settings → Display. The **Effects preview**
tray auditions F01–F30 without granting cargo, XP, technology or upgrades. Every sample is
explicitly marked as a preview. Normal gameplay uses the same presentation system, driven
by committed results rather than the audition data.

Salvage and level-up results stay open until dismissed. Related results share one window.
The result buttons open skills, cargo, equipment or discovery as appropriate. The game
continues behind a window. Automatic opening is deferred during manual flight or active EVA;
a Results button lets the player inspect pending results. Keyboard input stays in the native
modal. Reduced effects and silent playback retain the information.

## Coverage of the audit

| Audit   | Live source and behavior                                                                                                                                                                                                                                                                           |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F01–F02 | Confirmed `MiningCannon` impacts distinguish a hit and the final shatter. Existing impact art is retained, with short synthesized blob cues and a bounded particle overlay.                                                                                                                        |
| F03–F04 | Physical collector receipts, including ambient debris and extra mounts, produce local intake feedback. Actual inventory deposits produce material/quantity readouts; collector buffers are not labelled as stored cargo.                                                                           |
| F05–F06 | Real skill and overall level changes show old/new levels and actual bonus changes. Simultaneous levels share a result window.                                                                                                                                                                      |
| F07–F08 | Completed station, cannon, collector, computer and Industry upgrades show the committed new level. Applicable ten-level equipment evolutions get the larger treatment and actual capacity/material benefits.                                                                                       |
| F09–F10 | Operative rooms and newly online PCs show restored functions, with local celebration and a combined milestone result.                                                                                                                                                                              |
| F11–F12 | First delivered material types and actual precision output are derived from successful inventory deposits. First-material history is optional backward-compatible save metadata.                                                                                                                   |
| F13–F14 | Installed Industry machines and completed construction sections generate installation results. Planned or partially assembled machines do not qualify. Existing assembly/rendering remains in use.                                                                                                 |
| F15–F16 | Newly available technologies show their catalogued unlocks. Skill paths and active specialization tiers expose their actual effects; free branch changes remain small notices.                                                                                                                     |
| F17–F18 | Pip, Humanoid and installed robot readiness generate milestones. Actual automated production delivery gets its first-delivery acknowledgement. Charging and repeated routine hauling remain quiet.                                                                                                 |
| F19–F20 | Primary and fleet drone departures, probe departures, and completed return counters generate launch notices and expedition results. Physical deposits retain their own cargo quantities.                                                                                                           |
| F21–F24 | New archive evidence drives discovery, decoded history and returned biological specimen feedback. Coffin recovery receives its own result. Subsequent salvage uses the registered materials and generated item, not a new loot roll. Svale log entries receive a one-time archive acknowledgement. |
| F25     | Completed specimen analysis and activation use the actual analyzed state, available slots and specimen bonus.                                                                                                                                                                                      |
| F26–F27 | Harvest and refrigerator delivery have separate receipts. Consumed meals and positive Ellie activity changes produce small family notices using existing approved animation.                                                                                                                       |
| F28     | Actual tank-feed consumption and available installed generation mark working connections. A planned pipe alone is not described as flowing.                                                                                                                                                        |
| F29     | Successful autopilot arrival callbacks and actual orbit selection produce navigation acknowledgement. Cancelled routes do not report arrival.                                                                                                                                                      |
| F30     | Validated production and restoration orders get positive queue acknowledgements. Construction retains its existing placement validation and button feedback.                                                                                                                                       |

## Implementation and invariants

`GameFeedback` is a bounded presentation feed. Physics contacts and inventory receipts use
their actual completion callbacks; less frequent milestones use a small read-model sampled
at 5 Hz in the opt-in view. Headless simulation does not compute the presentation read-model.
Restore silently establishes a baseline. Background catch-up discards one-shot presentation
debt while preserving simulation progress. Only first-occurrence history is saved.

`RewardModal` uses a native dialog with an explicit close/Continue action and focus handling.
`FeedbackEffects` paints through the shared Canvas/WebGL `Surface`, with at most 64 additional
confetti particles and a bounded effect lifetime. The pixel art and existing draft/approved
asset distinctions are preserved.

`FeedbackAudio` is authored as deterministic Web Audio synthesis. Its TypeScript is both the
source master and runtime generator. It uses the existing mixer/limiter and shares the two
short-cue voice budget with OGG one-shots. Existing 43 audio assets are unchanged; manifest
and policy describe the opt-in cues, quiet routine notices and no-replay behavior.

## Verification and publication

The source passed `npm run verify`: formatting, lint, strict Vue/TypeScript, 465 tests in
68 files, the Vite build and all thirteen smoke suites. The new tests cover actual salvage
receipts, collision callbacks, physical restoration and level-up, cancellation/load silence,
bounded fragment bursts, result grouping and read-only auditions.

`qa/phase4/browser-game-feedback.py` checks all thirty auditions, modal focus/dismissal,
read-only saves, synthesized audio/mute, mobile/reduced effects, and physical Cargo
restoration crossing a level threshold from an older checkpoint. Exact-artifact results and
the final source/HTML hashes are recorded in `game-feel-playtest-build.json` at publication.

Reproduce with Node 24: `npm ci`, `npm run verify`,
`python qa/phase4/browser-game-feedback.py`, commit the source, then
`node scripts/build-feedback-playtest.mjs`. Verify that exact HTML with
`python qa/phase4/browser-game-feedback.py --artifact docs/game-feel-playtest.html` before
publishing it. The generator does not replace another release entry point.

Planning handoff: record the source and publication SHAs from the PR and artifact metadata.
Owner playtesting is the next acceptance step, including subjective cue tuning and physical
mobile hardware. This handoff is not an additional roadmap or an automatic stable promotion.

## Main publication

Owner explicitly requested merge and publication on main. PR #115 was merged as `b2c551ae3c572e4000a86879becb73eed02b9be6`; its complete CI run 49337481623 passed. The normal compact artifact uses `data-feedback-build="live"` to enable feedback while retaining the existing `idle-space-game` save database, journal and writer lock. The isolated test build keeps its own namespace. Source activation is `0b2c78e2bce9f2addfee75f0cfe34e08627d5ac5`. Final publication SHA is recorded in Git history.

Reproduce the exact starter check with `python qa/phase4/browser-game-feedback.py --url http://localhost:PORT/docs/starter-deck.html --live-saves`. The live artifact is the Vite single-file output with compact layout, live feedback flag, source metadata and the existing automatic renderer bootstrap. No gameplay or balance values change.

Publication checks passed: format, lint, strict typecheck, Vite build and the full exact-artifact feedback browser suite with existing normal saves. All 465 tests in 68 files passed using one worker and a 30-second command-line timeout. Default 5-second runs hit varying simulation timeouts without assertion failures; repository test configuration is unchanged. The complete pre-promotion CI passed with the default configuration.

## Reward icon follow-up — 14 December 2026

The owner requested better icons for level-up, salvage and the other result
windows. Twenty-eight original SVG pixel emblems cover all 27 feedback kinds and
an additional equipment-evolution variant. Each has a distinct silhouette,
metal frame, shaded surfaces and a gold/copper/green/cyan/blue/violet palette.
SVG paths are the editable masters in `src/ui/feedbackIconArt.ts`; no approved
character, material or ship sprite was replaced.

`FeedbackIcon.vue` renders the shared artwork. `RewardModal.vue` uses the event
matching the result title for its larger header emblem, and uses the same artwork
for each result card and non-material row. `FeedbackShowcase.vue` shows all thirty
preview choices with matching icons. Existing material sprites, reward data,
actions, focus handling, save namespaces and audio remain as before. Reduced
effects retains the static emblem. The entry animation is a short scale/fade.

Validation: scoped source formatting/lint, full Vue typecheck, Vite build and all
nine `gameFeedback.test.ts` tests passed. The focused real-browser mode
`python qa/phase4/browser-game-feedback.py --icons-only --output qa-output/reward-icons`
checks all 30 read-only auditions, all modal emblems, distinct evolution artwork,
focus/Escape and 320×568, 390×844, 844×390 and 1440×900 layouts. Its atlas export
contains all 28 designs in `qa-output/reward-icons/icon-sheet.png`. The standard
audio/progression harness remains available without the flag. A matching CI step
runs the focused visual regression. Physical-device results and full source CI
remain separate from these local checks.

Changed sources: the four UI files above, the existing feedback browser harness,
its workflow step and compact documentation. Publication adds the tested compact
HTML, metadata, exact artifact pin and release notes. Source/publication hashes
are recorded in artifact metadata and the final task handoff. The planning owner
records acceptance in the single `Arbeidsplan.md` worklist.

## Compact panels, exploration and radar — 14 December 2026

Source `e4f394baaad2181fd5cfc70d17b766452db253b6`, branch
`codex/compact-radar-modal-ui`, includes current main `c276b06` and the
published moving-magnet fix. The owner's phone screenshot showed a separate
right-hand radar selection, oversized boxed controls and an exploration screen
with too much information open at once.

- `RadarHud.vue`, `DeckView.vue`: place the selected contact directly below the
  map in one compact instrument. Keep full wrapping contact names, previous/next
  and Inspect, followed by a small Deep Space action. Inspection and course
  commands remain separate. Radar still opens only when explicitly requested.
- `DeepSpacePanel.vue`, `GalacticChart.vue`: compact Map/Contacts/Archive tabs,
  header light switch, fixed header with scrollable content, understated map
  controls and a prominent selected sector/course action. Coordinates, legend,
  biome description and full addresses are disclosed on request. Landscape
  places the destination beside the map. A small-screen aspect-ratio overflow
  found by the browser check is fixed by bounding map width.
- `deckView.css`, `RewardModal.vue`: shared opaque dark surfaces, thin borders,
  compact typography, contained equipment/Settings panels and small unboxed
  close icons. Reward headers use the original 28 designs at 48–56 px with one
  action row. Ordinary controls retain 44 px touch areas, including the tablet close button
  found during testing. Approved artwork, simulations and persistence are kept.
- `qa/phase4/browser-compact-panels.py`, the existing Deep Space/reward harnesses,
  `.github/workflows/phase4.yml`: check stacking and all six viewport sizes,
  open Coordinates before entering a course, verify the compact icon size, and
  run the new layout acceptance in CI. Compact documentation and publication
  provenance describe the resulting UI, not a second planning worklist.

Validation passed: full source formatting, zero-warning lint, strict Vue types,
production build and 37 tests in the radar, feedback and integrated physical
mining suites. The final map-tool width adjustment was formatted separately.
The earlier full simulation/smoke results are separate; this source change is UI.

Browser acceptance passed for the integrated build:

- Radar stacking, full contact names, Inspect, Settings, tab navigation,
  coordinate disclosure/input, Contacts/Archive, Escape, touch sizes and no
  horizontal overflow at 320×568, 390×650, 390×844, 844×390, 768×1024 and 1440×900.
- Minimal HUD/menu and target/Settings/manual-flight/save behavior at four sizes.
- Deep Space desktop/touch, plotted courses, archive, orbital approaches,
  ruin/sampling EVA and save migration.
- All 30 read-only reward auditions, all 28 emblems, every reward kind, focus/
  Escape, reduced effects and four modal layouts. The 48 px minimum reflects
  the new compact header; artwork-content assertions remain.

The exact compact HTML passed the six-size panel suite and all thirty reward
previews/modal artwork checks in Canvas mode. These repeated the final map-tool
width adjustment; no browser page errors were reported. Hashes are in build metadata.
Planning owner: record the source/publication SHA and acceptance in the sole
worklist. Next owner acceptance: reload the public game on the actual phone and
check the radar stack, exploration disclosures and compact shared panels.

## Reward payoffs for the robot roster — 14 December 2026

Runtime source `3e31695554b1e10b972836e5e0d983a7e0596ecd` incorporates the
latest starter resource balance and 25% ambient-light default. The owner
requested all seven payoff ideas, then clarified that Pip is one of many robots.

- `gameFeedback.ts`, `HaulReceipt.vue`: aggregate real collector captures before
  feed coalescing; show the material totals and a short count-up after 2.5 quiet
  seconds or a 30-second haul. Preview auditions, hidden time and restored
  sessions cannot accumulate a fake haul. Receipts show at most four material
  rows, never receive pointer input, and yield to menus and panels. Materials
  still require the existing physical unloading step.
- `SalvageFind.vue`, `RewardModal.vue`, `industry.ts`: reveal the already rolled
  recovered find, rarity, recorded quality/traits/history. Revealing and
  dismissing grant nothing and do not reroll. Continue remains immediately
  available; reduced motion uses a static reveal.
- `rewardDetails.ts`, `miningEquipment.ts`, `scene.ts`, `feedbackEffects.ts`:
  persistent cosmetic fittings follow saved machine, cannon, magnet and
  computer levels. Real completions get a three-second startup strip. Existing
  approved art and the shared Canvas/WebGL drawing architecture remain intact.
- `rewardPayoffs.ts`, `RewardJourney.vue`: one next restoration/upgrade goal,
  derived from actual costs and reservations. Inspect opens the existing action
  panel; it never places an order. Keepsakes and first deliveries live inside
  Ship Menu, with no new permanent screen-sized overlay.
- `session.ts`, `industry.ts`: first deliveries use the actual worker ID, robot
  name, position and real delivery callback. Every installed transport-capable
  robot uses the same journey/follow/celebration path. A job assignment is not a
  completed delivery. Durable presentation-only discovery records preserve the
  earned plaque and its robot identity even after that robot is removed. Older
  actual first-delivery records are recognized. Offline/disabled presentation
  does not produce a later first-delivery replay.
- Keepsakes derive from saved returned specimens, EVA-recovered artifacts, rare
  salvage and actual milestones. The recent 48 are listed, with up to six tiny
  physical display pieces above the galley garden fixture. Original records
  remain saved. `ellieRoutine.ts` and `crewDirector.ts` permit a finite, safe
  leisure visit; sleep/family/meal priorities retain control. Idle robot spins
  are scoped to the completing robot. Callum gets a brief admiration gesture
  when free after a real level/restoration completion.
- `feedbackAudio.ts`: haul/delivery closing chords and a short reveal cue use the
  existing bounded, muted-by-default mixer and visibility policy.

Validation: formatting, zero-warning lint, strict Vue types and production build
passed. On runtime `391ffa2`, all **502 tests in 73 files** and all **88 tests in
13 smoke suites** passed, using one Vitest worker and a 30-second timeout on this
shared Windows host. The only subsequent runtime change is the already published
25% lighting default from main; final artifact checks cover that combined build.
Eight new simulation tests cover real totals, hidden/reset behavior, read-only
cost goals, actual delivery versus assignment, multiple named robot identities,
removed-robot keepsake persistence, offline suppression and finite/sleep-safe
Ellie visits. Browser coverage and the exact publication hash are recorded in
`starter-deck-build.json` after completion.

Browser harnesses: `qa/phase4/browser-reward-payoffs.py` exercises the actual Vue
components at 320x568, 390x844, 844x390 and 1440x900, reduced motion and read-only
reveal, then follows a real saved mid-cargo delivery. Use `--artifact
 docs/starter-deck.html` for the normal save namespace and automatic renderer;
its small component fixture uses a Vite server on port 5179. The existing
feedback harness now also clicks the actual salvage reveal and checks that all
30 previews still leave the save unchanged; `--renderer canvas2d` selects its
explicit fallback path.

Acceptance: all seven ideas implemented. Physical phones and long-term balance
remain owner playtest scope. Planning owner: record source/publication commit
and actual checks in the existing worklist. Next: test the published game on the
owner's phone and review the visual strength/pacing of the new payoffs.

Final exact artifact SHA-256:
`ec24459f2de00ae50a18f4c77f0d55ef8d2e5f89ce5723504583b9a039c614d3`.
Its normal-save Canvas feedback suite passed all 30 auditions plus real salvage
reveal, sound/mute/hidden, reduced motion, physical old-save progression, reload
and catch-up. Four-size minimal-flight and six-size compact-panel suites passed.
Automatic WebGL direct-scene rendering/resize, context-loss and unavailable-GPU
fallback passed. The exact automatic-renderer artifact also passed the real
mid-cargo first-delivery follow/completion/keepsake test. No browser page errors
were reported. Publication-head remote CI is separate from these local results.

Final lighting-only integration: main changed its starter default from 25% to
35% while acceptance was running. Source `e45b842dda26fad67c2a06491000752e8a19990a`
preserves that newer setting. Its rebuilt artifact SHA-256 is
`b7adfcebecec8cb40595eae4b93f6efa0a3d1e69f5d1e590cb80dc18918f871b`.
The earlier all-seven-feature acceptance above is retained as provenance, not
claimed to have run on a different file. The final file repeats the complete
Canvas feedback/audio/reduced-motion/old-save/catch-up suite, minimal flight at
four sizes and the automatic GPU/fallback checks. Final strict types and lint of
the changed UI source also pass. The only runtime difference between the fully
accepted payoff artifact and this final one is the inherited ambient constant.

## Readable crew skill trees — 14 December 2026

Source `cce5a4c28053820d04fc4c63c61d7aabf02cc2de`, branch
`codex/readable-skill-trees`, includes published main `4c4036d` (35% ambient light) and its quiet
starter/resource-balance changes. The phone screenshots exposed nested branch
grids inside narrow skill cards: descriptions wrapped nearly one character per
line, and grid row stretching left large blank cards beside them. Earlier panel
checks opened Skills but did not expand and validate every specialization.

- `CrewSkills.vue`: replace the eleven-card grid with a skill selector and one
  connected progression tree. The most advanced skill opens initially. Branch
  previews remain readable before unlock; a distinct choose button applies the
  existing specialization. L3/L8/L15 nodes show actual effects and explicit
  active/available/required states. Engineering retains Build PC gating and
  Queue order. Farming and Alien Research show existing automatic growth/slot
  progression; no new XP costs, perks or save format are invented.
- `DeckView.vue`, `deckView.css`: give Skills a dedicated contained panel and
  scroll area, with a sticky selector and bounded text columns. Ordinary touch
  controls remain at least 44 px. Only the selected tree controls its height;
  another skill can no longer stretch Farming into a blank tall card.
- `session.ts`, `crewProgression.test.ts`: include specialization choices in
  the existing UI revision key. The browser exposed a pre-existing refresh gap:
  a choice could save correctly while its active highlight waited for another
  simulation change. The new regression verifies immediate invalidation,
  idempotent repeated selection and saved choices without spending XP/stock.
- `qa/phase4/browser-skill-trees.py`, `.github/workflows/phase4.yml`: inspect all
  eleven skills at levels 1, 3 and 15 across 320×568, 390×650, 390×844, 844×390,
  768×1024 and 1440×900, plus an L3 Engineering/Build PC locked case. Check real
  text-column widths/heights, one skill at a time, touch targets, branch preview,
  choice/reset, immediate node state, unchanged XP/stock, and persisted choices
  after reload. The isolated UI probe paints before the 33 ms gameplay timer;
  automatic farming work otherwise legitimately adds fractional XP.

Applicable local tests passed: 45 in the progression, industry skills, farming/
piloting, quiet-start, starter-economy and feedback suites, with one worker and a
30-second command-line budget. Repository timeout settings are unchanged. Strict
Vue types and production build passed; the final formatting/lint and exact HTML
checks are recorded in build metadata. Full simulation/smoke results from the
resource release remain separate from this UI follow-up.

The first integrated browser run passed all nineteen level/viewport/gating
scenarios, including all eleven skills and saved branch choices in each. The
final presentation moves training guidance below the path so the first perk is
visible sooner. Complete nineteen-scenario acceptance also passed on the exact
compact artifact at `61e6a0b`. After integrating main's numeric ambient-light
default from 25% to 35%, the final exact artifact repeats all four level/gating
states at the screenshot's 390×650 available viewport. Build metadata records
the final checks.
No physical iPhone result is claimed. Planning owner: record the source and
publication SHA in the sole worklist. Next owner acceptance: reload on the phone
and inspect Piloting and Farming, including both specialization paths.

Last concurrent integration: preserved main's readable skill trees and its
specialization readout cache key. Combined runtime source is `d22a99c6337dc772dba1fe87a1efcc9749c398c5`;
exact artifact SHA-256 is `dccb22624fa83b7c7a4cf090c1a6f1fc4d3fbd3dca9d7fe9b1574a712d483961`. After this merge, 44 focused tests in
four files (reward payoffs, feedback, crew progression and Industry), strict Vue
types and the production build passed. The full 502/88 simulation acceptance
above remains separately identified. The final artifact repeats feedback,
read-only salvage reveal, audio/mobile/save behavior and the skill-tree layout
suite; their actual results are recorded in build metadata. The 35% lighting
default remains included. The new UI work's documentation is retained in this handoff.

Publication lighting follow-up: source `47d423e07142cad2413b3daf439be96cb4775b2a` includes the latest main
lighting constant (55%). This is the sole runtime change after the combined
reward/skill-tree acceptance above. Final artifact SHA-256: `c3f0fedb0e57e6a0e1a447fccd6fbe188da080ce1d9c2afb29353770505c7462`.
The final display smoke and live hash check are separate from the preceding
full-feature browser acceptance. All 19 skill-tree scenarios, all 30 feedback
auditions and the old-save/audio/catch-up suite passed on `d22a99c`.

## Clear research and workshop station actions — 14 December 2026

Owner feedback: the research station and workshop bench were difficult to
understand, and essential actions were hidden. Core benches opened the room
menu, research could open generic crew work, and the catalogue squeezed labels
and controls into narrow independently scrolling columns on phones.

`useDeckView.ts` now opens operational compact Workbench, Fabricator and Research
station fixtures directly on their station console. Locked stations keep the
existing restoration entry. Legacy crafting entry points remain supported.
`DeckView.vue` also exposes three named station actions in the Workshop room
menu. Generic industry settings retain their existing access.

`StationWork.vue` and `stationWork.ts` present the selected task first: output or
unlocks, available/required materials by name, exact shortages/prerequisites,
base time and power, and a named action. The catalogue uses readable rows with
plain-language blockers. Active orders, worker, actual progress and permitted
cancellation are visible at the station. Research completed/queued states stay
visible and disabled. A separate Upgrades & settings view retains all existing
machine controls. The small-screen console has one main scroll area, a fixed
header and 44px actions; station-only sizing leaves unrelated panels intact.

The model reuses actual recipes, reservation-aware stock, research prerequisites,
queue eligibility and the existing order APIs. `session.ts` adds only a read-only
station-filtered production view. No new save fields, research unlock rules,
resource grants, recipes or simulation balance are introduced.

Acceptance: six new tests cover read-only shortage explanations, local queue and
reservation cancellation, real research queuing, completed technologies and a
full queue, plus visible automatic station orders without adding background jobs to the Work PC list. The final 45 tests across station, workshop, Industry, automation and steering suites passed.
Browser acceptance clicks the actual physical Workbench, Fabricator and Research
station at 320x568, 390x844, 844x390 and 1440x900; verifies main actions are in the
viewport, costs/unlocks and actual queued orders; checks a zero-resource old
save's disabled action and exact shortage. The harness runs in the existing Vue
HTTP CI job. Source/artifact provenance and final results are in build metadata.

Planning owner: record the published commit and acceptance in the existing
worklist. Next: owner test the updated station menus on a physical phone.

The latest Available-material automation was integrated before publication. Its
selector is directly in the task view, while shared Workshop upgrades remain
available through the named Upgrades & settings tab. Automatic station jobs use
the same production readout builder as manual jobs; their existing Work PC
filter is preserved. The old crafting campaign now clicks free Workshop floor
when it specifically needs the room menu, since clicking the Fabricator correctly
opens its own console. Existing Build PC workshop-upgrade shortcuts retain their
room destination.

Final runtime source: `c1680b90266156bc0d28825d98fc24da2b63caab`. Selecting a catalogue row brings its
result and action into view and focuses that card; queuing a task brings its
actual order into view. Final artifact SHA-256: `5aadeae5fef7a12aa5c01d9423769accf984d5918d92d1c5edb575acfe5f42c8`.

Final source/artifact acceptance passed: full formatting (including the immutable
artifact pin), zero-warning lint, strict Vue types, production build and 45
focused tests. Exact final HTML passed all twelve station/viewport combinations
plus the shortage/room-shortcut scenario; the browser also checked Workshop
upgrade access and Available automation. The preceding exact artifact passed
four-size minimal Settings/flight/save regression; only station focus/scroll
changed afterward. Default automatic rendering is checked separately on the
published site. No page errors or horizontal overflow were reported.
