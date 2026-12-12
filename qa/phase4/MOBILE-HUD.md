# Responsive HUD and popover QA (#62)

The Vue deck uses a normal-flow grid for the top HUD only at narrow or short viewports, rather than independently positioned panels that can overlap. Desktop placement is retained via display: contents. The toolbar wraps to a bounded grid. Popovers have bounded height and width, a sticky heading/close target, wrapped labels, internal scrolling and contained scroll chaining. Safe-area insets are respected where exposed by the browser. No camera, simulation, queue, save, or published HTML code is changed.

Run after building with Node 24 and installing Playwright/Chromium as in Phase 4:

```sh
npm run build
python qa/phase4/browser-mobile-hud.py
```

The script checks 320×568, 390×844 and 844×390 CSS pixels at DPR 2/3, rotates the viewport during the queue view, and verifies real settings, room selection, large paginated inventory and work queue with a clearly labelled synthetic legacy save. It checks close targets, layout bounds, scroll containment (no camera zoom), Escape and no page errors. Screenshots are written to qa-output. Physical iOS Safari and additional desktop visual review remain manual. The optional baseline mode records existing layout defects against the old Vue source.

The mobile regression is now wired into the existing Phase 4 browser CI job. Physical device and human visual review are still separate acceptance gates.
