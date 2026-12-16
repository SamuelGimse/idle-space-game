# Compact starter deck

Open the compact build from the Pages launcher. Add `?starter=1` to the development
URL to select the same deck. The compact deck runs the meals, physical mining and
EVA systems together. It has its own save namespace and geometry revision.

## Controls

The owner selected **Nedre dock** on 14 December 2026. Radar, Upgrades, Research,
Skills and Menu sit in one centred bottom row. Opening Navigation adds the
speedometer and one fixed Enter/Exit manual button above that row. Opening Menu returns
from the cockpit controls. The ship canvas keeps the same size as panels open.
Radar opens only when selected explicitly. Navigation, manual flight, autopilot
and loading an active flight save do not open it; closing radar keeps it closed
while flight continues.

Speed uses metres per second: one 16-pixel deck tile represents one metre. This
is a presentation conversion; physics and stored values keep their existing
world units. Zoom does not change the displayed physical speed.

Wreck selection offers only Set course and Salvage; asteroid selection offers
only Set course. Settings keeps sound, light effects and portable save files
visible, with graphics and local saves folded away. The saved Advanced lighting
switch remains available under Graphics. Developer controls and the detailed
legacy panels require `?starter=1&debug=1`.

Settings → **Work queue** optionally pins the live queue to one row at the top
in portrait, or a scrolling strip on the right in landscape. It is off by default
and remembers the device's choice. It shows real repair, production, building and
work progress, including early restoration while Work PC is offline. Tap it to
open the existing Work PC controls. The canvas fills the viewport in both orientations.

### Upgrades and research

**Upgrades** brings together existing equipment, installed industrial machines,
Pip's tools and processor, and restored finds including robots. Each purchase
applies immediately after checking its current material cost, level and unlock
requirements. It does not wait for Callum, a free work slot or delivery. Completed
upgrade receipts use the existing production ledger; no simulated work XP or
game time is added. Old paid upgrade jobs keep their custody and progress.

**Research** opens the technology catalogue directly. Restoring Workshop no longer
marks Workshop Methods (T01) as researched. Frame and Circuit require completed
Workshop Methods research, for manual orders and Auto crafting. Ship Basics (T00)
and early recovery recipes remain available from the start. Existing saves retain
their previously recorded knowledge, including T01 granted by the earlier build.

## Quiet new expeditions

New compact expeditions start with the **Black Hole Storage Coffin** already aboard
and an empty exterior near the ship. The starter wreck and mineral deposits are
farther away, outside a 3,000-world-unit clear area. The first iron signal remains
charted so early production has a reachable destination. Cargo restoration,
terminal locks and starting resources retain their existing rules.
The resource balance below updates newly ordered repairs; existing orders keep their paid costs.
Svale is optional and gives ordinary salvage when the coffin is already owned.

Old checkpoints keep their original object positions, courses and coffin progression.
The new layout and starter-coffin markers survive save/load without consuming Svale.
Uncharted alien wildlife and mysteries now occur in only one in eight otherwise
eligible habitat sectors, with no introductory contacts near the starting ship.
Recorded discoveries, attachments and active sampling routes remain usable.

## Rooms and access

Result windows use matching metal-framed pixel emblems for each event type:
a gold star for levels, recovered cargo for salvage, and distinct research,
upgrade, robot, discovery and specimen designs. Equipment evolution has its own
violet emblem. The same symbols appear in result cards and all 30 read-only
feedback previews. Reduced effects retains the static artwork.

Locked rooms carry a clickable spanner without a caption. Blue indicates an
available restoration; amber opens the room's unmet requirements. After ordering,
an outer ring shows work progress and disappears when the room becomes operational.
Machines with finished output show a green check without a caption; selecting it
opens that machine. The soft pulse becomes a steady light with reduced effects.
These markers retain a 44-pixel click target as the interior zoom changes.

| Side  | Aft                  | Middle            | Forward               |
| ----- | -------------------- | ----------------- | --------------------- |
| North | Cargo and Collection | Greenhouse Galley | Living Quarters       |
| South | EVA and Probe        | Smelter           | Workshop and Research |

All six rooms have a five-by-five interior. The two-tile spine links the full-width engine bay and cockpit. Four two-tile transverse passages run between
the rooms, with a sealed expansion bay door at each outer end. All four doors
are reachable from the spine without entering a room, including on a new ship.
Their threshold markings and framed doors use the existing pixel hull palette.
The doors accept corridor blueprints in the Construction PC. Build a corridor
before attaching an expansion room to its finished hatch. Corridor floors open
on delivery. The initial six ordinary rooms can grow to twelve. New rooms are
open frames during 180 seconds of assembly. An empty hull room costs three
metal plates. The EVA side hatch
and the recessed probe cradle have separate lanes. Living Quarters pairs two
beds with a sofa, television and lounge table. Both PCs start offline in aft
cockpit corners. The storage room includes two starter robot chargers.

## Equipment progression

The smelter, greenhouse, workshop, mining probe, cannons and magnet reach level 100. Standard levels improve speed or reach. Every 10 levels adds capacity or
another shot per cannon salvo. The starter cannon pair recharges in three seconds.
The first smelter evolution unlocks copper and
two-bar batches. Level 20 unlocks titanium. Look for separate mineral asteroids
on the radar. The advanced modules still require physical transport and assembly.

Revision 5 retains the compact v4 checkpoint slot. Valid v4 expeditions migrate
their actors, doors, completed expansion branches and queued construction sites
to the restored passages. Inventory, XP, upgrades, discovery and assembly progress
are preserved. Geometry is replayed and validated before adoption. An expedition
with an active EVA, probe or drone mission keeps its previous hull until a later
load after the mission finishes. An extension that cannot move safely also keeps
the previous hull, rather than losing the extension or rejecting a valid save.
The greenhouse starts with one plant. Callum wakes for reachable work or manual
flight while Ellie keeps her own schedule. Cruise control accepts a heading
and speed and can either go around an obstacle or stop with clearance.

## Crew skills

Select Callum to view Mechanics, Engineering, Crafting, Robotics, Farming,
Piloting and Alien Research. XP follows completed work and survives checkpoints. Existing four-skill
checkpoints acquire Farming and Piloting at level 1.

Engineering branches unlock at skill level 3 with Build PC online. Shipwright
prioritizes reachable corridors. Installer prioritizes equipment modules.
At level 8, Shipwright chains matching hull sections and Installer chains ready
equipment modules, saving the separate inspection trip between jobs. A batch
requires the next site's reserved materials, reachable approach and an unpaused
order. At level 15, the selected branch completes these inspections on site,
including a single job. The chosen method is recorded when materials are picked
up and survives changing branch or loading mid-delivery. Finished geometry still
requires its full assembly work and collision checks.

Farming gains full work XP from Callum's crop harvest and 10% from actual
cultivator progress. A full or unpowered cultivator gives no XP. Farming's level
bonus improves crop growth toward a 30% speed limit.

Piloting records the ship's first entry into each 512-pixel navigation cell.
Each new cell is worth its travel time at the standard 96-pixel-per-second
speed. Manual flight earns full XP and automatic flight earns 10%. Orbit marks
visited cells without rewarding XP. Revisiting a cell after a checkpoint gives
no further XP.

### Alien Research Lab

Build the dedicated Alien Research Lab from Construction PC → Modules, at a
finished corridor hatch. The prototype costs three metal plates and 180 seconds
of assembly. Its containment bench combines a sealed chamber, microscope and sample racks.

Callum analyzes each returned biological sample at the bench for 60 seconds,
earning Alien Research XP for new progress. Analyzed specimens stay in the
collection. Activate a specimen to apply its displayed 2% bonus to building,
repair or crop growth, based on the species. Deactivation removes its bonus.

Alien Research level 1 supports one active specimen. Level 8 supports two,
level 15 supports three, and another slot unlocks every seven levels. Analysis
progress, equipped specimens, and unlocked capacity survive checkpoints.
Repeated analysis of a completed specimen is rejected.

## Early production

1. Restore Cargo and Collection, recover its scrap and activate the Work PC.
2. Use the working Airlock to repair the damaged cannons on the port and
   starboard sides of the cockpit.
3. Bring ore into the collector. A green pulse indicates a buffered fragment.
   A worker must reach the intake and unload it. Each item transfers to storage
   after two seconds of unloading.
4. Restore Workshop for two scrap after Cargo to unlock the Build PC. The furnace
   uses two silicates to restore its lining before smelting ore.
5. Install the sheet press and rod machine after restoring the basic Workshop.
   The manual workbench and fabricator continue to support initial crafting.
6. Pip starts damaged in Cargo. Restore the Workshop and order the repair
   for three scrap. Callum carries Pip to the Workshop and welds for
   one minute of active work. Pip blinks blue while charging.
7. Build a dedicated Robot Bay, Advanced Workshop or Probe Bay at an expansion
   hatch as materials allow.

Workshop and Pip together use the five scrap recovered from Cargo, without
mining iron first. The nearby silicate outcrop is within radar reach from the
first iron asteroid, and supplies the furnace lining. Workshop can recover one metal plate or mechanical
part from two scrap, alongside the existing iron recipes. Sheet press and rod
machine restoration each use two scrap. Greenhouse restoration uses two silicates
after Cargo. Iron remains useful for rods, smelting, construction and upgrades.
Old queued repairs retain their original materials, reservations and progress.

The starter magnet reaches 680 source pixels from the ship center in every direction.
This covers the level-one bow cannon firing envelope, including the asteroid
fragment spawn beyond the impact point, without requiring a second approach.
Collector upgrades retain their range increases (720 px at level 2, 840 px at
level 3). Higher cannon upgrades can still require stronger collection equipment.
Its visible field shares that center. Captured material travels to the physical
magnet intake on the side of the ship. While actively pulling, a faint field is
visible even with its menu closed. It disappears when pulling stops. Opening
the collector menu shows the stronger range preview. The field fades smoothly
to transparency across its outer quarter, with a visible glow throughout
the inner three quarters.

The magnet's buffer has no capacity limit. It blinks red when there is cargo
waiting in the buffer and the hold has no space to unload it.

The ordinary magnet menu contains live statistics, its paid upgrade and
**Transfer to storage**. Transfer requests use Callum or Pip and the existing
timed unloading, without moving inventory immediately. The button is unavailable
when the buffer is empty, Cargo is full, a route is blocked or exterior work or
manual piloting prevents transfer. Automatic unloading remains active.

The compact layout starts with a solar panel and a small chargeable battery.

## Humanoid service robot

The humanoid service robot starts seated and broken in an Engine Bay corner,
separate from Pip. Select it directly or use Engine Bay → Humanoid bot. Restore
Cargo and Workshop, then repair it with four titanium bars, two servo motors,
one control core and 120 seconds of physical welding. The Advanced Workshop
crafts a servo from two mechanical parts and a core from three copper bars.
Delivered parts and repair progress survive loading. Once repaired, it uses a
Processor slot to inspect systems and repair a reachable damaged smelter.
Pip retains the starter hauling slot. See [humanoid robot](../design/HUMANOID-BOT.md).

## Basic drive equipment

After restoring Workshop, open Engine Bay or the reactor to order the auxiliary
electric drive for three iron bars. Two mechanical parts refit that drive for boost.
The basic tank uses two metal plates and its pipe uses two iron bars. These are
the compact prototype costs for R04, R34 and the basic fluid hardware.

One iron ore can be processed into one unit of basic drive fuel at the tank.
This prototype charge is an early alternative to the gas-based refinery recipe.
Fuel stays in the tank and machine feed. The Navigation panel shows the reserve
and controls the installed pipe and boost. Boost spends fuel only under thrust.

## Construction, power and robotics

Use Construction PC for blueprints and new construction sites. Its Equipment
overview shows equipment levels and opens the rooms and systems that own each
upgrade. Open a completed section to relocate it. A move keeps the section ID
and equipment, and leaves the fleet's material reservations intact. Pause an assembled site to let the next reachable
job proceed. The solar panel lets the player give production or mining equipment
first claim on the available power. Pip only charges from power left over after
ship systems draw their share.

After commissioning Pip and building Robot Bay, open the bay or its service dock.
The basic Processor costs one mechanical part, and the Pip builder tool costs one metal rod. Both apply
instantly when purchased. The Processor provides
four active slots. The builder tool lets Pip handle construction while Callum
uses the Work PC and production equipment.

A Drone Dock costs two mechanical parts and includes the first basic mining
drone. Open a known asteroid on Radar to order a sortie. A full Processor queues
the order until a slot is free. Once launched, the drone locks drive motion until
it returns, and deposits the ore at the dock. These basic orders are available in
M7. Advanced fluid equipment, propulsion and robot roles follow research.

## Exploration

Discover a planet on radar, set a course, and enter orbit once close enough.
Launch the mining probe from the target panel when the probe cradle is ready.
The ship stays in orbit during the 120-second sortie. To leave early, select
Exit orbit. The ship recalls the probe and leaves orbit after recovery. Callum
transports recovered ore from the cradle to the Storage Coffin.

Compact starter also has sparse ambient salvage: mostly scrap, with occasional iron ore in deep space. Planet rings contain two to five scrap fragments travelling opposite the ship's orbital direction. The powered magnet captures them into its normal buffer, and Callum or Pip unloads them through the usual storage workflow. A recovered source returns after 30 minutes of simulation time; uncollected drift and in-progress capture survive save/load. The initial scripted recovery routes are kept clear of free-floating salvage. Orbit clearance beyond the enclosing hull radius is 70 source pixels (formerly 46).

Rare giant planets span several sectors. Distant wrecks range from small
derelicts to large installations. Set a course for an ice comet or fly within
cannon range. Mining releases eight water-ice fragments, with one additional
frozen seed when present. The magnet captures them and Callum or Pip unloads
them into storage. Comets without seeds still supply ice. Damage, drifting
fragments, captured cargo and depletion survive save/load. Previously depleted
comets stay depleted; old seed-only fragments retain their original contents.

## Deep Space Exploration

Open **Radar**, then **Deep Space** on compact starter v4. The galactic map can
show sectors, regions, stellar systems, galactic regions and deep space. Select a
cell or enter signed sector coordinates and plot a course. The ship brakes at
the waypoint. Visited space and recorded sites stay on the map after reload.

Fresh games start in a quiet three-by-three block of sectors with the Svale
wreck and an iron asteroid. Planets, copper, titanium and the first alien
ruin are farther out. Iron is the most common asteroid resource. Farther from
Svale, empty sectors separate ore fields, wrecks and signals.
New expeditions place rich deposits outside a 12,288-world-unit neighbourhood
around the starting point. The large iron field and copper outcrop are distant
destinations; the small first iron asteroid, silicates and ice stay accessible.
Copper, titanium, core minerals, prism dust and deposits with at least 20 units
have two health per unit of stock, roughly four times the previous durability. Ordinary
small asteroids retain their earlier health. Existing expeditions keep fixed
deposit positions, and recorded procedural contacts and active routes remain valid.
Asteroids shed physical ore as they lose health: half health releases roughly half
the available yield, rounded down to whole units. Small beam hits accumulate toward
the next unit; destruction releases the remainder. Drops emerge from the impacted
surface and still require magnetic collection and unloading. Earlier extraction by
other miners reduces the same finite stock. Partial damage, loose and collected ore
survive save/load without restarting the yield; older damaged saves release their
accrued share on the next hit. Comet and wreck yields are unchanged.
Drifting scrap is sparse between planets, with separate scrap rings around the
worlds themselves. The regular planet pattern spans twice the previous distance. Uncharted outer worlds
have larger silhouettes, with the largest giants up to 65% wider. Charted worlds
keep their positions, radii and remaining resources when older saves resume.

**Survey contacts** lists radar signals and reachable structures. Select an
anomaly on the galactic map or in the exterior view and choose **Set course**.
The Discovery archive can plot a return to the recorded signal even from outside
radar range. The first distress signal can be scanned from home. Some signals require multiple scans
before decoding. Visible contacts can be observed, and the scan results
show whether a survey probe or Callum's tethered EVA can investigate further.
Exterior lights change how nearby animals react. Ellie watches her first
sightings from the cockpit when her family schedule allows.

Scan an animal, bring the ship within tether range and stop. Choose **Collect
sample by EVA** to send Callum through the airlock with a syringe. He floats to
the animal on his tether and returns with a sealed vial. The **Biological
samples** filter in the Discovery archive shows the sample after he comes back
inside. A recall before collection leaves the sample available for another trip.
Dim the exterior lights if a wary animal moves away.

Scan a megastructure before approaching its docking positions. After the ship
holds a berth, order Callum to survey the first accessible chamber by EVA.
Surveying a chamber can reveal the approach to the next one. Recovered artifacts,
probe evidence and decoded messages appear in the **Discovery archive**. Higher
survey ranks extend exploration radar range. Large complexes are rendered in
local sections, with some berths hours apart at normal drive speed.

Near a known planet, select **Enter orbit** on the radar or in the target panel.
You can enter orbit while flying manually. Setting a course transfers control to
the autopilot automatically.

On a known planet, use **Scan atmosphere** in the target panel. A restored probe
can return ecology samples while the ship holds orbit. This is a separate
sortie from mineral extraction and can run after the local ore is depleted.
Supervised scans and probe surveys cover all eight planet environments.

The twelve biomes alter the local view, material distribution and wildlife.
The cockpit receiver keeps its existing sound switch and stays quiet when
muted, hidden or viewed from outside. Deep Space uses the existing compact v4
save slot. Earlier v4 saves acquire an empty discoveries archive on first load
and keep the ship and resources.

## Verification

Run the normal project checks and the compact browser check after a Vite build.

```sh
npm run verify
python qa/phase4/browser-starter.py
```

## Compact panels and exploration

Radar uses one instrument panel: the selected contact, distance, previous/next
controls and Inspect appear immediately below the map. Deep Space is its footer
action. Inspect remains separate from setting a course.

Deep Space has Map, Contacts and Archive tabs. Its map shows the selected sector
and Set course action first; expand Coordinates to enter a sector or Map details
for the legend, biome description and region address. The light switch is in the
header. In short landscape screens the selected sector sits beside the map.

Equipment, Settings and other shared panels use contained dark surfaces, smaller
type and lightweight controls. Reward dialogs keep the original pixel emblems
in a compact header and place their actions on one row. Ordinary action controls
retain 44-pixel touch areas even where their visible icons are small. Verify with
`python qa/phase4/browser-compact-panels.py`; it checks six viewport sizes,
stacked radar geometry, disclosures, input, panel bounds and touch controls.

## Crew skill trees

Open Skills from the bottom dock to see all eleven skills together with their levels,
XP bars, current bonuses and chosen paths. Select any skill card to open its
connected perk nodes and readable descriptions; All skills returns to the overview.
Preview either specialization, then choose it once its requirements are met.
The existing perks unlock automatically at levels 3, 8 and 15; the chosen path
and each node's active/available/required state are shown explicitly. Engineering
also requires the Build PC online and retains its Queue order option.

Farming shows its automatic crop-growth progression. Alien Research shows its
specimen-slot progression and a link to the lab. The overview is the default
view. Existing XP, skill effects and saved branches are kept.
`python qa/phase4/browser-skill-trees.py` checks all eleven skills, locked and
unlocked states, selections, save/reload and six viewport sizes.

## Mobile manual flight

An engaged magnetic pull now follows ship movement, including asteroid fragments collected while Callum pilots and after a saved game resumes. Power, range and buffer limits still apply; materials enter storage only through the existing unloading workflow.

Compact flight uses a base top speed of 12 m/s (192 world pixels/s), with
4 m/s² acceleration before cargo mass and 6 m/s² braking. This is twice
the original drive tuning; an unloaded ship still takes three seconds to reach
full speed and two seconds to brake. Cargo mass and additional drives retain
their existing effects. Boost, engine upgrades, orbit and newly plotted courses
use the same multiplier. Earlier 24 m/s saves retain position, resources and
course destinations; speeds above the current installed drive limit are reduced
to that limit when loaded. Lower explicit cruise speeds keep their values.
New compact saves record the tuning so current velocity limits stay strict.
The 16-world-pixels-per-metre display conversion,
simulation clock, fuel consumption per second of thrust and collision rules are
unchanged. The original bridge and legacy editions keep their earlier tuning.

After restoring Workshop, the basic auxiliary electric drive improves
acceleration under load. Its boost refit adds a higher speed limit using a
connected tank, pipe and Drive Fuel. Buildable Electric Engines and Boost
Engines remain part of Industry progression; reactor energy, research,
materials and physical installation still apply. Additional engines add thrust,
while engine upgrades raise the speed limit: Electric I–V gives 12, 14.4, 16.8,
19.8 and 22.8 m/s; fueled boost can reach 25.2 m/s with the basic refit and
36 m/s at the highest Boost Engine level.

Open Menu → Navigation and choose Enter manual mode. Callum must reach the pilot seat. WASD and the touch arrows apply thrust up/left/down/right on the screen, independent of the bow. Q/E and the curved touch arrows issue immediate 90° turns. Releasing thrust coasts; Space brakes. The starting speed remains 12 m/s.

On touch devices and narrow screens, the pad appears above the lower dock. Two fingers can combine thrust directions or turn while thrusting. A curved arrow turns once per press. Tap Brake to stop. The entire rotation sweep must clear nearby objects. Fuel, installed drive limits, pilot-seat requirements and EVA locks still apply. Saves from the retired continuous controller retain their heading, velocity, inventory and work; their angular input is released on load. Fractional hull geometry remains supported for those saves.

The pad releases its inputs when a finger lifts or is cancelled, when its panel closes, or when the app loses focus or becomes hidden. Camera gestures remain available outside the pad. Use Exit manual mode above the dock to return control. Verify with `python qa/phase4/browser-touch-flight.py` after `npm run build`; it exercises real Chromium multi-touch at phone, landscape and tablet sizes.

Historical mobile flight handoff (before continuous steering): source `26ff36235941d03f22307c0ac65dee006a0db2b9` integrates the current icon-only markers and explicit radar behavior. Format, lint, strict typecheck and build passed, as did 32 flight-related tests. Touch input passed four phone/tablet sizes; the final merged artifact repeated portrait/landscape checks, including held-thrust braking, second-finger turning, release/cancel/hidden/blur/menu transitions and saved headings. Existing navigation, Settings and flight UI checks passed at four sizes. Physical device owner testing is the next acceptance step; save formats and flight physics are unchanged.
