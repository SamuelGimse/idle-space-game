# Workshop crafting

Workshop restoration remains the Build PC unlock. Both crafting stations are installed with the room. The Workbench occupies two floor cells near the north wall; the existing Fabricator remains in its original position.

| Recipe | Input | Output | Active work | Electrical demand |
| --- | --- | --- | ---: | ---: |
| Workbench | 1 iron bar | 1 metal plate | 8 s | 0 W |
| Fabricator | 1 iron bar | 1 mechanical part | 16 s | 20 W |

Both recipes require Callum's physical active work. The manual workbench can operate without electricity. The fabricator reserves 20 W while its unpaused loaded production order is active. Furnace and existing prototype extraction demand take precedence; Workshop allocation is deducted before physical mining and food. If insufficient power is available, the job retains its input and progress, Callum can perform other work, and crafting resumes after power returns. Pip or Callum transports the reserved input and finished output using the existing production transport dispatcher. The storage ledger is credited only when the finished component arrives. All recipes share one in-flight production slot; the existing queue capacity and pause/cancellation rules apply.

In the modular layout, Build PC authorizes all equipment upgrades. Work PC administers orders and links to Build PC; equipment menus provide readouts and links, not direct upgrade commands. Computer, radar and prototype collector upgrades use the same production reservation, transport, capacity and Callum station-work scheduler. An installation consumes its component in place; no output or return shipment is created. A level increases only after Callum completes the work at the target. Each equipment type permits one pending installation, can be safely cancelled before material pickup, and can be paused once delivered. Progress, reservations and component custody survive save/load. Earlier bridge-v2 saves retain already-installed levels.

| Installation | Component | Work point | Active work | Power |
| --- | --- | --- | ---: | ---: |
| Work PC | 1 mechanical part | Work PC desk | 12 s | 0 W |
| Radar | 1 metal plate | Pilot console | 16 s | 0 W |
| Prototype collector | 1 metal plate | Collection receiver | 18 s | 0 W |

These are manual fitting operations; existing electrical systems are not expanded. Physical cannon/collector upgrades retain their existing costs and transport/work model, but are ordered at Build PC after Workshop restoration. Legacy remains unchanged. These costs, work times and power levels are initial balance choices, not final economics.

No component is required for initial room restoration. Existing restoration costs and building recipes are unchanged. Components count toward temporary storage capacity. Optional component stock fields default to zero; existing save IDs and stage names remain compatible. New 16-pixel component assets use the existing palette and renderer; no approved master art is replaced.

No separate crafting inventory, route scheduler, or reservation ledger is introduced.

## Available-material Auto

The compact furnace and each installed crafting/processing machine with Auto now
offer **Auto → Available** beside the existing fixed-product choices and Off.
Enabling Auto in the furnace starts in this mode. It selects a compatible,
researched recipe only when all inputs are available and its connected fluid
feed/output storage can accept the batch. It rotates through eligible recipes
after each scheduled batch, so a continuous iron supply does not starve copper.
The mode and last selected recipe survive portable saves.

This uses ordinary machine background orders, reservations, physical transport,
active crafting and power. One machine holds at most one pending batch. Manual
work takes priority; Off releases an uncollected reservation while already carried
or loaded material completes through the existing custody rules. Automation does
not unlock research, add storage or create free inputs. Legacy smelting aliases
remain loadable; the new selector uses the catalogue's researched furnace recipes.

## Advanced robot parts

The Advanced Workshop's existing workbench can assemble a servo motor from two
mechanical parts (25 s, 35 W) or a control core from three copper bars (40 s, 30 W).
These use the ordinary production queue, power allocation, physical input/output
transport and save state. Batch size accounts for the input quantity per item.

The humanoid repair in Engine Bay consumes four titanium bars, two servos and
one core. Each reserved material is delivered before welding. The repair core
is a component; the Robot Bay Processor still provides the shared robot slots.
