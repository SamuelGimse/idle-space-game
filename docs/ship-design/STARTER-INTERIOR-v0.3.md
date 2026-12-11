# Idle Space — Starter ship interior update

**Design brief for the coding chat · v0.3 · 11 December 2026**

**Scope:** Improve the ship already in the game. This is an additive design specification, not a replacement project, a new art pack, or instructions to rewrite the simulation. The priority is to make the starter ship feel like Callum and Ellie's actual home, even when the player leaves the game running in observation mode.

## 1. Design direction

The ship is an old, repeatedly repaired salvage freighter that has become a home for a father and his three-year-old daughter. Its machinery should look utilitarian, but its living areas should feel personal, warm and comfortable.

- Keep the existing seven-room starter topology: Engine room, Smelter, Cargo hold, Workshop, Cockpit, Cabin and Galley. Expand the two domestic rooms where necessary rather than redesigning the entire ship.
- Callum Reid is the only playable astronaut. Ellie Reid lives aboard from the beginning, has independent routines and never receives industrial work orders.
- Preserve the existing exterior shape, continuous metal walls, shared doors, art style, navigation, camera, lighting, work queue and family routines. Do not reintroduce character selection.
- Make the cabin, galley and cockpit the warm residential heart of the ship. Keep the industrial rooms visually colder and more mechanical.
- Every meaningful item should have a use: watching television, gaming, sitting, reading, cooking, eating, sleeping, watering plants, listening to music, making things or looking into space. Some small items are purely decorative memories.
- The starter ship must already feel inhabited. The television, comfortable chair, both beds, food cultivator, refrigerator and Ellie's little garden are present at new game start; they are not rewards that the player has to grind for.
- No new hunger, thirst, hygiene or happiness meters that require constant player management. The characters automatically take care of themselves. This is an idle space game with a living home, not a survival simulator.

### Source of truth

Use the current implementation in the coding chat as the integration baseline. The latest package inspected for this brief was `Idle-Space-Game-Steg-10c-WebStorm.zip`, particularly `src/content/home.ts`, `src/content/roomTemplates.ts`, `src/sim/ship.ts` and `docs/AUDIT-10C.md`.

Read `START-HER.md`, `DESIGNGUIDE.md`, `SPRITEGUIDE.md`, `KODECHAT-PIXELART.md`, `Idle-Space-Art-v2.1.zip`, the latest `Arbeidsplan`, `Ellie-and-Callum.md` and `FamilyEvents.en.json`. Follow the project's ESLint, Prettier, Vue and TypeScript rules. Reuse existing systems and assets. If the coding chat has advanced beyond 10c, reconcile the layout and IDs with that version first. The source archive used here does not contain all of the separately named project rule files.

The lore references are `01_Etter_stillheten.md`, `02_Folk_og_maskiner.md`, `03_Atlas.md`, `04_Lyset_i_15.md`, `05_Post_til_tomme_hus.md` and `06_Forlatte_skip.md`. Earlier descriptions of a lone human are historical drafts; Callum and Ellie are the current canon.

## 2. Visual rules — do not change the game's identity

| Property       | Requirement                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------- |
| Camera         | Fixed three-quarter overhead view, showing tops and fronts of objects; rectangular floor grid, not isometric         |
| Source grid    | 16 × 16 px per floor tile                                                                                            |
| Characters     | 24 × 32 source-pixel frames, foot anchor (12, 32); Callum 32 px tall, Ellie 13 px including hair                     |
| Display        | Nearest-neighbor, crisp source pixels, existing zoom and camera projection                                           |
| Ship structure | Continuous connected wall beams, corner pieces, copper lines, shared doors; no separate cube walls                   |
| Art            | Dark weathered metal, chipped enamel, reclaimed wood/fabric, warm amber interiors and limited cool instrument lights |
| Assets         | Reuse the v2.1 atlas and existing sprite IDs, then add only genuinely missing assets                                 |
| Layering       | Base sprites, foreground pieces, movable parts, props, emissive pixels, dynamic light and particles are separate     |
| Text           | English in the game; no baked text, labels or grid marks in production sprites                                       |

Use low-contrast floor wear, richer visual detail along the walls and clear walkable areas. Furniture should not all be industrial grey. Use muted rust red, warm brown, cream fabric, old wood and subdued green plants. Keep the original silhouettes and wear of known objects through upgrades. Do not shrink or enlarge people to fit a room. Preserve a strong readable silhouette at 1×.

The reference images at the end are composition studies using existing project pixel assets and a few new conceptual furniture details. They show design intent, not approved production sprites or a replacement map.

## 3. Starter layout: compact, not empty

The five functional rooms remain in their current west-to-east sequence; the cabin and galley remain branches off the cargo hold.

```
                    [ FAMILY CABIN ]
                            |
[ ENGINE ]-[ SMELTER ]-[ CARGO ]-[ WORKSHOP ]-[ PANORAMA COCKPIT > ]
                            |
                    [ FAMILY GALLEY ]
```

| Room     | Existing 10c floor | Proposed target floor | Main improvement                                                         |
| -------- | ------------------ | --------------------- | ------------------------------------------------------------------------ |
| Engine   | 5 × 5              | Keep                  | More coherent cables, gauges and service details                         |
| Smelter  | 5 × 5              | Keep                  | Visible operation, work light, tools and heat                            |
| Cargo    | 7 × 5              | Keep                  | Preserve the coffin and clear delivery lanes                             |
| Workshop | 6 × 4              | Keep initially        | Industrial PC plus a personal hobby workbench                            |
| Cockpit  | 7 × 5              | Keep                  | Front and side glass, observation place and richer console               |
| Cabin    | 6 × 5              | 8 × 7 proposed        | Both beds, proper entertainment corner, wash alcove, personal objects    |
| Galley   | 5 × 4              | 7 × 6 proposed        | Food cultivator, real fridge, dining table, kitchen and permanent garden |

The targets are proposals, not fixed dimensions that override the latest ship. A static four-direction grid check of these two proposed room arrangements found all 11 listed cabin approach points and all 10 listed galley approach points reachable from their respective entrances. This checks only the proposed local tile layouts, not animation, multi-actor traffic, the actual game renderer, or save migration. If the existing layout can fit all required items without crowding, keep it. If expanding the 10c map, the old cabin occupied (12,0) and the old galley (13,12). One workable starting placement is the expanded cabin at (11,-2) and the expanded galley at (13,12), with both connections centered at world x=15. Translate the entire deck consistently if the renderer requires nonnegative world coordinates. Do not accidentally shift only one actor or fixture. Preserve the garden's current world position where possible.

Keep at least one free floor tile through each door and an uninterrupted walking route to each usable side. Give two actors room to pass or yield. All new furniture needs an explicit floor footprint, interaction points, facing and visual anchor. Rugs, lamps on walls, posters, cables and small objects on existing surfaces must not block routes. Full room expansion and active save migration are the coding chat's responsibility.

## 4. Family cabin — highest visual priority

Make the cabin the place the player naturally looks at when Callum is off duty. Split it visually into a sleeping area, entertainment nook, Ellie's play area and a compact wash area. No need for a separate full-sized lounge at the start.

### Required furniture and details

| Object                      | Suggested footprint                                | Purpose / visible behavior                                                  |
| --------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------- |
| Callum's bed                | 2 × 3                                              | Sit, read, lie down, pull blanket up, sleep, wake                           |
| Ellie's low bunk            | 2 × 2                                              | Bun, star quilt, tuck-in, story time, nap                                   |
| Nightstand and reading lamp | 1 × 1                                              | Book, mug, small clock, warm light                                          |
| Old TV                      | 2 × 1                                              | Cartoons, archived films, games, TV static; powered states                  |
| Comfortable armchair        | 1 × 1 minimum; 1 × 2 if necessary                  | Padded, patched armrests; Callum sits, relaxes, reads or plays              |
| Small cushion / pouf        | 1 × 1 walkable when unused                         | Ellie watches TV beside him with Bun                                        |
| Stereo / radio              | 1 × 1 or on shelf                                  | Play music, change track, tiny speaker movement, dance                      |
| Toy and hobby shelf         | 2 × 1                                              | Picture books, toys, model ship, yarn, paper and recovered objects          |
| Wardrobe / drawer           | 2 × 1                                              | Spare clothes, pajamas, folded blankets                                     |
| Wash alcove                 | 2 × 2 minimum                                      | Toilet and basin; private screen or curtain, no forced hygiene UI           |
| Window and folding step     | Wall-mounted, step within a clear interaction tile | Stargazing, watching planets and looking for passing ships                  |
| Rug / play mat              | Floor decal                                        | Sit, play with cardboard rover, draw, build toys                            |
| Wall details                | No floor footprint                                 | Family photo, star drawings, handwritten notes, old door number, coat hooks |

Use a visibly comfortable upholstered chair rather than another pilot seat. Let a soft blanket hang over one arm. The TV should face the chair and the child's cushion. Both characters need actual seat positions facing the screen. Keep the existing industrial PC in the Workshop separate from this entertainment screen.

### Suggested local arrangement: 8 × 7

Coordinates below are local floor tiles, origin top left. Proposed entry is south at (4,7), outside the floor. The furniture positions are a layout study; check against actual sprite dimensions and final renderer.

| Fixture         | x,y | w × h               | Use point / orientation                                                  |
| --------------- | --- | ------------------- | ------------------------------------------------------------------------ |
| `bunk`          | 0,0 | 2 × 2               | (2,1), west; secondary (3,1) for parent-child interaction                |
| Stereo          | 2,0 | 1 × 1               | (2,1), north                                                             |
| TV              | 3,0 | 2 × 1               | Operate at (3,1), north; watch from seats                                |
| `nightstand`    | 5,0 | 1 × 1               | (5,1), north                                                             |
| `bed`           | 6,0 | 2 × 3               | (5,2), east                                                              |
| Toy/hobby shelf | 0,2 | 2 × 1               | (2,2), west                                                              |
| Armchair        | 3,2 | 1 × 1               | Approach (3,3), seated facing north                                      |
| Ellie cushion   | 4,2 | 1 × 1               | Distinct seat/standing point, north; reserve while used                  |
| Window step     | 0,3 | Foldaway            | Keep (1,3) available as access; step must not permanently obstruct floor |
| `bath`          | 0,4 | 2 × 2               | (2,4) and (2,5), west, separate adult/child places                       |
| Wardrobe        | 6,4 | 2 × 1               | (5,4), east                                                              |
| Play rug        | 2,3 | 2 × 1, non-blocking | Free floor play spot when not reserved by another activity               |

The cabin needs layered bed and chair sprites: back/seat, actor pose, foreground armrest or blanket. Characters must walk to a clear approach before sitting; do not teleport them into a solid furniture tile. Keep the simulation's approach reservation consistent with the visible seat pose and release it on exit. Both characters must be able to access their beds even when the other is watching TV. Ellie can use the cushion or low bunk without needing a separate room.

### Entertainment

The TV is a real interactable object with `Off`, `Standby`, `Cartoon`, `Film`, `Game`, `Paused`, `Static` and `Power loss` display states. Use a separate small screen content layer. Show a tiny moving spaceship or abstract pixel game, a cartoon loop, or old recovered footage. Callum may hold a controller, lean forward, celebrate, lose, pause a game and resume later. Ellie may watch a cartoon, bring Bun or fall asleep on the cushion. Both can sit together; the screen should not be tied to whichever UI panel the player has open. Use quiet optional sound; preserve viewing without sound.

## 5. Galley — kitchen, food production and family meals

The galley becomes a proper domestic space, not just a coffee machine and sink. All core equipment below is part of the starter ship. It must be possible for both characters to eat here without any manual orders from the player.

| Object                                                    | Suggested footprint               | Function                                                                                                 |
| --------------------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Cultured Food Machine (`foodCultivator`, proposed new ID) | 2 × 1                             | Automatically cultivates basic protein/food portions                                                     |
| Refrigerator (`foodFridge`, proposed new ID)              | 1 × 1                             | Dedicated food inventory, including harvested garden produce                                             |
| Coffee machine (`coffee`)                                 | 1 × 1 or existing footprint       | Keep the loose screw and visible coffee-making sequence                                                  |
| Cooking surface                                           | 1 × 1                             | Prepare simple meals using available food                                                                |
| Sink (`sink`)                                             | 1 × 1 or existing footprint       | Washing up, washing produce, hygiene                                                                     |
| Pantry / cupboards                                        | 2 × 1 plus upper shelves          | Plates, bowls, utensils, starter dry goods, decorative clutter                                           |
| Dining table                                              | 2 × 1                             | Two independent place settings                                                                           |
| Adult dining chair                                        | 1 × 1                             | Callum's seat                                                                                            |
| Low stool / child seat                                    | 1 × 1                             | Ellie's seat, accessible without help where possible                                                     |
| Ellie's garden (`garden`)                                 | 1 × 2                             | Existing free starter garden with real harvestable food; preserve all existing plant stages and upgrades |
| Watering can                                              | On existing surface / garden side | Separate hand prop, no collision in walkway                                                              |

### Suggested local arrangement: 7 × 6

North door at (2,-1). The existing garden position is preserved in the expanded layout. Keep a free central aisle.

| Fixture                  | x,y                  | w × h        | Use point / orientation                                                 |
| ------------------------ | -------------------- | ------------ | ----------------------------------------------------------------------- |
| Fridge                   | 0,0                  | 1 × 1        | (0,1), north; reserve approach independently of garden                  |
| Food cultivator          | 3,0                  | 2 × 1        | (3,1), north                                                            |
| Coffee                   | 5,0                  | 1 × 1        | (5,1), north                                                            |
| Counter/drawers          | 6,0 and 6,1          | 1 × 1 each   | Wall edge; props on top                                                 |
| Stove                    | 6,2                  | 1 × 1        | (5,2), east                                                             |
| Sink                     | 6,3                  | 1 × 1        | (5,3), east                                                             |
| Garden                   | 0,2                  | 1 × 2        | Callum (0,1), south; Ellie (1,2), west; alternative side approach (1,3) |
| Table                    | 3,3                  | 2 × 1        | Two reachable seat approaches; table itself is solid                    |
| Adult chair              | 4,2                  | 1 × 1        | Approach (3,2), seated south toward table                               |
| Child stool              | 4,4                  | 1 × 1        | Approach (3,4), seated north toward table                               |
| Cupboard                 | 5,5                  | 2 × 1        | (5,4), south                                                            |
| Rug, can and small props | Floor/surface layers | Non-blocking | No new obstacle in the walkway                                          |

The fridge and garden share a potential approach cell; the activity scheduler must reserve it and use a valid alternative or defer if occupied. Do not add a static fixture for Ellie. Keep the correct actor scale and the existing family event positions, resolving them from local fixture interaction points when the layout changes.

### 5.1 Cultured Food Machine — required starter machine

The machine grows basic edible protein using a reusable culture. It should feel like a salvaged, low-tech domestic bioreactor rather than an industrial smelter. The suggested visual design is two glass growth vessels with muted green liquid, a visible culture, old copper tubing, a tiny status panel, a small portion tray and a warm readiness lamp. Use the existing refrigerator/cooler, science-machine and kitchen art as style references.

Suggested machine states: `off`, `standby`, `cultivating`, `ready`, `dispensing`, `waitingForStorage`, `noPower`, `serviceRequired`. Animate small bubbles, a slowly moving culture level, pump activity and the ready indicator. Do not animate the whole housing or make it neon.

At new game start the machine is installed, has its starter culture and is usable without research or crafting. It automatically produces enough base food for the two residents under normal powered operation. Stop producing at the configured food reserve or when output/storage is full. Use the existing production and power systems when available. While those systems are still under construction, use a clearly marked local prototype buffer, not a second permanent resource economy. Detailed water/nutrient inputs, batch sizes, costs and balancing remain configurable proposals for the production stage.

The machine provides ordinary food, not automatic skill XP or a reason to repeatedly click it. The player may inspect its status, enable/disable automatic production and view stored portions. No player action is needed for regular meals.

### 5.2 Refrigerator — separate physical food inventory

**New explicit design rule:** harvested garden food is real food stored in the refrigerator. It is not a decorative counter, nor is it stored in the Black Hole Storage Coffin with construction materials. This supersedes the earlier family-plan rule that the small garden's harvest was purely decorative.

- Give the fridge a dedicated inventory accessible from its own panel. Show actual food type, portion count, provenance (`garden`, `greenhouse`, `cultured`, etc.) and optionally the bonus description. Use the existing inventory and reservation patterns when the relevant system exists.
- The garden's harvest becomes a physical food item. A ripe plant is not edible inventory until harvested and delivered. Callum may harvest; Ellie may harvest safe produce as part of her voluntary routine; compatible robots may deliver future greenhouse harvests. Ellie does not become an industrial worker.
- Store harvested produce in the fridge after a physical delivery. Preserve the item through the carry phase. A full fridge leaves the crop ready or the harvested item in a valid reserved buffer; never delete the item or harvest twice.
- Cultured portions can also be stocked in the fridge, or taken from the machine's ready tray as a fallback. The refrigerator is the normal food inventory, not an infinite resource container. Capacity and upgrading are tunable; there is no spoilage pressure in the initial design.
- Fridge visuals: old metal door, faded sticker, small status indicator, opening/closing frames, visible shelves or stored produce, interior lamp only while open and powered. Keep door, food contents and light separate from the base sprite.

### 5.3 Automatic meal behavior

Use the current autonomous character scheduler and current ship clock. Do not replace the family routine with a separate timer. Introduce breakfast, lunch and dinner as automatic activity windows integrated with the existing morning, midday and evening family schedule. Ellie eats before her existing bedtime. Callum may eat separately if work interrupts a shared meal. No eating command is required.

Food selection for **each** resident:

1. If the refrigerator contains available, unreserved edible food harvested from the garden or greenhouse, reserve that food first. Prefer earlier harvested compatible portions among equivalent choices.
2. If garden food is unavailable, reserve a normal cultured-food portion from the fridge or the ready machine tray.
3. When a recipe calls for it, use the stove/counter to prepare food. Garden produce remains the first choice and cultured food may complement it; never consume a second portion simply because the animation uses two ingredients.
4. Walk to the appropriate collection/preparation point, then to a valid dining seat. If the two characters can eat together, reserve separate seats and separate portions. If the table is busy, choose another valid eating place or defer briefly.
5. Remove the reserved portion exactly once at the actual eat/consume event in the simulation. Show a matching plate, bowl or food prop and play the eating animation. Release reservations and clear the plate when finished.
6. If interrupted before consumption, release or retain the reservation according to the current activity pattern and return carried food to a valid inventory; never lose or duplicate it. If interrupted after consumption, do not eat or award its bonus a second time on resume.

No edible food should cause a character to stand forever in front of the fridge. If the machine has no power and no food is available, defer the meal safely, allow other activities and resume when food becomes available. No starvation, death, stat penalties or required manual feeding. A non-punitive emergency pantry is a possible later safeguard, not a new mandatory resource system.

### 5.4 Garden food bonuses

Eating harvested food can provide **temporary positive stat bonuses**. Normal cultured meals are the baseline and do not penalize a resident. Harvesting, carrying or merely owning produce does not apply a buff. The buff starts when the correct portion is actually eaten.

The following are suggested test values, not finalized balance. Map them to existing supported stats; do not create duplicate skill systems.

| Food                                    | Example temporary effect for Callum                               |
| --------------------------------------- | ----------------------------------------------------------------- |
| Cultured protein meal                   | Ordinary meal; no bonus or penalty                                |
| Tomato                                  | +5% manual work speed                                             |
| Leafy greens                            | +5% movement speed                                                |
| Edible herbs                            | +5% crafting or repair speed                                      |
| Berries, if present in the crop catalog | +5% research speed                                                |
| Mixed garden meal                       | One defined bonus from the recipe, not the sum of all ingredients |

Use actual edible species from `garden.json`; flowers and decorative plants are not food by default. One food buff slot per resident is the proposed first implementation. Repeated meals refresh or replace the relevant effect, never stack indefinitely. A four-ship-hour duration is a starting balance suggestion; use the simulation clock, not rendering time or wall-clock time. Ellie also automatically eats garden produce first and can visibly enjoy it. Apply only relevant personal stats if she has them; she must not gain work, mining or construction bonuses or require a new needs UI. Do not change the existing nine-skill XP system or award XP just for eating.

## 6. Panorama cockpit — more glass, more space to watch

Keep the existing **east-facing cockpit** and its 7 × 5 floor. Retain the faceted forward windshield, existing pilot seat, console and the crescent-shaped hull dent/patch from the lore. Do not rotate a north-facing sprite bitmap to create the east-facing view; use correctly drawn orientation-specific artwork.

The cockpit should become the primary observation place on the ship. The front remains almost entirely glass above the console. Replace suitable exposed north and south wall segments with long panoramic side windows, extending from just ahead of the rear structure towards the nose. The two side walls must visibly open the view of space, not look like ordinary solid walls with tiny portholes. Keep solid ribs at corners, seams and necessary mounting points. The rear west wall retains its interior door to the Workshop.

- Use the same exterior world behind the front and side glass: actual starfield, nearby asteroids, planets, moving objects and their parallax. No unrelated static nebula printed in the glass.
- Use existing glass-wall modules from the art pack as a base. Redraw the correct cockpit-facing edges and joins when required. Preserve a consistent perspective with visible tops/fronts; glass is structural, not a walkable opening. Do not put a window in an internal shared wall.
- Separate the view, frame, reflection, tint, structural ribs and optional shutters. The front and side panes can show faint reflections of the console or people at night. Keep the glazing mostly transparent and avoid bright blue opaque panels.
- Leave the current pilot approach and access to the console intact. Add a small safe observation spot at a side window and a folding child step so Ellie can watch space when it is appropriate. Use wall-mounted details or small non-blocking items rather than filling the control room with more equipment.
- Add a coffee cup holder, star chart, small handwritten note and recovered photograph. A tiny plant may sit on an existing locker. Do not place furniture in the entry or pilot-access lane.
- Under AUTO, Callum can sit quietly at a side window, drink coffee or look out with Ellie. Ellie may use the pilot seat only according to the existing safe supervised event. Manual flight immediately takes priority; no child access to live controls or industrial work.
- Optional later upgrades: repaired glass seams, fewer thicker ribs, better panorama, adjustable shutters and improved instruments. Keep the original nose mark throughout.

Reference target for the side panes is roughly the forward four side-wall tiles on both north and south. Keep current fixture footprints (`console`, `pilotSeat`, `chest`, `locker`) unchanged for the first pass. The full hull must still render and route correctly after room rotation or expansion.

## 7. Improve the other four existing rooms without adding clutter

| Room        | Visual additions                                                                                                                                               | Character interaction                                                                                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workshop    | Existing work PC, toolboard, pegboard, lamp, spare screws, folded plans, small model ship, half-finished knitting or repair project, stool where space permits | Inspect machines; use build queue as before; tinker, repair, assemble, work on a hobby in idle periods. Add a dedicated hobby surface if it fits, otherwise reuse the bench |
| Cargo hold  | Keep the Black Hole Storage Coffin; old door tags, a brass key outside the coffin only after its story, shelf for recovered items, safe delivery/drop points   | Carry and deliver real items; inspect finds; place keepsakes away from machine inventory. Never block the ring around the coffin                                            |
| Smelter     | Retain actual L1 furnace and separate light layer. Tool hook, tongs, heat shield, small ingot tray, soot near seams, visible vents                             | Inspect, load and repair using existing jobs; occasionally warm hands or check the gauges when safe. Keep Ellie outside machine work zones                                  |
| Engine room | Existing reactor with gauges, cable loops, coolant pipes, repair panels, floor warning paint and dim emergency lamp                                            | Check and listen to motor, tighten bolts, perform the familiar two knocks; show physical tool use only when a task is actually happening                                    |

Small decorative objects should appear on existing benches, walls or shelves. Do not add a collision rectangle for every wrench. Keep the real industrial stations unchanged until their interaction mapping has been updated and regression-tested.

## 8. Living ship lighting — subtle movement in the dark

The ship should look alive even if both characters are sitting still. Add independent ambient light states, not one global blinking animation. Reuse the existing dynamic lighting, emissive sprites and occlusion. No permanent neon strip around every wall.

| Light or detail        | Visual behavior                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Cabin reading lamp     | Very gentle warm intensity drift; steady while reading, off during sleep unless a night light is needed          |
| Ellie night light      | Tiny warm low-level glow; stable, no harsh flashing                                                              |
| Galley lamp            | Warm and slightly irregular, occasional small brightness pulse on old fixtures                                   |
| TV                     | Small variations in local screen color; faint changing light on the viewers                                      |
| PC / cockpit displays  | Slowly scrolling instrument curves, status LEDs with independent blink phases, occasional cursor pulse           |
| Cultivator             | Slow pump cycle, soft green glow in the vessels; amber indicator when a portion is ready                         |
| Fridge                 | Small steady or slowly pulsing compressor light; interior light only with door open                              |
| Smelter                | Heat glow that slowly intensifies while active and fades when cooling; separate sparks and heat effects          |
| Reactor                | Slow power pulse or circulating coolant light according to its operating state; idle dim, fault distinct         |
| Door indicators        | Red/green according to actual closed/open state; subtle transition; no random flashing of navigation information |
| Robot Bay (when built) | Each charging robot has a different low-power light rhythm and tiny sleep motion; use robot catalog styles       |
| Rare electrical fault  | Brief local flicker or a dim lamp during a real failure; never make the entire ship strobe                       |

Suggested animation defaults: decorative lamps vary by roughly 3–8% over several seconds; a status LED may blink every 1–5 seconds with independent deterministic phase; active machines pulse according to work or power; visual flicker should be sparse and low contrast. These are adjustable design starting values, not required timing constants. Provide a reduced-flashing/effects setting. Keep alarm semantics tied to real simulation state. Do not fake power consumption with an animated light. Preserve darkness in unoccupied areas. Draw external light moving over the room only when it corresponds to the world (passing starlight, reflections or a nearby bright object).

Use a separate aesthetic random stream or deterministic object-specific phase. No new render-loop timer that alters resource production, family routines or world randomness. Do not let lights bleed through closed walls or doors. Glass blocks movement but transmits light according to the actual glass material; ribs and solid hull remain occluders.

## 9. Activities and signs of daily life

Every object should support real state changes. Reuse `Ellie-and-Callum.md`, `FamilyEvents.en.json` and the existing astronaut routine instead of inventing a conflicting scheduler. The family's current clock and priority rules remain authoritative. The longer final day and the shorter prototype test clock are existing different configurations, not something this design change should overwrite.

| Location         | Callum                                                                                  | Ellie / shared scenes                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Cabin            | Sit, read, knit, use a controller, watch TV, nap, listen to music, stretch, tidy, sleep | Play with Bun, draw stars, read picture books, watch cartoons, cuddle, bedtime story, tuck in                  |
| Galley           | Make coffee, collect cultured food, harvest, cook, eat, wash dishes, put a cup away     | Water plants, inspect a sprout, harvest ripe food safely, eat at the table, help set out a bowl                |
| Cockpit          | Fly, check signals, sit during AUTO, watch stars, photograph an interesting view        | Watch safely at the window, show a paper star, share a view or briefly sit in the inactive pilot seat with Dad |
| Workshop         | Work, solder, inspect a circuit, repair a toy, update his model of the ship             | Visit a safe hobby position only when permitted; play with a soft toy tool or help with a light                |
| Industrial rooms | Inspection, repair, build, carry, operate machinery                                     | No routine visits to hazardous machine work zones                                                              |

Examples of ambient micro-events: a controller placed on the chair arm, a book left open, a cup carried back to the kitchen, a toy moved from shelf to rug, a drawing added to a wall, Pip waiting in the doorway then moving aside. A long activity can have small changing gestures rather than a character frozen in one pose. Keep visual props attached to the correct hand, furniture or inventory owner. Never duplicate an object as it moves from a surface into a hand.

If suitable animation art is missing, use the approved base pose and a separate prop or screen effect as a clearly marked prototype. Do not replace the established character sprites with new generated portraits. Do not claim an animation is finished just because there is a concept picture. Preserve all existing rules around safe interruption, route planning and resumption. Keep normal autonomous routines operating without player input or foreground rendering.

## 10. Use the lore to make the ship unique

The ship should gradually accumulate memories of the civilizations and places it visits. Use the lore as the basis for decoration and new activities, rather than introducing a collection of generic sci-fi objects. The starting home uses familiar worn human materials; alien artifacts are introduced only after discovery.

| Existing lore reference                              | Visible use aboard                                                                                                           |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| First morning / 43 replies                           | Old receiver in cockpit, a small message indicator, worn coffee machine with the missing screw story                         |
| Human modular settlements                            | Room-number plates, mismatched salvaged wall sections, old family markings and repaired joins                                |
| `Svale`, Black Hole Storage Coffin and the brass key | Keep the key outside the coffin after recovery; never start with story rewards that have not been discovered                 |
| `Lyset i 15`                                         | The optional Home Light follows the relevant human occupancy event; a warm light near the bed or door, not a production buff |
| Kveldssida / old homes                               | Personal photos and recovered domestic objects in the cabin, each retaining a source/history                                 |
| `Snarveien`                                          | Old ferry ticket and a place for Bun at the table, unlocked after the relevant find                                          |
| `Syden`                                              | Recovered rain recording can be played on the stereo or during a quiet evening; no actual rain leaking into the ship         |
| `Ekstranummer` / `Lørdag kveld`                      | Old theater recordings and music for the TV and dance activities; optional later floor decoration                            |
| Spennbyggerne                                        | Recovered ivory ceramic and oxidized copper door collar after the associated discovery                                       |
| Vevfolket                                            | A recovered heat-writing plate that changes its visible pattern near the smelter; initially keep it as a future unlock       |
| Gartnerne                                            | Recovered plant technology, future greenhouse details, preserved growth and no destruction of cherished plants               |
| Callum and Ellie                                     | Handwritten height marks, the star sweater motif, knitting yarn, paper ships, family photographs and Bun                     |

Collectible objects and photos should have stable IDs and persistent placement/history. Decorative rewards do not consume unique artifacts as ordinary metal. The model of the ship can gain a new section when the real ship expands. Do not reveal unearned story finds by placing them aboard at the start. The ship becomes richer with use, not simply more expensive-looking.

## 11. Later buildable rooms and upgrades

These are future extensions, not required to make the initial interior feel complete. Use the existing modular ship construction and research system. The base rooms retain their character even when larger rooms are built.

| Extension        | Suggested interior size             | Purpose                                                                                                                                                                                       |
| ---------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dedicated Lounge | 6 × 4 or larger                     | Two-person couch, old TV or projector, books, board games, stereo, larger window; optional cinema upgrade                                                                                     |
| Glass Greenhouse | Existing 6 × 4 study                | Transparent outer walls, larger growing area, multiple food plants, irrigation, visible growth; harvest into fridge, retain the small starter garden                                          |
| Hobby room       | 5 × 4                               | Model building, photography, music, knitting, craft table, keepsake display                                                                                                                   |
| Observation room | 5 × 4                               | Panoramic exterior glass, telescope, two seats and a quiet light                                                                                                                              |
| Fitness area     | 4 × 4                               | Small mat, bike or resistance equipment; optional routines, no mandatory upkeep                                                                                                               |
| Archive / museum | 5 × 4+                              | Display recovered artifacts, photographs, old technology and retired robots                                                                                                                   |
| Research Lab     | Existing catalog dimensions         | Keep separate from the domestic food cultivator; actual research, not basic meals                                                                                                             |
| Airlock          | Existing ship-systems specification | Preserve the required exterior access, suit locker, inner/outer hatches and tether point. If not implemented in the current seven-room prototype, follow the existing staged integration plan |
| Robot Bay        | Existing ship-systems specification | Charging and sleep positions, initially one charging port in the default ship when this system is introduced; add capacity through bay upgrades, not arbitrary free robot slots               |

For furniture upgrades use the existing L1–L5 visual progression where it applies: reclaimed / repaired / industrial / precision / advanced. TV may progress from old CRT to compact screen to wider display; chair from patched salvaged seat to a more comfortable handmade chair; fridge from repaired cold cabinet to better organized storage; food cultivator from simple culture vessels to more efficient production. Keep the family identity at high levels. No new recipe, technology cost or capacity should be finalized without the production design and balancing pass. Ellie's existing garden's 25 visual upgrades remain a separate progression.

## 12. Asset and implementation notes for the coding chat

- Read `src/assets/idleSpace/sprites.json` in the v2.1 art pack and check `catalog/coverage.json`. Reuse real IDs rather than creating a second atlas or duplicating existing art. Useful existing assets include `televisionL1`, `televisionL1Emit`, `stereoL1`, `homeChair`, `homeStool`, `homeTable`, `homeShelf`, `homeCupboard`, `cabinRug`, `cabinNightstand`, `cabinPhoto`, `familyDrawing`, `ellieBunk`, `ellieStep`, `bunToy`, `coolerL1`, `coffeeMachineL1`, `stoveL1`, `sinkL1`, `homeBlanket` and the existing garden and glass assets. Check actual asset paths, metadata and currently integrated subset before use.
- New art gaps include a recognizable upholstered armchair in the needed orientation, its seat/foreground layers, the upright fridge and door/contents layers, the cultured-food machine and its moving vessel/ready tray layers, east-facing cockpit side-glass joints, and meal/TV/seat activity poses if missing. The reference mockups are not an asset import instruction.
- In the inspected 10c project, room templates and placements are separate; fixture IDs are a finite union and station ordering is explicit. Extend the current types, fixture registry, interaction lookups, scene renderer and data definitions together. Do not leave new furniture as unreachable scenery or silently alias it to an unrelated station. Prefer existing interaction/actor/queue patterns to a second independent implementation.
- Derive family interaction destinations from the actual fixture locations instead of old hardcoded global coordinates when room sizes change. Keep stable IDs and existing behavior. Use the existing data-driven renderer, pathfinding, actor reservations, simulation clock and save migration strategy. Keep game simulation independent of frames drawn and panels opened.
- Fridge and food-cultivator logic must reuse the upcoming resource and inventory reservation system rather than introducing two competing inventory authorities. Stage the visual furniture first; hook real food production, delivery and buff effects into the appropriate existing development milestones. If a system is missing, mark it explicitly as prototype/planned, not completed.
- Preserve the current work plan and milestone status. In 10c the full Node 24/Vue/Vite/ESLint/Vitest verification was not completed. Do not mark a milestone finished merely because the furniture is drawn. Run the project's actual verification and regression tests before approval. No dependencies are required by this Markdown brief.

### Recommended work order

1. Furnish the cabin and galley, add the panoramic cockpit windows and new food fixtures; check walking routes, layer order, zoom, door clearance and both character scales.
2. Add working use points, seating, TV content, ordinary meal activities and independent visual light states. Preserve existing player actions and production behavior.
3. Integrate the real refrigerator inventory, garden harvest delivery and automated food selection with the resource system. Add the food cultivator's automatic production when its dependencies are ready.
4. Implement temporary food buffs when the relevant stat system exists. Integrate family events and lore unlocks; improve animation art without changing established silhouettes.
5. Expand with the later rooms and equipment levels when ship construction supports them. Keep all starter essentials accessible.

## 13. Acceptance checklist

- [ ] The existing ship and current playable build still work; Callum and Ellie retain their identity and scale.
- [ ] The starter cabin has two beds, a TV for entertainment/games, a genuinely comfortable chair, Ellie's place to sit, a shelf, reading light and personal belongings.
- [ ] Both characters can reach beds, seating, wash area, TV, galley and approved observation points. No solid furniture blocks a shared doorway, industrial ring path or another required use point.
- [ ] The starter galley has a default food cultivator, refrigerator, two eating places and the existing permanent garden.
- [ ] When food production and storage are enabled, both residents automatically eat harvested garden food from the fridge first and cultured food otherwise. Unharvested crops are not consumed. Two simultaneous meals cannot reserve the same portion.
- [ ] Harvest, carry, fridge deposit, reservation and consumption preserve quantities exactly. Full storage, no power, interrupted meals and resumed activities do not destroy or duplicate food.
- [ ] Garden bonuses apply only when food is actually eaten and expire correctly. No new starvation or forced-feeding penalties.
- [ ] The east-facing cockpit has visible front and both exterior side windows, coherent frames, actual exterior views, solid collision and proper glass lighting. Manual flight and the family events still work.
- [ ] Lamps, screens, machinery and charging lights have independent subtle visual states. No global strobe, false alarm or production effect driven by render timing.
- [ ] Existing inventory, work queue, room click/zoom, door state, pathfinding, autonomous scheduler and save behavior do not regress. Test occupied seats, concurrent family activities, power failure, closed doors, hidden-tab catch-up and save/resume at each food phase when those systems exist.
- [ ] The result feels like a compact home, not an empty industrial map. Check at normal game zoom and 1×/4× pixel scale, with lights on and off. Test the actual current project with its declared runtime and verification commands.

---

## 14. Pixel-art reference pictures

These are visual reference compositions, not sprite sheets. The first three use the project's actual 16 px source-grid art with proposed room arrangements and some newly sketched furniture/glass details, enlarged with nearest-neighbor. The existing project references are retained for comparison. Use the actual asset metadata and game geometry rather than extracting sprites from these composites. The pictured characters are existing reference poses, not replacement character designs. The references illustrate layout and atmosphere; the tables above define the proposed interaction geometry.

### A. Expanded family cabin — TV, padded chair, play area and both beds



### B. Expanded galley — food cultivator, fridge, two dining places and garden



### C. East-facing panorama cockpit — front glass and both side walls



### D. Original room art direction — retain the established style



### E. Later glass greenhouse — existing project reference
