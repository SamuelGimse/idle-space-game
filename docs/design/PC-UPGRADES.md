# Ship Computer – fixed workstation (corrected design)

**Do not add a laptop, tablet or handheld console to Callum or Ellie.** This is a single stationary ship computer in the workshop, physically installed at the `desk` fixture. Every computer-based activity requires reaching and interacting with that terminal.

The computer is **terrible at the start**. It is not an item in the actor inventory. The image-generated portable-device concept was rejected and is not a production source.

| Level | Look | Distinguishing features |
| --- | --- | --- |
| L1 – Scrap | Yellowed, battered CRT on improvised salvaged desk | cracked glass, missing keyboard keys, loose cable, intermittent phosphor, low illumination |
| L2 – Repaired | Patched desktop CRT | fixed keyboard, reinforced housing and screws, stable but slow |
| L3 – Industrial | Solid workstation | integrated keyboard, reinforced cabinet, legible monitor |
| L4 – Advanced | Dual-display console | slimmer metal housing, two integrated screens, instruments |
| L5 – Future | Holographic ship console | clean ceramic housing, luminous field display, advanced interface |

All five visual levels use `28 × 34` pixel PNGs, the same world anchor and footprint. This is a **visual specification**, not an implemented hardware/upgrade mechanic. Level 1 is used in the current scene. Level 2–5 assets and their separate emissive layers live under `src/assets/v2/shipComputerL{level}.png` and `shipComputerL{level}Emit.png`; see `shipComputerLevels.json`.

## Animation corrections

- Callum `computer`: face north, type on the desk’s attached keyboard. No held device.
- `research`: same stationary workstation. No carried tablet.
- `game`: old mini-game running on the fixed CRT. No handheld console.
- `tv`: content viewed on a fixed room screen. No carried screen.
- `photo`: a separate camera, not a computer.
- While travelling, both hands empty except explicit physical load (ore/crate, mug, tool, book, watering can).
- Ellie can watch the display while standing at the desk; she must never have a computer in her hands.

## Runtime status

- Starting sprite switches to `v2/shipComputerL1.png`.
- L1 CRT light is intentionally dim and irregular.
- The actor atlas was regenerated with no handheld computer overlays.
- The current game still has no simulated computer upgrade levels. Do not claim it does.

## Gameplay progression idea (not yet simulated)

The core gameplay role of this fixed machine is building, systems management, research and planning. Its first level should **feel inadequate**: slow monochrome interface, one small display, no advanced automation, visibly cobbled together. Subsequent levels allow a cleaner presentation, broader instrumentation, higher processing capacity and eventually intelligent automated route/project management. Keep essential actions reachable at L1 so the game remains playable. Specific numerical caps, upgrade costs and bonuses must follow the simulation/technology documents when implemented. After L5, unlimited numeric upgrades may improve capabilities without requiring endless new PC artwork.
