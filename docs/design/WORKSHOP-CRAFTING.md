# Workshop crafting (prototype balance)

Workshop restoration remains the Build PC unlock. Both crafting stations are installed with the room. The Workbench occupies two floor cells near the north wall; the existing Fabricator remains in its original position.

| Recipe | Input | Output | Active work |
| --- | --- | --- | ---: |
| Workbench | 1 iron bar | 1 metal plate | 8 s |
| Fabricator | 1 iron bar | 1 mechanical part | 16 s |

These are initial balancing choices, not approved final economics. Both recipes require Callum's physical active work. No additional electricity cost is introduced yet. Pip or Callum transports the reserved input and finished output using the existing production transport dispatcher. The storage ledger is credited only when the finished component arrives. All recipes share one in-flight production slot, so simultaneous autonomous production is deliberately not introduced.

Crafting is requested at Workshop; Work PC manages queued production. Existing restoration costs, unlock requirements and building recipes are unchanged. Components are not required for any initial unlock, and are included in temporary storage capacity. New optional material stock fields default to zero; old production IDs and stage names remain compatible. The workbench graphic and reused inventory icons are provisional pixel art.

No separate crafting inventory, route scheduler, or reservation ledger is introduced.
