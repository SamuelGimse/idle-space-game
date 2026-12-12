# EVA integrated playtest

Open a development or standalone build from this branch with `?eva=1`. This enables the separate physical mining mode and a separate EVA save namespace. It does not modify the published builds or normal edition.

- Restore storage, smelter and collection. Collect and smelt one iron ore before recovering Svale's coffin.
- Restore the airlock using that bar. Navigate to within the provisional 240-source-pixel hull-to-wreck range and order EVA salvage from manual or automatic flight. If moving, the ship reserves the drive and brakes normally; route and range are checked again at the actual stop. A braking order survives save/load and can be recalled before suit-up. Orbit repairs retain ship-relative flight locking.
- Exterior Callum and the tether endpoint are interpolated together in ship-relative coordinates at render rate, with animation pose changes sampled at simulation rate. This prevents repeated frames and orbital translation from producing movement/idle flicker.
- Callum uses his existing crew journey to reach the suit locker, crosses the isolated airlock, follows the exterior route, and carries the recovered item back to storage. Only physical unloading commits salvage. Recall preserves custody of an already collected item.
- The Solar panel includes an explicit test fault and exterior repair order. No random damage, new progression costs or survival mechanics are approved by this playtest.

The branch combines the mining and EVA work in isolation for integration testing. Timing, suit representation, outer hatch, repair point and cargo representation are provisional test values. Lore archive integration and final visual approval remain separate. Phase 4 acceptance and economy approval are not implied.
