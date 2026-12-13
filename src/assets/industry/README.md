# Industry art

Generated with the built-in image generation tool for this implementation. These are new candidate assets, not previously approved art. Existing approved characters and ship assets are preserved.

The owner rejected the initial frontal room illustrations. Runtime uses the replacement `v2` art: high overhead view, dominant floors and top surfaces, square horizontal/vertical tile axes and a narrow visible front edge. The rejected room and equipment images are not runtime assets.

| Runtime PNG | Contents | Grid / dimensions | Exact prompt |
| --- | --- | --- | --- |
| machines-v2.png | 64 machines and equipment levels | 8 × 8 / 1262 × 1246 | machines-v2.prompt.txt |
| items-robots-v1.png | 24 material icons in the first four rows; old robot studies are unused | 6 × 6 / 1254 × 1254 | items-robots-v1.prompt.txt and items-robots-v1.cleanup-prompt.txt |
| rooms-home-v2.png | 42 room catalogue views and seven furniture sprites | 7 × 7 / 1254 × 1254 | rooms-home-v2.prompt.txt |
| computers-relics-v2.png | Five computer levels, original equipment/relics and exterior station illustrations | 4 × 3 / 1448 × 1086 | computers-relics-v2.prompt.txt |
| robots-v2.png | Twelve robot/drone silhouettes from above | 4 × 3 / 1448 × 1086 | robots-v2.prompt.txt |
| original-robots-v1.png | 41 distinct archived originals and an empty assembly berth; approved Pip remains separate | 6 × 7 / 1161 × 1354 | original-robots-v1.prompt.txt |

Cropping metadata lives in `src/content/industryArt.ts`; the world renderer and Vue catalogue use the same descriptors. Sprite images use nearest-neighbor rendering. Off, incomplete and damaged states are applied by the renderer. Room thumbnails illustrate a fitting choice; physical footprints, paid installations and walking routes remain authoritative in the simulation.

Original generated outputs remain under the local generation session `C:/Users/Bruker/.codex/generated_images/01a26e3c-a285-73b0-944a-a7fdb1f8d0bc/`. Integrated exports are committed here. Their ordering is recorded in the prompts and atlas descriptors. Human art acceptance, including native-size readability and all edge pixels, is separate from successful image loading and runtime tests.

Original serials select their own atlas cell in both the find catalogue and moving world actors. The same mapping applies to restored mining/salvage drones. Installed robot footprints show the empty assembly berth instead of a second stationary robot.
