# Callum & Ellie — Character sprite specification v4.0

**Scope:** Idle Space Game · body-only native pixel atlas, motion coverage release.
**Status:** Technical asset pack; art acceptance and main-game integration remain open.
**Date:** 2026-12-10.

## 1. Source authority and what changed

- Project design: `SPRITEGUIDE.md`, `Ellie-and-Callum.md`, `FamilyEvents.en.json`, `Idle-Space-Animations.json`, and the editable `Reid-Sprites-2x.zip` (all consulted from the project).
- The newer `Callum and Ellie Pixel Sprite Sheet.png` was visually inspected earlier. Its raw bytes could not be retrieved; the editable native Reid source is used for identity, proportions and palette. Do not claim a pixel-identical extraction of the newer concept sheet.
- Callum: brown hair, clean-shaven, cream knit, dark patched trousers, boots. Ellie: blonde bob and ponytail, three years old, visibly much smaller, star sweater. Ellie is an autonomous family character, never a production worker.
- All atlas pages contain one actor per cel and only the actor's body/clothing. No laptop, tablet, PC, chair, bed, quilt, flower, watering can, rabbit, tools, cargo, light, shadows or partner pixels baked into the character body. Props and environmental systems are separate.
- The new poses were authored as programmatic native pixel poses with reused original source heads/palette. They are not individually hand-painted final animations. Art and motion quality must be checked in the actual game before shipping.

## 2. Scale and atlas contract

| Field | Required value |
|---|---|
| World floor tile | 16 × 16 world px |
| Character reference frame | 24 × 32 world px |
| Source density | 2 source px per world px |
| Standard standing source frame | 48 × 64 source px |
| Export cell with extension space | 96 × 80 source px (48 × 40 world px) |
| Foot pivot in padded cell | (48, 72) source px = (24, 36) world px |
| Canonical standing region inside padded cell | x=24..71, y=8..71 (exclusive upper bounds 72) |
| Callum nominal standing height | 64 source px = 32 world px |
| Ellie nominal standing height | 26 source px = 13 world px |
| Cardinal directions | `south`, `west`, `east`, `north` (look up by ID, not row assumption) |
| Padding | 1 transparent pixel around every cell; page stride 98 × 82 |
| Runtime texture pages | ≤980 × 984 source px; RGBA PNG, no labels |
| Sampling | nearest-neighbor, no filtering or antialiasing |
| Ground collision | stays in simulation's existing world tile model; never use sprite bbox |
| Art layers | body/clothing variants and optional foreground grip overdraw; objects elsewhere |

The extended cell is **not a larger character or collision box**. It protects extended arms, jumps and prone poses from clipping. Do not stretch 96 × 80 to the old 24 × 32 rectangle; draw at 48 × 40 world px and subtract the new pivot. Convert texture coordinates using `world = source / 2`; integer-align the screen projection. At 2× world zoom each source pixel is a screen pixel. At 1×, source art is downsampled nearest; at 4× source pixels are shown 2×.

## 3. Delivered coverage (measured, not a drawing estimate)

| Metric | Callum | Ellie |
|---|---:|---:|
| Named state bindings | 144 | 124 |
| Authored motion clips per outfit | 104 | 87 |
| Directional clips across outfits | 416 | 1392 |
| Outfit variants | 1 | 4 |
| Atlas cel records | 683 | 1972 |
| Distinct RGBA images | 683 | 1922 |
| Frame references (including repeated holds) | 1936 | 6496 |

Total: 268 named state bindings; 2655 cel records; 2605 distinct RGBA images; 26 body pages plus 26 matching grip-overlay pages; 50 family event mappings. Repeated actions intentionally share cels. **A state is not necessarily a new unique drawing.** `state-register.csv` enumerates each binding. `states.json` audits all 158 legacy animation IDs: 109 actor motions mapped, 36 external motions, 13 removed player-character signatures. Of 81 legacy scenes, 68 mapped and 13 are retired. All earlier Callum/Ellie runtime state IDs resolve. Legacy and current family T01–T20 use different namespaces.

Current coverage includes idle/blink, gaze, walking/running/starting/stopping, avoidance, buttons, carrying, pickup/putdown, seated PC/flight, repair/build/welding, cooking/drinking/eating, cleaning, plant/dig/water/harvest, reading/knitting/drawing/music/play/exercise, emotions, gestures, sleep/wake/rolling, standing/kneeling/sitting transitions, child lifting/carrying/lowering, hugs, giving, hand holding, and body-only EVA motion placeholders for the separate spacesuit layer. Ellie has four outfits 01 everyday, 02 pajamas, 05 helper, 07 visitor hoodie. The hoodie pocket is empty in the sprite; visitor and toys render separately.

## 4. Files and loading

| File or directory | Purpose |
|---|---|
| `atlas.json` | Schema version 4: source rectangles, page names, frame durations, pivots, sockets, clip modes and visual cues. |
| `states.json` | State → motion clip, family event tracks, old ID compatibility, entry/loop/exit contracts. |
| `sprites/*.png` | 26 paged body-only runtime atlases. |
| `grips/*.png` | Matching optional overdraw masks consisting only of character pixels. |
| `master/callum-all-poses.png` | Consolidated review/editing atlas (not intended for a GPU texture). |
| `master/ellie-all-poses.png` | Consolidated atlas including all four outfits (not intended for a GPU texture). |
| `master-atlas.json` | Rectangles for the master PNGs, keyed by cel ID. |
| `state-register.csv` | Exhaustive searchable list of named states and target clips. |
| `validation.json` | Actual automated test results and open limitations. |
| `source/` | Original editable pixel source and pose generator, with the two event catalogues. |
| `preview/*.gif` | Representative previews only; not source textures. |
| `Reid-Animation-Viewer.html` | Self-contained offline preview of all motion clips and state bindings. |

Do not import master PNGs into the render loop. Use the `sprites` pages referenced by the JSON, preload visible outfit pages, and cache textures. No frame cropping/repacking at runtime. Each frame rectangle and its grip overlay share exact dimensions and origin. Use clip names for persistence; numeric/deduplicated cel IDs belong to this specific atlas version. The optional authoring generator in `source/build_atlas.py` reconstructs the base art into `regenerated/`; the shipped atlas contains additional final registry, masks, master packing and review outputs.

## 5. State machine / animation events

The simulation selects actor, outfit, state, direction, current action target, and elapsed animation time. Map state in `states.json`, find `clip.direction` inside the selected outfit, then read `frames[]`. Each frame carries its own positive duration in milliseconds. Long idle holds are deliberate. `loop=true` repeats; a one-shot holds the last frame until the simulation transitions. Clip `phase` distinguishes entry/loop/exit/action. No animation frame may advance a resource ledger, change inventory ownership or complete an order by itself.

**Contact semantics:** `feet` = actor world pivot; `seat` = registered chair/contact point; `bed` = registered bed anchor with the correct bed orientation; `carry` = child actor attached at the parent's `childCarry` socket via child's seat/contact anchor; `step` = simulation-provided step position; `floor` = floor contact. Chair, bed and machine interaction anchor data must be defined separately for every model/rotation. Do not move walls or furniture to fit an animation.

When Callum uses the PC, choose `sit_down → type → stand_up`; the PC remains a stationary room object. Its model, power, screen, keyboard and progression are independent. No PC images in the actor sheet. Similarly `pickup → carry_walk → putdown` is the character's motion; the inventory system determines what is held and where it belongs. A child carry uses two independent actors with coordinated timing and a reserved parent socket. Ellie never becomes an inventory item.

Use `handLeft` / `handRight` as authored arm slots A/B, not an anatomical handedness claim. Slot B is the default active grip. Per-frame socket positions are source pixels; item anchors and room anchor coordinates must be transformed to world space. For a carried item: draw base body, then the separate item using the relevant grip, then the matching grip-overlay pixels where appropriate. Back-facing objects may need to render before the actor. The small grip mask is an approximate foreground hand overdraw, not a full split-arm rig. It needs contact validation for hugs, large objects and near/far hand intersections. The `childCarry` anchor is a pose-specific attachment point, not the child world position. Maintain one shared clock/phase for a two-actor event; synchronize contact/release cues using simulation state, not two unrelated looping animations.

West is a mirrored east variant; directional fronts and backs are independently drawn. If a future asymmetric uniform, wound-free accessory, or right-hand-only tool requires non-mirrored art, author a dedicated west version. Missing state: log it once and use idle visually while preserving simulation state. Never present an idle fallback as a completed authored action.

## 6. Rendering and light

1. World and back parts of furniture.
2. Actor bodies sorted by feet/contact anchor in the world.
3. Separate held item / child at current sockets; conditional grip overlay and foreground furniture for proper occlusion.
4. Separate machine emissive layers and scene lighting/shadows.
5. Independent effects (steam, water, sparks, UI and particles).

An animation must work for every PC level, oven level, garden level and furniture variant. Character sprite colors do not bake in light pools; dynamic lighting affects the rendered actor along with the room. No state depends on a static background or fixed location in an atlas image.

## 7. Acceptance gate

Automated checks passed: all frame rectangles valid, pixel hashes identical after atlas extraction, binary alpha, transparent cell padding, every state/clip/family reference valid, four direction keys per outfit clip, all socket coordinates in bounds, no unbound old runtime states, legacy categories explicit, and grip pixels copied only from the actor. See `validation.json`. The representative visual review is not a substitute for acceptance of every clip.

Before declaring shipping-quality: review all motion loops with onion skin / frame scrubbing at 1×, 2× and 4×; verify foot contact, mirrored handedness, outfit continuity, head proportions, clear body silhouettes, sitting/lying pose contacts, hug/carry synchronization and overlay masks. Match the latest illustrated character reference if exact source becomes available. Review custom actions sharing body motions and add unique cels where required. Test actual PC levels 1–5 (and later numerical upgrades), garden levels, bed, doors, room rotation and dynamic light. Verify the current main code against its own ESLint/Prettier rules and tests. The main game repository has **not** been edited or tested with this pack. Do not mark integration complete based on this offline atlas verification.

Excluded by design: retired 13 player candidates; biological survival penalties or death mechanics not in the current game design; equipment/robot/furniture/FX atlas pixels. Worn EVA suit level variants are separate art work (existing gear asset IDs include `helmetL1..5`, `suitL1..5`, `suitPackL1..5`), and this pack does not supply finalized suit overlays. “All states” means known documented character states, not every future feature or an infinite combination of props and outfits.

## 8. Technical references consulted

- Aseprite: animation timeline, tags, sprite-sheet export, slices/pivots. https://www.aseprite.org/docs/animation/ · https://www.aseprite.org/docs/tags/ · https://www.aseprite.org/docs/sprite-sheet/ · https://www.aseprite.org/docs/slices/
- Godot: frame-based animation and frame timing/loop metadata (reference design, not a requirement to switch engine). https://docs.godotengine.org/en/stable/classes/class_spriteframes.html
- Spine: attachment slots and draw order. https://en.esotericsoftware.com/spine-slots
- MDN Canvas 2D: nearest-neighbor pixel rendering. https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/imageSmoothingEnabled

Those references establish workflows; cell sizes, directions, timings and state IDs are the specific project specification, not universal industry standards.
