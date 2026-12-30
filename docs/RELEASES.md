# Published builds

## Flight V2 · Survival factions and mobile rendering — 30 December 2026

[Play Survival](flight-v2-survival.html#survival) · [Play Friendly](flight-v2-survival.html#friendly)

Choose Orra, Kaar or Vael before launch. Each run keeps its faction through boss waves.
Survival now supports duplicate weapons, paired attack bots and illustrated items.
Switching views releases retired renderers, and mobile devices use a smaller rendering budget.
The two modes retain their separate saves.

Built with `npm run build:v2` from `07895c1117496e0bee9c2d45aa49a40a3f4dfd8e`.
The older V2, Starter Deck and stable 42d files are unchanged.

## Flight V2 · Survival and Friendly — 17 December 2026

[Play Survival](flight-v2-survival.html#survival) · [Play Friendly](flight-v2-survival.html#friendly) · [Guide](design/FLIGHT-V2.md)

Survival adds waves of creatures, automatic mining, ship upgrades and 76 collectible items.
Friendly keeps the open-ended factory and station building. The modes save separately in
the current browser. On the same site, Friendly continues the existing V2 save.

Survival has three weapon slots including the starter cannon. Buy weapons under Build → Combat and compare current and upgraded stats directly on the ship.

The standalone HTML was built using `npm run build:v2`. The previous
V2 release remains available below.

## Flight V2 · 3D and pixel graphics — 17 December 2026

[Play V2](flight-v2.html) · [Flight guide](design/FLIGHT-V2.md)

V2 has its own save and a separate entry point. Use the 3D / PIXEL button or G
to change graphics in flight, including the open deck and crew portraits.
V opens the deck. The original compact starter and stable releases keep their URLs.

Build with `npm ci` and `npm run build:v2`. The standalone file is
`dist/v2/v2.html`. The published copy is pinned by Git blob in `scripts/format.mjs`.

## Asteroid ore follows health loss — 16 December 2026

Asteroids release whole ore units as their health drops, then release the remainder
when destroyed. Ore emerges outside the impacted surface and still passes through
the magnet, collector and physical unloading. Early deliveries, beams, repeated hits,
other miners and save/load share the same finite stock without replaying drops.
Older damaged saves retain their state and release the accrued share on the next hit.

Merged source `4c618a91fd18c16ba10bd2218660b74220889acd`. Owner approved publication of PR #130.
Full verify passed with 561 tests and 88 smoke checks; the
[handoff](ASTEROID-HEALTH-DROPS-HANDOFF-2026-12-15.md) and
[metadata](starter-deck-build.json) record exact-artifact and live validation.

## Strategic gameplay flow - 15 December 2026

Crafting previews the required solid-material chain and queues it after approval.
Station upgrades are directly visible, work rows show assigned workers and progress,
research explains benefits, and automatic production can maintain a saved stock target.
Callum and universal robots can prefer a work category; cannon installation supports
valid free hull sides with independent firing cooldowns. Existing saves are retained.

Source: `adb7d9c3f513378b83fea9d2bd5cfbc8fb7c0eb5`. Full verify passed before publication; visual playtesting
is pending. See [build metadata](starter-deck-build.json) for exact provenance.

## Instant upgrades and direct research — 15 December 2026

Compact upgrades apply as soon as they are bought, after checking their materials
and unlock requirements. The bottom row is Radar / Upgrades / Research / Skills /
Menu. Upgrades gathers equipment, machines, Pip's tools and restored finds.

Workshop restoration no longer grants Workshop Methods automatically. New Frame
and Circuit unlocks require completed research, including in Auto mode. Existing
saves retain recorded knowledge and paid work. This release also retains the
680-pixel starter magnet and all-eleven-skills overview.

Merged source `0376d23129752c42a5eba7d65cb9095b8ec73631` is pinned by the
[build metadata](starter-deck-build.json). The [handoff](INSTANT-UPGRADES-HANDOFF-2026-12-15.md)
records owner acceptance, exact-artifact checks and remaining physical-device QA.

## Starter magnet and Callum skill overview — 15 December 2026

The level-one magnet reaches 680 source pixels from the ship center, covering
the starter bow cannon firing envelope and asteroid fragment spawn. Callum’s
skills open with all eleven skill cards and their live XP; select a card to
view its existing skill tree. Progression and saves remain compatible.

The [build metadata](starter-deck-build.json) records the merged source,
exact published artifact, full verify and relevant Chromium checks.

## Classic manual flight restored — 15 December 2026

WASD and the touch arrows move the ship up, left, down and right on the screen
again. Q/E and the curved touch arrows immediately turn the ship by 90° once
per press. Releasing thrust coasts; Space and the centre touch button brake.
The current 12 m/s starter speed and all other current game features remain.

Saves played with gradual steering keep their position, fractional heading,
velocity, inventory and paid work. Loading releases the retired angular input.
[Rollback handoff](CLASSIC-FLIGHT-HANDOFF-2026-12-15.md) records the source,
publication and actual validation.

## Compact starter: understandable research and crafting — 14 December 2026

Workbench, Fabricator and Research station now open their actual tasks directly.
The selected action, output/unlocks, named material costs, exact blockers and real
order progress are visible. Phone layouts use readable rows and one main scroll
area. Workshop also has direct links to all three stations. Existing upgrades,
settings, saves and production/research rules remain supported.

## Continuous manual ship steering — 14 December 2026

Manual flight now turns the bow gradually while thrust bends the course through
existing momentum. W/S apply forward/reverse thrust; hold A/D or Q/E to steer;
Space brakes. Touch controls support steering and thrust together. Cargo mass
slows turning. Earlier quarter-turn saves remain compatible with fractional
headings and saved turn commands.

Source `1a4a6d7869a2b0eb531cb2740a2dc982bc913797` combines steering with current
main, retaining the roof, reward payoffs, readable skill trees and 55% default
ambient light. All 516 tests and 88 standard smoke checks passed. Exact-release
mobile/desktop steering, roof, GPU and fallback checks passed. [Build metadata](starter-deck-build.json)
pins the published bytes; the [steering handoff](SHIP-STEERING-HANDOFF-2026-12-14.md)
records source, checks and owner playtest scope.

## Compact starter: ship roof and automatic cutaway — 14 December 2026

The compact ship has a metal-panel roof with service hatches, engine grilles and
a curved panoramic cockpit canopy. **Menu → Roof** remembers whether the player
wants it visible when zoomed out. Fit and closer zoom always reveal the interior;
zooming back out restores that choice. The roof follows the physical hull and
constructed rooms, and covered interior fixtures cannot be clicked through it.

Owner authorized publication with “Push” after the roof preview. Existing compact
saves, rewards, skill trees, 55% ambient lighting and the automatic graphics
backend remain included. [Roof design and acceptance](ship-design/SHIP-ROOF.md)
and [exact build metadata](starter-deck-build.json) record source and checks.

## Compact starter: lasting reward payoffs — 14 December 2026

The normal compact game adds real haul summaries, salvage find reveals,
persistent cosmetic machine upgrades, one next-reward goal, first-delivery
journeys for every robot, a saved keepsake display/gallery and brief safe
character reactions. Presentation never grants duplicate rewards. The latest
resource balance, 55% starter lighting, mobile controls and moving magnet are
included. Sound and reduced-motion preferences remain supported.

Source and exact build provenance are in `starter-deck-build.json`; implementation,
checks and planning handoff are in `GAME-FEEL-HANDOFF-2026-12-14.md`.

| Build                  | Entry point                                      | Status                                                                                                                                                 |
| ---------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Game feedback playtest | [Play test](game-feel-playtest.html)             | Reward windows, all 30 auditions and separate test saves                                                                                               |
| Compact starter v5     | [Play Deep Space Exploration](starter-deck.html) | Reward dialogs, all 30 game feedback moments, upgrade previews, saved advanced lighting and Industry/Deep Space; existing compact v4/v5 saves retained |
| Compact starter v3     | [Open compact v3 saves](starter-deck-v3.html)    | Earlier ship layout with its original saves                                                                                                            |
| 42d                    | [Play](index.html)                               | Existing stable offline HTML, unchanged                                                                                                                |
| 42d legacy             | [Play legacy](legacy.html)                       | Archived legacy layout                                                                                                                                 |
| 42e meals              | [Play experiment](42e-meals.html)                | Experimental offline HTML; browser acceptance pending                                                                                                  |
| Phase 4 Vue candidate  | [Play test build](candidate.html)                | Node 24 build and browser persistence smoke passed; separate saves, not stable                                                                         |

42e applies the existing meal patch to the actual 42d HTML rather than the older 42c TypeScript source. The patch introduces physical portion collection, scheduled meals, food reservation and return, and temporary food bonuses as documented in [the experiment](../experiments/42e-meals/README.md). The experimental IndexedDB database, local storage journal and writer lock have separate names. Export a stable save before testing. Do not import an experimental save back into the stable build.

## Starter resources and comet mining — 14 December 2026

Workshop and Pip now use the five scrap recovered from Cargo. Furnace lining
and Greenhouse repairs use silicates, and Workshop can recover plates and
mechanical parts from scrap. The first corridor and hull room need four iron
bars on the tested fresh route, down from nine. Existing repair orders keep
their original materials and progress.

Fresh compact expeditions place rich asteroids beyond the starting neighbourhood,
with substantially more health. Cannons mine comets into eight water-ice
fragments and an optional frozen seed, collected through the normal magnet and
worker unloading flow. Existing fixed deposit positions and old comet contents
are retained when saves resume.

Source `f037b1cc00680749d3036323434110555680372b` includes the latest compact
panels, moving magnet and quiet-start/work-queue prerequisite. Normal compact
saves and the 12 m/s starting drive remain in use. [Build metadata](starter-deck-build.json)
pins the exact bytes and checks; the [resource handoff](../qa/phase4/RESOURCE-BALANCE-2026-12-14.md)
records changed files and acceptance.

## Readable crew skill trees — 14 December 2026

Crew skills now shows one selected skill with connected perk nodes, full-width
descriptions and separate specialization preview/choose actions. Existing level
3/8/15 perks and saved choices remain; Farming and Alien Research show their
actual automatic progression. Choosing a specialization updates its active
state immediately.

Source `cce5a4c28053820d04fc4c63c61d7aabf02cc2de` includes the latest quiet
starter/resource-balance release. The [UI handoff](GAME-FEEL-HANDOFF-2026-12-14.md)
records the changed files, regression coverage and next owner acceptance.
[Build metadata](starter-deck-build.json) pins the tested publication.

## Manual-flight magnetic collection — 14 December 2026

An engaged pull now carries asteroid fragments with the moving ship while drawing them into the magnet. This prevents the ship from outrunning its own collector during manual flight. In-progress pulls survive save/load; power loss releases the pull. Collection range, pull speed and physical unloading are unchanged.

## Compact panels and radar — 14 December 2026

Selected radar contacts now appear below the map in a single instrument. Shared
panels have smaller type and lighter controls. Deep Space uses compact tabs,
with coordinates and region information behind disclosures; short landscape
screens place the destination beside the map. Reward dialogs keep their pixel
art in a compact header with one row of actions.

Source `e4f394baaad2181fd5cfc70d17b766452db253b6` includes the latest published
manual-flight magnet fix. The [UI handoff](GAME-FEEL-HANDOFF-2026-12-14.md)
records files, validation and next acceptance. Existing saves and the 12 m/s
starting drive are retained. [Build metadata](starter-deck-build.json) pins the
published bytes and the current check scope.

## Balanced starter flight — 14 December 2026

The compact starter now begins at 12 m/s, following owner feedback on the
short-lived 24 m/s tuning below. Cargo still affects acceleration. Additional
electric drives improve thrust; buildable engines, engine upgrades and fueled
boost retain their progression beyond the starting speed.

Source `6d267876b68d2aa12b480f6196389139d68a9069` retains older saves. A 24 m/s
checkpoint keeps its position, stock, fuel and course destination while excess
speed is reduced to the current installed drive limit. New saves identify their
tuning and validate the current limits strictly. All 472 tests and thirteen
configured smoke suites passed. [Flight handoff](FLIGHT-PERFORMANCE-HANDOFF-2026-12-13.md)
and [build metadata](starter-deck-build.json) record browser acceptance and scope.

## Earlier faster compact flight — 14 December 2026

The compact ship's base top speed is now 24 m/s instead of 6 m/s. Acceleration,
braking, boost, engine upgrades, orbit and newly plotted courses use the same
fourfold increase. Cargo still affects acceleration. Existing saved momentum
and explicit cruise speeds retain their values.

Source `1b454cf45ed5ebd0b17de4ef615fc953f9b85336` passed 470 tests in 69 files and
all thirteen configured smoke suites. The [flight handoff](FLIGHT-PERFORMANCE-HANDOFF-2026-12-13.md)
records the measured travel change, affected files, current browser acceptance
and the four unchanged failures in an older optional construction smoke suite.
[Build metadata](starter-deck-build.json) pins the published source and bytes.

## Reward window emblems — 14 December 2026

Level-up, salvage and other result windows now have original, distinct pixel
emblems with metal frames and shaded surfaces. The 28 designs cover all feedback
types plus equipment evolution. Result cards and the 30 preview choices use the
same artwork; material sprites and the existing reward/save behavior are retained.

Source `f6e4eed68acd44741ef0552c266dbb1c49140891` passed source formatting, full lint,
Vue types, the Vite build and nine feedback tests. The exact compact HTML passed
all 30 read-only previews and all result-window icon checks at 320×568, 390×844,
844×390 and 1440×900, including focus/Escape and reduced effects. [Build metadata](starter-deck-build.json)
pins this visual follow-up and the tested bytes. Full simulation and audio-suite
results from earlier publications remain a separate baseline.

## Icon-only markers and explicit radar — 14 December 2026

Room repair and finished-output symbols no longer have captions beneath them.
Queued repairs use a progress ring. In the ordinary compact view, radar opens
only through an explicit selection; Navigation, manual flight and loading an
active flight save keep it closed. The Radar toggle and close button both hide
the map while preserving active manual controls.

Source `bd8d4428aeddbc9141e13bd62803d0b0443c2b94` passed scoped formatting/lint,
full Vue types, the Vite build and two signal-model tests. Exact-artifact symbol
and radar regressions passed 320×568, 390×844, 844×390 and 1440×900, including
manual-flight save/reload and toggle/close behavior. Automatic WebGL and Canvas
fallback checks passed. [Build metadata](starter-deck-build.json) records the
current source and tested bytes; the preceding publication's full simulation
suite remains a separate baseline.

## Mobile manual flight

The touch controls now use a compact 132 × 132 px arrangement with translucent buttons and no enclosing panel. All seven controls retain 44 px touch targets; empty gaps allow interaction with the ship behind them.

Choose Menu → Navigation → Enter manual mode. Hold the arrow pad to thrust, use two fingers to combine directions or turn while thrusting, and touch Brake to stop. Inputs release on cancellation, menus, focus loss and hidden tabs. Existing saves and flight physics are retained. In short landscape screens the pad sits on the right, clear of radar.

## Room restoration and finished output — 14 December 2026

The compact starter shows clickable spanners on rooms awaiting restoration, with
work progress after ordering. Machines with finished output show a green Ready
check; reduced effects keeps its light steady. The magnet menu contains live
statistics, a paid upgrade and Transfer to storage using the existing timed
Callum/Pip workflow. Short landscape screens show the action buttons first.

Source `1094df3e0a0051c76cc2ab9c0f650244f5486dd0` includes the latest lower dock and
feedback-menu correction. Existing compact saves, live game feedback, graphics
preferences and approved assets are retained. Local validation passed 467 tests
in 69 files with one worker and a 30-second command-line budget, all thirteen
smoke suites, formatting, lint, types and build; repository timeout settings are
unchanged. The exact HTML passed room/machine/magnet checks at four viewport
sizes, all thirty feedback auditions with normal-save continuity, and automatic
WebGL, Canvas and context-loss fallback. [Build metadata](starter-deck-build.json)
pins the tested artifact and its scope. Publication-head CI and physical mobile
hardware are separate from these local checks.

## Nedre dock — 14 December 2026

The selected bottom dock places Radar, one fixed Enter/Exit manual button and Menu in one row, with the m/s speedometer above. Wrecks offer Set course and Salvage; asteroids offer only Set course. All thirty feedback previews are now inside Menu, so their control cannot cover Settings or flight. The ordinary feedback, rewards, sound, lighting and existing saves are retained.

[PR #114](https://github.com/SamuelGimse/idle-space-game/pull/114) is integrated at `832cd57834bb4b69949f814a3b1a23ccda773f05`; [UI CI 49339813167](https://github.com/SamuelGimse/idle-space-game/actions/runs/49339813167) passed all eleven jobs on accepted head `35730a9`. The combined publication exposed a real pointer overlap on mobile Settings. Source `75ded697f8ba0126214059469cbf138a7b81d358` fixes it without simulation changes. The exact final artifact passed dock/target/save and actual Graphics-click checks at 320/390/844/1440 widths, all thirty feedback auditions and their audio/mobile/old-save cases, and GPU/fallback checks. [Build metadata](starter-deck-build.json) records the exact SHA-256 and validation scope; the [handoff](../qa/phase4/MINIMAL-HUD.md) distinguishes accepted UI checks from newer development-tree timeouts. Physical devices and final publication-head CI remain separate from these local browser results.

## Upgrade previews and advanced lighting — 14 December 2026

Equipment and local machine upgrades now show current → next effects, graphical costs, work duration and unlocks before ordering. Blueprints and machine menus explain their supported products and research gates; materials show downstream recipes, construction use and repairs. Settings → Display adds a saved Advanced lighting On/Off preference. Off skips the dynamic Canvas pixel pass and the WebGL lighting shader while retaining the ordinary scene, animations and indicators. Full-scene GPU rendering, fivefold robot endurance and existing saves are preserved.

[PR #112](https://github.com/SamuelGimse/idle-space-game/pull/112) is integrated at `166ac4cf1aab6e894eb50f9545a22423fc2882a4`. Its source tree matches accepted head `8e6081a793ae74cccf0a51595c64b9dbbcb47719`; all eleven jobs passed in [CI 49322366857](https://github.com/SamuelGimse/idle-space-game/actions/runs/49322366857), including 455 tests. The exact compact HTML passed lighting/preferences, upgrade/build/material previews, GPU ownership and fallback, previous-active-save continuity and robot endurance, fresh progression, Industry and manual flight. Standalone live control stability and humanoid patrol/maintenance also passed. [Build metadata](starter-deck-build.json) pins the tested bytes and source; the [lighting handoff](ADVANCED-LIGHTING-HANDOFF-2026-12-14.md) and [upgrade handoff](UPGRADE-BENEFITS-HANDOFF-2026-12-13.md) record scope. Physical-device performance remains separate from these automated checks.

## Active full-scene WebGL and robot batteries — 14 December 2026

The owner authorized publishing [PR #111](https://github.com/SamuelGimse/idle-space-game/pull/111). The compact launcher now uses WebGL2 for the entire main scene: ship/interior/characters, planets/objects/fauna, lighting, engines and mining/magnet effects. `renderer=auto` is selected before boot; explicit Canvas choices, unsupported WebGL and context loss retain the native fallback. Pip and battery-powered fleet robots have five times their former range per charge from the start, preserving charging time, upgrades and saved charge percentages.

Accepted source `2ad7a3a31553368c2215f894c76f2d7f64f6dd9b` and merge `a18f2df5dd108d51179cf05ded3caadf7f5d2f6f` have identical Git trees. All eleven jobs passed in [CI 49163309494](https://github.com/SamuelGimse/idle-space-game/actions/runs/49163309494), including 450 tests and all 13 smoke suites. The exact publication passed direct GPU ownership with zero Canvas scene readbacks/copies; resize, explicit Canvas, unavailable WebGL and context loss; previous-active-save continuity; ten tiles of Pip travel using two charge instead of ten; save round trip; and fresh Svale/EVA/mining/smelting/Pip/hull-room, Industry and manual flight scenarios on RTX 3070 D3D11.

The local 4096-fragment renderer fixture measured 27→60 FPS on RTX 3070; hardware and workload affect results. Physical mobile GPUs remain unverified. [Build metadata](starter-deck-build.json) pins the accepted/integrated source and exact artifact bytes. The [handoff](FULL-WEBGL-HANDOFF-2026-12-13.md) records implementation and acceptance evidence. Other stable editions and existing save namespaces are preserved.

## Previous GPU sky publication — 13 December 2026

The compact publication now requests `renderer=auto` before game startup. Supported browsers use WebGL2 for stars, nebula textures, biome haze and dust; unavailable or lost WebGL contexts use Canvas. An explicit `?renderer=canvas2d` choice is retained. Ship interiors, lighting, planets, objects and effects still use the existing Canvas renderer in this source version. This publication establishes backend activity and compatibility, not a hardware FPS improvement.

Published source is merge `925037d20d29cb01a89b0418416131879da7a579` from PR #110. All eleven source jobs passed in [CI 49153949844](https://github.com/SamuelGimse/idle-space-game/actions/runs/49153949844), including WebGL texture/parity/context-loss checks. The exact locally built compact artifact passed automatic GPU selection/drawing, resize, explicit Canvas, unavailable WebGL and context-loss fallback, furnace, Industry, previous-v5 migration, Deep Space and fresh Svale/Pip/hull-room progression. [Build metadata](starter-deck-build.json) records the source, HTML configuration transform and exact artifact hashes. Existing saves and the prior flight/magnet improvements are preserved.

## Flight and magnetic collection performance — 13 December 2026

[PR #109](https://github.com/SamuelGimse/idle-space-game/pull/109) reduces lighting readbacks, reuses the magnetic field texture, avoids rendering invisible fragments and accelerates capture selection. Local seeded probes measured 23% higher flight FPS, 16% with 512 visible fragments under magnetic attraction and 47% with offscreen fragments. The stationary scene showed no improvement; these figures are host-specific measurements.

All ten source jobs passed in [CI 49148882882](https://github.com/SamuelGimse/idle-space-game/actions/runs/49148882882), including 448 tests. Accepted head `488a690cac4950a213387e4c8cb83207c3b14ef1` and merged source `2331023b998b88a23145ad779290135a4633f759` share the same Git tree. The locally built exact compact HTML passed furnace, Industry, previous-v5 migration, Deep Space/manual flight and fresh Svale-to-Pip/hull-room browser checks. Existing compact saves and the furnace/iron correction are preserved. [Build metadata](starter-deck-build.json) pins the source and artifact bytes; the [handoff](FLIGHT-PERFORMANCE-HANDOFF-2026-12-13.md) records measurements, QA scope and startup-test fixes.

## Furnace correction — 13 December 2026

Powered native and independent furnaces now emit heat during catalogue smelting, including Furnace II/III and machine consoles. Pause, missing power and disabled machines stop the emission. Compact manual iron and idle Auto share R06 (one ore to one bar, 10 seconds and 60 W at base speed). Existing paid `smeltIron` batches keep their original duration, while later Auto batches use R06. Native smelter upgrades and pre-Workshop progression remain supported.

[PR #108](https://github.com/SamuelGimse/idle-space-game/pull/108) contains the bounded source fix. Local verification passed 445 tests in 66 files, thirteen simulation smoke suites, formatting, lint, types and build. The exact compact artifact passed powered/paused furnace pixel checks, Industry, older-save migration and fresh Svale-to-Pip/hull-room browsers. All ten [source CI jobs passed](https://github.com/SamuelGimse/idle-space-game/actions/runs/49139965741); [build metadata](starter-deck-build.json) record source acceptance and artifact provenance; the [handoff](INDUSTRY-HANDOFF-2026-12-13.md) records the test scope.

## Industry publication — 13 December 2026

The compact release includes 42 expandable room types, the original production/research/refit catalogue, independent physical machine queues and idle Auto, individual saved tank contents and nine crew skill domains. New overhead room, equipment, material and original-robot images use the existing pixel presentation. Unique finds, manufactured robots/drones, deep and stellar extraction, warp and reversible Echo share the existing physical work and save systems.

Source `598c1057a85bc4ef06f1a6459ad18575920b363b` incorporates PR #107. Its Git tree is identical to verified head `45beda0b86fe3547be0b86929a3cab2137b08922`; [all ten source CI jobs passed](https://github.com/SamuelGimse/idle-space-game/actions/runs/49124863617), including 440 tests, thirteen simulation smoke suites, offline, persistence and factory/progression browsers. [Build metadata](starter-deck-build.json) records that relationship and the exact published bytes.

The exact release HTML was checked separately for the graphical Industry catalogue, per-tank quantities, craft/research, idle Auto and portable import from the previous published v5. The fresh Svale-to-Pip-and-hull-room browser run also uses that same release artifact. The [implementation handoff](INDUSTRY-HANDOFF-2026-12-13.md) records the wider verification and guided progression through warp and saved/reversible Echo. Publication was authorized by the owner; physical-phone and extended balance studies remain distinct from these automated checks.

## Deep Space Exploration

Open **Radar → Deep Space** in the compact starter. The galactic map plots
courses through twelve biomes. Ten encounters, eight alien species and nine
types of megastructure can be documented in the Discovery archive. Use the
existing airlock for tethered excursions to docking points and chambers, or
send the probe to investigate contacts and eight planetary environments.
Ellie can watch wildlife at the cockpit window.

The outer routes have longer stretches of empty space, wider planet spacing and
larger newly charted planets. Callum can enter orbit from manual flight or hand
the controls directly to the autopilot by setting a course. A tethered wildlife
EVA adds the returned syringe sample to the Discovery archive. Ellie rests with
her head on the pillow and animated sleep marks over the bunk. The starter
cannons recharge in three seconds and show the countdown in the cannon panel.
The exterior view removes the old cockpit light cone.

Select an alien anomaly in the exterior view, the galactic map or the
Discovery archive to set a direct course. Fresh games begin in quieter,
planet-free sectors, and iron is the most common asteroid resource. Compact
starter uses Fira Code for its text.

Chromium checked the exact published HTML, resuming a previous compact v4
save, changing flight modes, steering to a new sector, scanning a signal, and
saving and resuming tethered ruin and wildlife EVAs before discoveries enter
the archive. The earlier 42d, 42e and
compact v3 builds retain their separate entry points. See the
[exploration controls](ship-design/COMPACT-STARTER.md#deep-space-exploration)
and [verified artifact metadata](starter-deck-build.json).

Resource costs now use the inventory item sprite and the exact required amount on build, restoration, crafting, smelting and equipment action buttons. Red badges show missing materials against available unreserved stock. Free and secured work are identified separately. No changes to prices or save slots. Published source: `6f5f3daf0d7d47797c96ed2db2b3166e80f0440a`; [source CI](https://github.com/SamuelGimse/idle-space-game/actions/runs/49072643078).

## Compact starter v4

Select Callum to see his overall level and seven skill meters. Restoration,
construction, production and robot work grant XP as the work progresses.
Checkpoints preserve XP, and earlier compact v4 checkpoints start at level 1.
Chromium verified level-ups through the starter progression, the mobile
skill panel and the checkpoint round trip. [Build metadata](starter-deck-build.json)
pins the tested HTML and its source commit.

Engineering branches now show level 3, 8 and 15 effects. Level 8 chains
matching hull work or ready equipment modules. Level 15 completes the selected
branch's inspections on site. Farming earns XP through harvests and cultivation,
and Piloting remembers new flight areas. A dedicated Alien Research Lab
analyzes EVA samples. Its visual console shares the ship's containment bench art,
with live analysis progress, specimen racks and active-slot indicators. Each selected specimen gives a displayed 2% stat bonus.
Alien Research starts with one active slot and unlocks more every seven levels. Chromium verified the skill controls,
milestones, and older v4 checkpoint imports. See the
[crew skill rules](ship-design/COMPACT-STARTER.md#crew-skills).

The HUD uses continuous bands for controls, Cargo materials, and the Work PC
queue. Construction PC groups blueprints into Rooms, Corridors, and Modules.
Its Equipment overview shows system levels and material costs, and opens the
responsible room or machine for upgrades. Finished sections can be moved from
their room menus. Callum's manual flight pose aligns with the pilot seat.

Ellie can choose eleven free-time activities. The ship and equipment have visual consoles, and the cannon controls open in the selected cannon card. Chromium checks covered the new controls, all eleven activities, saving mid-play, resuming a checkpoint from the previous published v4 build, and progression from Svale to Pip and a hull room. [Build metadata](starter-deck-build.json) identifies the source revision and the exact tested HTML artifact.

The starter magnet's range is centered on the ship and starts at 320 source
pixels. The soft field follows that center, while fragments and ambient
salvage are pulled to the physical intake on the side of the ship. A faint field
appears during active pulling with the menu closed. The menu shows the stronger
range preview. Its visible glow extends through three quarters of the range and fades
to transparency across the outer quarter. Existing
checkpoints use the updated range.

Pip starts damaged in Cargo. Callum carries him to the Workshop and repairs him with three iron bars and 60 seconds of welding. Pip blinks blue while charging. The magnetic collector keeps collecting with an unlimited buffer and blinks red while a full Cargo hold blocks unloading.

Open Radar and choose Cannons to see both bow cannon range circles on the ship view. Selecting one cannon shows its own circle.

The starter smelter has a new steel housing with copper trim. The chamber glows while processing ore, both aboard the ship and in the smelter panel.

Callum can repair the cannons and solar array while the ship stays in orbit. Flight controls unlock when he returns through the Airlock.

The smelter can process a selected ore automatically or pick from unlocked ores in stock. Manual flight has a dedicated exit control, and the ship can enter a nearby orbit while Callum leaves the pilot seat. Selecting the battery opens live meters for generation, charge, and power draw by system.

EVA salvage can start from manual flight or autopilot within a provisional 240 px hull-to-wreck range. The ship brakes before suit-up, rechecks the route and locks flight until Callum returns. Callum and the tether use interpolated rendering between simulation steps. Existing compact v4 saves are preserved. The exact compact artifact passed its Chromium smoke test on attempt 2; core and standalone verification passed. The original full Vue suite stopped at an unrelated outdated mining level selector, corrected separately. Source: `ec4605ae0eefbdb1f79b161a5552e61d5919917b`; [verification](https://github.com/SamuelGimse/idle-space-game/actions/runs/49042473084).

## Published game feedback

The normal [compact game](starter-deck.html) now includes salvage receipts, level-up windows, upgrade confetti, local contact effects and synthesized sounds. Existing compact saves retain their original namespace. Enable Sound in Settings; Effects preview auditions all thirty moments without awarding resources. The isolated test link remains available with its separate saves. Source and artifact checksums are in [build metadata](starter-deck-build.json).

## Game feedback playtest

The [feedback test build](game-feel-playtest.html) adds salvage results, level-up
modals, machine upgrade celebrations, discoveries and expedition reports, local
particles and synthesized contact/reward sounds. Normal gameplay drives these
from actual results. The Effects preview tray auditions all thirty moments
without granting cargo or XP. Enable Sound in Settings → Display.

This test uses its own idle-space-game-feedback-test save database, journal
and writer lock. [Build metadata](game-feel-playtest-build.json) pins the exact
source commit, artifact checksums and completed publication checks. The source
is retained on the feedback playtest branch for owner testing and review.

## Vue candidate

The Pages root is a static launcher when served without Vite. The candidate is a snapshot of the green Phase 4 source commit `bdbe624ef469b31fd74451de9598825cfbc7d940`, verified in [source CI 49001826069](https://github.com/SamuelGimse/idle-space-game/actions/runs/49001826069) and built in [candidate run 49001880463](https://github.com/SamuelGimse/idle-space-game/actions/runs/49001880463). The build-only persistence namespace `idle-space-game-candidate` remains independent of stable and experimental saves, and retains the previous candidate namespace. The generated HTML and [build metadata](candidate-build.json) pin the source, dependencies and exact artifact hashes. The playtest adds a multi-fragment magnetic collector, in-room welding and construction progress bars. The early smelting guard keeps the Collection Room repair path open. Candidate browser checks cover persistence, the full-width bridge and restoration, powered Workshop crafting, physical paid Build PC installations, persistent pause and priority controls, physical corridor construction and save/load, native cannon textures and wall-facing floor magnet, Pip, physical food, touch pinch zoom, mobile HUD, radar navigation, audio, physical EVA and independent normal/meal/mining/EVA namespace isolation. The opt-in typed meal experiment is available at [candidate.html?meals=1](candidate.html?meals=1), the physical mining playtest at [candidate.html?mining=1](candidate.html?mining=1), and the physical EVA playtest at [candidate.html?eva=1](candidate.html?eva=1). New bridge-v2 saves start separately from older layouts. Do not import candidate saves into stable. Later merges are not included automatically.

## Validation for this publication

- All 28 exact patch anchors found once across five bundled modules.
- Three additional exact replacements isolate experimental persistence.
- Import map validated: 65 original modules; 66 in the experimental build. Only the five patched modules and save module changed; one meal module was added. Other embedded modules remain unchanged.
- The original 42d entry point is unchanged.
- The supplied 42d report records 91 passing core tests and offline Chromium checks. Those are historical results, not a fresh run.
- The experiment's existing 13 mock/patch tests are historical results; they do not establish browser or real-actor acceptance.

## Reproduce the experimental build

```sh
node scripts/build-meal-experiment.mjs
```

The builder reads the stable 42d HTML and the existing experiment; it writes only the separate experimental entry point.

## Remaining work

The repository TypeScript/Vue source now includes 42d and the opt-in typed 42e meal implementation. The newer original 42d source archive could not be materialized, so these published HTML builds are not a source integration. The [runtime recovery branch](https://github.com/SamuelGimse/idle-space-game/tree/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery) contains all 65 stable and 66 experimental ES module entries, verified byte-identical to the embedded modules. The typed port is merged; full meal-mode route, interruption, bonus and persistence acceptance and approved artwork integration remain open. Do not promote the experimental HTML to the stable entry point before acceptance. Character activity sprites, sitting/eating, and later room and expedition systems remain open.
