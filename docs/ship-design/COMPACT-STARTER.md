# Compact starter deck

Open the compact build from the Pages launcher. Add `?starter=1` to the development
URL to select the same deck. The compact deck runs the meals, physical mining and
EVA systems together. It has its own save namespace and geometry revision.

## Rooms and access

| Side | Aft | Middle | Forward |
| --- | --- | --- | --- |
| North | Cargo and Collection | Greenhouse Galley | Living Quarters |
| South | EVA and Probe | Smelter | Workshop and Research |

All six rooms have a five-by-five interior. The short two-tile spine links the full-width engine bay and cockpit. Four blank
bulkheads accept corridor blueprints in the Construction PC. Build a corridor
before attaching an expansion room to its finished hatch. Corridor floors open
on delivery. The initial six ordinary rooms can grow to twelve. New rooms are
open frames during 180 seconds of assembly. An empty hull room costs three
metal plates. The EVA side hatch
and the recessed probe cradle have separate lanes. Living Quarters pairs two
beds with a sofa, television and lounge table. Both PCs start offline in aft
cockpit corners. The storage room includes two starter robot chargers.

## Equipment progression

The smelter, greenhouse, workshop, mining probe, cannons and magnet reach level
100. Standard levels improve speed or reach. Every 10 levels adds capacity or
another shot per cannon salvo. The first smelter evolution unlocks copper and
two-bar batches. Level 20 unlocks titanium. Look for separate mineral asteroids
on the radar. The advanced modules still require physical transport and assembly.

The new hull uses a separate checkpoint slot from the previous compact deck.
The greenhouse starts with one plant. Callum wakes for reachable work or manual
flight while Ellie keeps her own schedule. Cruise control accepts a heading
and speed and can either go around an obstacle or stop with clearance.

## Early production

1. Restore Cargo and Collection, recover its scrap and activate the Work PC.
2. Use the working Airlock to repair the damaged cannons on the port and
   starboard sides of the cockpit.
3. Bring ore into the collector. A green pulse indicates a buffered fragment.
   A worker must reach the intake and unload it. Each item transfers to storage
   after two seconds of unloading.
4. Restore the furnace and smelt ore into iron bars. Unlock Workshop and the
   Build PC with the existing bar-based restoration.
5. Install the sheet press and rod machine after restoring the basic Workshop.
   The manual workbench and fabricator continue to support initial crafting.
6. Commission Pip at the Cargo charger. Build a dedicated Robot Bay, Advanced
   Workshop or Probe Bay at an expansion hatch as materials allow.

The compact layout starts with a solar panel and a small chargeable battery.
The opposite engine bay
mount reserves physical space for a future warp fuel installation.

## Exploration

Discover a planet on radar, set a course, and enter orbit once close enough.
Launch the mining probe from the target panel when the probe cradle is ready.
The ship stays in orbit during the 120-second sortie. To leave early, select
Exit orbit. The ship recalls the probe and leaves orbit after recovery. Callum
transports recovered ore from the cradle to the Storage Coffin.

Rare giant planets span several sectors. Distant wrecks range from small
derelicts to large installations. Search an ice comet while stopped in range.
A successful search stores frozen seeds in the Storage Coffin.

## Verification

Run the normal project checks and the compact browser check after a Vite build.

```sh
npm run verify
python qa/phase4/browser-starter.py
```
