# Workshop crafting

Workshop restoration remains the Build PC unlock. Both crafting stations are installed with the room. The Workbench occupies two floor cells near the north wall; the existing Fabricator remains in its original position.

| Recipe | Input | Output | Active work | Electrical demand |
| --- | --- | --- | ---: | ---: |
| Workbench | 1 iron bar | 1 metal plate | 8 s | 0 W |
| Fabricator | 1 iron bar | 1 mechanical part | 16 s | 20 W |

Both recipes require Callum's physical active work. The manual workbench can operate without electricity. The fabricator reserves 20 W while its unpaused loaded production order is active. Furnace and existing prototype extraction demand take precedence; Workshop allocation is deducted before physical mining and food. If insufficient power is available, the job retains its input and progress, Callum can perform other work, and crafting resumes after power returns. Pip or Callum transports the reserved input and finished output using the existing production transport dispatcher. The storage ledger is credited only when the finished component arrives. All recipes share one in-flight production slot; the existing queue capacity and pause/cancellation rules apply.

In the modular layout, Build PC authorizes all equipment upgrades. Work PC administers orders and links to Build PC; equipment menus provide readouts and links, not direct upgrade commands. The current prototype computer/radar/collector upgrades remain immediate rather than introducing a competing physical upgrade scheduler. They consume one delivered mechanical part (Work PC) or one delivered metal plate (radar or prototype collector) from the shared reservation ledger. Physical cannon/collector upgrades retain their existing costs and transport/work model, but are ordered at Build PC after Workshop restoration. Legacy remains unchanged. These costs, work times and power levels are initial balance choices, not final economics.

No component is required for initial room restoration. Existing restoration costs and building recipes are unchanged. Components count toward temporary storage capacity. Optional component stock fields default to zero; existing save IDs and stage names remain compatible. New 16-pixel component assets use the existing palette and renderer; no approved master art is replaced.

No separate crafting inventory, route scheduler, or reservation ledger is introduced.
