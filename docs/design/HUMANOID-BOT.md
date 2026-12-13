# Humanoid service robot

User-requested compact starter robot, separate from Pip. It starts seated and damaged
in the upper forward corner of Engine Bay. Click the chassis or open Engine Bay
and choose Humanoid bot.

The repair requires four titanium bars, two servo motors, one control core and
120 seconds of active welding. Servo motors and control cores are crafted at
the physical Advanced Workshop workbench.

| Component | Input | Active work | Power |
| --- | --- | ---: | ---: |
| Servo motor | 2 mechanical parts | 25 s | 35 W |
| Control core | 3 copper bars | 40 s | 30 W |

Cargo and Workshop must be restored. Existing restoration reservations, physical
collection, carrying, welding effects, graphical cost, queue controls and Robotics
XP are reused. An uncollected order can be cancelled. Materials cannot be reclaimed
after collection. All required materials are reserved together. Callum carries
each material type from Cargo to the chassis before welding starts. Save/load
preserves delivered parts, the current load, remaining reservations and work.
An order that has delivered a part can be paused but cannot refund those parts.

Orders already queued under the original three-titanium price keep that price
and their existing work. Completed robots stay repaired. Earlier saves with an
unrepaired robot use the new bill of materials for their next repair order.

Once repaired, it occupies one existing Processor slot as a repairBot. Pip keeps
its own haulBot request. Without a free slot, the humanoid stays on standby. With
a slot, it inspects the engine systems and walks to a reachable damaged smelter
to perform its existing eight-second repair. Callum yields that maintenance job
while the robot can take it. The existing shared repair progress survives reloads.
Automated maintenance grants 10% Mechanics XP for actual work.

Earlier compact saves acquire the seated damaged robot without resetting other
progress. Completed repair, actor movement, inspection state and processor request
survive checkpoints. Starting a new expedition restores the damaged chassis.
Legacy bridge editions do not receive this compact robot.

## Walking test

Open `starter-deck.html?humanoidPreview=1` or choose **Settings → Test controls →
Humanoid walking test**. The separate in-memory scene starts with the humanoid
online and zooms into Engine Bay. It does not load or write the normal checkpoint.
Returning to the ordinary URL resumes the saved expedition.

## Artwork

New runtime asset produced using the built-in imagegen tool. The requested design
is an original ivory-and-charcoal humanoid with a black glass visor, loosely
inspired by Optimus. It is not an official Tesla character. Pip and the approved
human sheets remain byte-identical.

- Source sheet: [humanoid-v1.png](../../src/assets/robots/humanoid-v1.png), 1774 by 887 RGBA.
- Four standing views and four seated damaged views on a transparent background.
- Source rectangles: [humanoidAtlas.ts](../../src/content/humanoidAtlas.ts).
- Runtime frames share a 32 by 36 canvas and foot anchor (16, 36). Source crops
  are drawn once at nearest-neighbour scale; standing height is 34 pixels.
- Walking moves the two leg regions independently on the native grid. Existing
  welding effects provide the service tool, light and sparks.
- Full generation prompt: [humanoid-v1-prompt.txt](humanoid-v1-prompt.txt).

Acceptance covers the advanced-metal gate, single reservation and consumption,
carried and partial-weld reloads, one-time activation, separate processor custody,
physical smelter maintenance, automated XP, old-save defaults, invalid-state
rejection, source transparency and crop bounds. Browser acceptance also checks
chassis selection, visual costs, repair progress and both desktop/mobile layouts.
