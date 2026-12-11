# Step 10b · Connected hull and temporary crew

Reference: Idle-Space-Design-og-sprites v2.0, pages 2–4, 8 and 19. Use Idle-Space-Art-v2.1 PNGs for the hull, corners, deck plates and door states. The PC artwork is sourced from Idle-Space-PC-fix. Only applicable assets are integrated; the entire future equipment catalog is not installed.

- The hull layout classifies adjacency in the existing wall map. Long segments share trim and copper, seams repeat deterministically, and junctions share a central plate. Door openings retain their simulation coordinates. Corner PNGs cover three logical wall cells; transparent areas do not change collision rules.
- The cockpit nose now faces east. The 7×5 interior and six door connections remain. The console, locker and pilot approach have been repositioned to face the prow. The three-pane window is adapted from the supplied geometry asset; the east-facing seat and controls are temporary pixel renderings.
- `temporaryCrew/` is extracted from the newly supplied image(6).webp, stored here as Temporary-Callum-Ellie.webp. The source has two idle and four walking poses per direction for each character, with dark background. Converted to four transparent atlases, fixed 24×32 frame, anchor (12,32), direction order south/west/east/north. Both actors share one image-to-world scale. Ellie is approximately 20 visible pixels high to preserve the latest reference's relative proportions. Previous generated sprite sheets are not used. Travel distance, not a floating independent timer, selects walking frames. Stationary frames use idle/blink. The source is temporary; dedicated activity and sleep animation sheets are still pending.
- `shipComputerL1` through `shipComputerL5` and matching emission layers follow the existing PC level; visuals use L5 above level 5 until additional assets are made. No new upgrade costs.
- The narrow starter garden uses its own asset and a simple growing/ready visual from the existing prototype. Full family planting, growth, and harvest economies remain future steps.

The new rendering preserves the current simulation and camera. This is an art/renderer revision, not resource-system step 11.
