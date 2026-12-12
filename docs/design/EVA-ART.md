# EVA native artwork (#24)

The user-approved implementation request uses the three generated EVA reference sheets.
Native PNG exports are isolated from the original character, furniture and hull artwork.
All 48 cells are retained, with binary alpha and an indexed palette. Cell coordinates use
zero-based row-major indices. The generated planet was removed from open exterior cells
so the live scene, not a baked-in backdrop, owns the space visible through the hatch.

| Atlas | Size | Cell | Frames |
| --- | --- | --- | --- |
| [evaCrew](../../src/assets/eva/evaCrew.png) | 128×128 | 32×32 | 0–3 east/west/north/south idle; 4–11 two walk frames each in that order; 12–13 horizontal cargo; 14–15 horizontal cutting/repair |
| [evaAirlock](../../src/assets/eva/evaAirlock.png) | 64×64 | 16×16 | Floor/wall/locker/anchor; inner closed/open, outer closed/open; chamber/threshold/opening/guide; room/damaged room/alarm/pressure |
| [evaProps](../../src/assets/eva/evaProps.png) | 64×64 | 16×16 | Four solar references; tool, two sparks, debris; two crates, coffin, ore; straight/corner tether, hook, beacon |

The native exports are the runtime source for this delivery. The high-resolution generator
images remain separate concept masters; the current connector transfers the native PNGs
byte-for-byte, not the multi-megabyte masters.

## Actual integration

- Existing simulation states select the artwork: suit, walking, cutting, repair, carry,
  pressurization, inner/outer hatch, fault and safe return. Unique Svale cargo uses the
  coffin silhouette, ordinary cargo uses a crate. No artwork creates material or changes
  collision, recipe, route, save ownership or work duration.
- The same scene serves Vue and standalone in the isolated `?eva=1` edition. The original
  Callum/Ellie atlases and normal edition remain unchanged. The EVA frames use a 32×32
  canvas with the common (16,32) feet pivot; horizontal tool/carry frames retain their own
  silhouette, vertical poses use the actual walking direction and a cargo/tool overlay.
- Room artwork occupies existing 16×16 tiles. Both doors follow real model state; the
  external hatch uses the same geometry helper as the mission. Open aperture pixels are
  transparent, while the ship remains a solid collision body for flight.
- Tether geometry is drawn from the actual route at arbitrary angles; static straight
  and corner sprites, room mockups, solar alternatives, guide/beacon and open crate
  remain reusable atlas variants rather than fake extra collision pieces or new game
  states. Solar damage decorates the existing wing within its footprint. Mining ore
  uses the generated ore sprite only in EVA mode.
- Test-mode balancing and phase 4 promotion remain separate; no published HTML is changed.
