# Family native draft 01 — issue #4

**Status: draft, visual review required. Not integrated or approved.**

This package is a bounded first review pass for 42e, not a release and not a new
worklist. Callum remains the only playable human. Ellie is three years old and
never receives industrial orders.

## Files

| File | Purpose |
| --- | --- |
| `callum-source.png`, `ellie-source.png` | Separate editable native body sheets; 24 × 32 cells with one transparent pixel of padding |
| `runtime-draft.png` | Exact native repack of the body sheets; not an approved runtime asset |
| `props-draft.png` | Independent plate, food, cups, watering cans, toy and book; smaller variants for Ellie |
| `manifest.json` | Source and runtime rectangles, clip IDs, durations, direction, contact anchors, attachments, family track proposals |
| `preview.png`, `preview-west.png` | East/west motion contact sheets at 2×; each activity is two rows (Callum then Ellie), left to right in timeline order |
| `family-preview.png` | Six two-actor visual-track previews at 0%, 48% and 86% of a shared proposed cycle |
| `validation.json` | Actual raster/metadata structural checks and explicitly unrun checks |

Open the preview PNGs at integer zoom. No furniture is baked into the actor
or prop sprites. The previews are not themselves runtime textures.

## Source precedence and mapping

The originals `../walk-approved.png` and `../sprites.json` are unchanged;
their exact Git blob hashes are recorded in the manifest. The approved source
has 160 × 240 cells, four original cardinal directions and eight gait frames.
The native derivative is new draft art, not a replacement for approved
walking. Do not import the rejected v4 atlas. Native art uses fixed per-actor
nearest-neighbor scales (Callum 32/212, Ellie 13/172), alpha threshold 128,
and a fixed (12, 32) standing pivot. The 13 px Ellie target is from the
current family design; small facial details are inevitably reduced.
Review native and actual game zoom before accepting the smaller scale.

| Source | First review use |
| --- | --- |
| P0 | sitDown, standUp and single seatedIdle hold |
| P1 | drink/reachAndReceive; seated bite, sip and carryWalk composites with separate held props |
| P2 | tendPlant; waterPlant and harvest poses with separate prop motion |
| P3 | liftReady/reachForDad; harvest receiving gesture; real child lifting not authored |
| P4 | Callum operateMachine and Ellie toyRepair; playToy motion uses low reach, never an industrial order |
| New | Curled sleeping body with original head and two subtle breathing poses; seated reading composite |

The native sheet is derived from the actual preserved high-resolution drawings
with crops, nearest-neighbor sampling, torso/leg composites, and new manually
specified native pixels for sleep and props. Native source cels are deduplicated;
all frame references retain their timing. No additional independent high-res
master exists for these composite poses. The source PNGs are the editable
native raster masters. The older high-resolution source remains in place.

## Contacts and animation contract

- Standing and moving: (12, 32). The native walk preview duration is not a speed
  contract; preserve the original distance-based gait phase in the actual renderer.
- Sitting: local proposed pelvis contact in the manifest, distinct from feet.
  The seat position belongs to the model. Do not teleport or shift collision
  geometry to align a sprite. Confirm entry/exit contact and each seat model.
- Sleeping: proposed bed contact (12, 27). Head and curled body remain separate
  from mattress, pillow, Bun and quilt. Correct outfit and lieDown/wake art remain open.
- Attachments: coordinates inside the actor cel, in integer native pixels.
  Prop anchors are local to the prop cel. Foreground items require a later
  grip/occlusion review; item ownership and animation progress come from the simulation.
- Family: one shared visual clock, independently reserved actor contact points,
  explicit proposed owner for a shared toy, watering can, tomato or book.
  T01/T02/T10/T11/T12/T18 are pose-track drafts, not fully choreographed physical
  interactions. No sprite cue can award food, change inventory, complete work
  or grant a bonus. Interruption and resumption remain the simulation's responsibility.

## Review and remaining acceptance

1. Approve or revise face/hair/body proportions at 1×, 2× and 4×, including the
   contrast between the original high-resolution walk and native export.
2. Inspect the actual standing/sitting contacts and prop grips in both side
   directions. The original poses have asymmetry; mirrored prop positions are
   proposals. SeatedIdle is one hold, not a finished breathing animation.
3. Complete front/back activity art, lieDown/wake transitions, pajamas/Bun,
   grip and furniture foreground masks, and bespoke joint gestures. TV,
   gaming at the fixed PC, window/step activities and remaining events follow.
4. Developer may integrate only after user art approval and actual game
   contact/route/occlusion checks. Do not change simulation rules or published
   42d/42e builds in this asset task.

See [issue #4](https://github.com/SamuelGimse/idle-space-game/issues/4),
[family design](../../Ellie-and-Callum.md) and [state register](../../CHARACTER-STATES.md).

## Check limitations

The actual `eslint.config.mjs`, `.prettierrc.json`, `package.json`,
`tsconfig.json` and `.editorconfig` were read. The older named
`.eslintrc.cjs`, `.prettierrc.cjs`, `jsRules.md`, `vueRules.md`,
`sqlRules.md` and `O365DataObject.md` are absent from the checked main tree.
Only PNG/JSON/Markdown assets are added. The isolated execution environment
does not have the repository checkout or Node 24 dependencies. Full npm
verification and real renderer/browser review were not run.
