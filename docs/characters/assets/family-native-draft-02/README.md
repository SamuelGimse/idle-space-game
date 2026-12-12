# Family native draft 02 — issue #19

**Draft only. No runtime integration or user art approval.** This is an incremental pack
from the preserved draft 01 body cels and independent props, not a replacement for the
original approved walk atlas. Callum remains the sole playable human; Ellie is three
and never receives industrial orders.

## Review files

- [1× native](preview-1x.png), [2×](preview-2x.png), [4×](preview-4x.png): identical
  ordered contact-sheet cells at integer nearest-neighbor scales.
- [Body atlas](body-draft.png), [foreground grip atlas](foreground-draft.png),
  [separate props](props-draft.png), [manifest](manifest.json).
- [Structural verification](validation.json).

The pack adds 40 clips and 108 native cels: south/north sitDown,
standUp, seatedIdle, bite, sip, waterPlant, harvest and carryWalk, and side lieDown/wake
for both actors. New props include plates, watering cans, separate pillow/quilt and Bun.
The original front/back heads and native walk cels are the source; seated and reaching
poses and transitional body positions are composite proposals, not newly approved
hand-drawn master poses. The 32/13 px height convention is unchanged.

The visual track is simulation-independent: no animation may grant food, inventory,
work completion or bonuses. Clips reuse stable actor.action.direction naming; durations
are proposals; carry gait remains distance-driven in the actual renderer.
Body, foreground mask, prop and furniture layers are separate. Contact points are
local integer pixels; transition frames list their own anchors. The preview uses
**mock** seat and bed rectangles, not actual furniture geometry.

## Reproduce preview layout

Use manifest.previewLayouts to place each named cel at x/y, scale every pixel by the
specified integer, with no interpolation. Draw mock seat at local (6, anchorY − 1)
size 12×4, mock bed at (2, 22) size 20×9. Draw behind props aligned by at − prop.anchor,
then body, front props, and matching foreground grip rectangle. The teal point marks
the proposed contact. Ordered cell placement is recorded for all three scales.
Native transparent cell rectangles in the manifest exclude the one-pixel gutters.
The two standalone mock foreground props are only references for furniture review.

## Remaining review

Inspect proportions, poses, grips, actual seat/bed contact and occlusion, timing,
sleep transitions, and both character directions. These native composites need
visual review; pajamas and bespoke joint gestures remain unfinished. TV, PC and
window activity remain subsequent scope. No art or published release was modified.
Actual project configurations were read; original named rule files are absent.
No local Node 24 checkout or actual renderer review was available. Only asset
files were added, with structural checks executed during generation.
