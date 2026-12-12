# Actual Vue ship visual review (#56)

Run from a clean repository with Node 24:

    npm ci
    npm run build
    python -m pip install playwright==1.55.0
    python -m playwright install chromium
    python qa/phase4/browser-visual-review.py

The Phase 4 CI browser job runs this harness and publishes
`qa-output/visual-review/` in **vue-browser-evidence**. The manifest identifies
the exact checked-out SHA, Chromium version, fixture provenance and image SHA-256,
viewport/DPR via canvas metadata, scenario, and manual review checklist. Screenshots
are actual built Vue at Fit, 1×, 2× and 4× on desktop DPR 1/2 and Fit on a mobile
390×844 DPR 2 profile. Both fresh and restored scenes are captured. Restoration
fixture comes from the existing real UI progression, not injected materials or
edited actor coordinates.

The test-only init script suppresses the 33 ms simulation interval in review
pages while rendering actual RAF frames. It compares full portable save objects
before/after camera changes, selection and lighting/grid toggles. The real
restoration fixture is generated separately with normal simulation. Door toggling
is explicitly tested outside the immutable comparison. The script checks actual
canvas hit ownership and locked Workshop selection across zooms and DPRs, sealed
expansion port and Work PC access, nonblack canvas, and disabled image smoothing.
Browser captures include HUD to expose clipping. The child-seat point is additionally probed on restored desktop scenes; the observed
heading or missing panel is retained as an explicit review finding, not a pass
when it does not match. This QA task does not fix renderer defects. Native sprites, actual
occlusion, furniture contacts, child seat and lighting must still be inspected
visually; no automated art approval or golden image comparison.

Separate copies of the existing hull and family draft previews accompany the
runtime evidence. They are not runtime assets, not new drawings and not approved
goldens. Cross-GPU screenshot byte equality is not an acceptance criterion.
Motion/contact-specific sequences, all furniture/hatch hitboxes and actual
approved art integration remain later review; no gameplay, approved art, saves,
published release or worklist changes. Older named project rule documents remain
absent; actual configuration used.
