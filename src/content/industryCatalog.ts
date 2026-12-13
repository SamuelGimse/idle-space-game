import {
  default as systems,
} from '../../docs/design/Idle_Space_Ship_Systems_v0.2.json' with { type: 'json' };
import type {
  MaterialAmount,
  MaterialId,
} from './materials.ts';
import {
  materialNames,
} from './materials.ts';
import type {
  Recipe,
} from './recipes.ts';

export const originalCatalog = systems.catalog;
const aliases: Readonly<Record<string, MaterialId>> = {
  'Iron Ingot': 'ironBar',
  'Copper Ingot': 'copperBar',
  'Wreck Scrap': 'scrap',
};
export function catalogMaterial(name: string): MaterialId | undefined {
  return (
    aliases[name] ??
    (Object.keys(materialNames) as MaterialId[]).find(
      (id) => materialNames[id].toLowerCase() === name.toLowerCase(),
    )
  );
}
export function catalogInputs(
  inputs: Readonly<Record<string, number | undefined>>,
): readonly MaterialAmount[] {
  return Object.entries(inputs).map(([name, quantity]) => {
    const material = catalogMaterial(name);
    if (!material || !quantity) throw new Error('Unknown catalogue material: ' + name);
    return { material, quantity };
  });
}

const discoveryHints: Readonly<Record<string, string>> = {
  T00: 'Existing ship systems',
  T01: 'Restore Workshop or complete the first room',
  T02: 'Recover wreck scrap',
  T03: 'Read a solar panel nameplate',
  T04: 'Complete a material delivery',
  T05: 'Complete a robot delivery',
  T06: 'Recover water ice',
  T07: 'Establish a planetary orbit',
  T08: 'Recover titanium ore',
  T09: 'Recover water ice',
  T10: 'Collect cloud gas',
  T11: 'Salvage a wreck',
  T12: 'Commission a robot',
  T13: 'Complete two different experiments',
  T14: 'Queue an order missing a known material',
  T15: 'Survey a layered planet in orbit',
  T16: 'Recover a core mineral sample',
  T17: 'Survey a star',
  T18: 'Fill a plasma tank',
  T19: 'Install two different tools',
  T20: 'Recover a robot with original memory',
  T21: 'Record a wreck thermal pattern',
  T22: 'Recover prism dust',
  T23: 'Decode two separate pulse sources',
  T24: 'Recover a Legendary or rarer original',
  T25: 'Chart a route between two targets',
  T26: 'Decode a home signal',
  T27: 'Register an automatic safety stop',
  T28: 'Record an ancient solar collector',
};
export const technologies = originalCatalog.tech.map((tech) => ({
  ...tech,
  trigger: discoveryHints[tech.id] ?? tech.name,
  unlocks: [
    ...new Set(
      originalCatalog.recipes
        .filter((recipe) => recipe.tech === tech.name)
        .map((recipe) => recipe.output),
    ),
  ],
  inputs: catalogInputs(tech.inputs),
  requires: tech.requires.map((name) => {
    const dependency = originalCatalog.tech.find((entry) => entry.name === name);
    if (!dependency) throw new Error('Unknown technology prerequisite');
    return dependency.id;
  }),
}));

export type IndustryRecipeId =
  | `R${number}`
  | `T${number}`
  | `U${number}`
  | `X${number}`
  | `E${number}`
  | `Z${number}`
  | `F${number}`;
const stations: Readonly<Record<string, Recipe['stationId']>> = {
  Furnace: 'furnace',
  'Furnace II': 'furnace',
  'Furnace III': 'furnace',
  Workbench: 'craftBench',
  Fabricator: 'makerBench',
  Recycler: 'makerBench',
  Refinery: 'makerBench',
  'Robot Bay': 'bayRobotDock',
  'Build Site': 'craftBench',
};
export const industryRecipes: readonly Recipe[] = originalCatalog.recipes.map((entry) => {
  const inputs = catalogInputs(entry.inputs);
  const material = catalogMaterial(entry.output);
  const technology = technologies.find((tech) => tech.name === entry.tech)?.id;
  if (!technology || !inputs[0]) throw new Error('Invalid catalogue recipe');
  return {
    id: entry.id,
    label: entry.output,
    stationId: stations[entry.station] ?? 'craftBench',
    machine: entry.station,
    technology,
    input: inputs[0],
    inputs,
    durationSeconds: entry.seconds,
    // The original catalogue uses P; current equipment uses watts (1 P = 15 W).
    powerWatts: entry.power * 15,
    autonomous:
      entry.station.startsWith('Furnace') ||
      entry.station === 'Refinery' ||
      entry.station === 'Recycler',
    output: material ? { material, quantity: entry.amount } : null,
    ...(material ? {} : { installs: entry.output }),
  };
});

export const industryUpgrades = systems.tracks.flatMap((track) =>
  track.levels
    .filter((level) => level.recipe.startsWith('U'))
    .map((level) => ({ ...level, track: track.id, id: level.recipe })));

export const researchRecipes: readonly Recipe[] = technologies
  .filter((entry) => entry.id !== 'T00')
  .map((entry) => ({
    id: entry.id,
    label: 'Research ' + entry.name,
    stationId: 'labBench',
    machine: 'Research Lab',
    input: entry.inputs[0] ?? { material: 'ironOre', quantity: 0 },
    inputs: entry.inputs,
    technology: entry.id,
    durationSeconds: Math.max(1, entry.seconds),
    powerWatts: 45,
    output: null,
    installs: entry.id,
  }));

export const upgradeRecipes: readonly Recipe[] = industryUpgrades.map((entry) => {
  const inputs = catalogInputs(entry.parts);
  if (!inputs[0]) throw new Error('Invalid upgrade');
  return {
    id: entry.id,
    label: entry.name,
    stationId: 'craftBench',
    machine: 'Build Site',
    technology: entry.tech,
    input: inputs[0],
    inputs,
    durationSeconds: entry.time,
    powerWatts: 0,
    output: null,
    installs: entry.id,
  };
});

export const extractionFamilies = [
  ['Scrap Mining Cannon', 'T00', 1, 8, 60],
  ['Light Mining Turret', 'T01', 0.6, 6, 45],
  ['Heavy Mining Cannon', 'T08', 2, 24, 120],
  ['Precision Mining Laser', 'T06', 1, 14, 75],
  ['Pulse Mining Laser', 'T08', 1.5, 30, 150],
  ['Mining Rig', 'T07', 1, 10, 75],
  ['Deep Rig', 'T15', 1.5, 20, 105],
  ['Salvage Cutter', 'T02', 1, 10, 30],
  ['Gas Scoop', 'T09', 1, 4, 60],
  ['Star Collector', 'T17', 1, 4, 120],
  ['Magnetic Collector', 'T00', 1, 4, 30],
  ['Precision Collector', 'T22', 1, 6, 45],
  ['Mining/Survey Probe', 'T07', 1, 6, 60],
  ['Mining/Salvage Drone', 'T11', 1, 4, 30],
] as const;

export const extractionRecipes: readonly Recipe[] = extractionFamilies.map(
  ([name, technology], index) => ({
    id: `X${index + 1}`,
    label: name,
    stationId: 'craftBench',
    machine: 'Build Site',
    technology,
    input: { material: 'ironBar', quantity: 2 },
    inputs: [
      { material: 'ironBar', quantity: 2 },
      { material: 'copperBar', quantity: 1 },
      ...(index > 1 ? [{ material: 'circuit' as const, quantity: 1 }] : []),
    ],
    durationSeconds: 40 + index * 5,
    powerWatts: 0,
    output: null,
    installs: name,
  }),
);

export const extractionOutputRecipes: readonly Recipe[] = (
  [
    'waterIce',
    'titaniumOre',
    'coreMineral',
    'prismDust',
    'ironOre',
    'copperOre',
    'silicates',
  ] as const
).map((material, index) => ({
  id: `E${index + 1}`,
  label: 'Unload ' + materialNames[material],
  machine: 'Extraction',
  stationId: 'makerBench',
  input: { material, quantity: 0 },
  inputs: [],
  durationSeconds: 1,
  powerWatts: 0,
  output: { material, quantity: 1 },
}));

export const serviceRecipes: readonly Recipe[] = [
  {
    id: 'Z9',
    label: 'Analyze original find',
    machine: 'Research Lab',
    stationId: 'labBench',
    input: { material: 'circuit', quantity: 1 },
    durationSeconds: 30,
    powerWatts: 30,
    output: null,
    installs: 'analysis',
  },
  {
    id: 'Z8',
    label: 'Load reactor cell',
    machine: 'Fission Plant',
    stationId: 'craftBench',
    input: { material: 'reactorCell', quantity: 1 },
    durationSeconds: 1,
    powerWatts: 0,
    output: null,
    installs: 'refuel',
  },
  {
    id: 'Z5',
    label: 'Calibrate robot',
    machine: 'Robot Bay',
    stationId: 'bayRobotDock',
    input: { material: 'serviceKit', quantity: 1 },
    durationSeconds: 30,
    powerWatts: 30,
    output: null,
    installs: 'calibration',
  },
  {
    id: 'Z6',
    label: 'Relocate machine',
    machine: 'Service',
    stationId: 'craftBench',
    input: { material: 'serviceKit', quantity: 1 },
    durationSeconds: 20,
    powerWatts: 0,
    output: null,
    installs: 'relocation',
  },
  {
    id: 'Z7',
    label: 'Survey geological layers',
    machine: 'Ship Scanner',
    stationId: 'pilotSeat',
    input: { material: 'circuit', quantity: 1 },
    durationSeconds: 20,
    powerWatts: 45,
    output: null,
    installs: 'survey',
  },
  {
    id: 'Z4',
    label: 'Refit extraction mount',
    machine: 'Service',
    stationId: 'craftBench',
    input: { material: 'frame', quantity: 1 },
    inputs: [
      { material: 'frame', quantity: 1 },
      { material: 'circuit', quantity: 1 },
      { material: 'serviceKit', quantity: 1 },
    ],
    durationSeconds: 40,
    powerWatts: 0,
    output: null,
    installs: 'refit-mount',
  },
  {
    id: 'Z1',
    label: 'Repair machine',
    machine: 'Service',
    stationId: 'craftBench',
    input: { material: 'serviceKit', quantity: 1 },
    durationSeconds: 20,
    powerWatts: 0,
    output: null,
    installs: 'repair',
  },
  {
    id: 'Z2',
    label: 'Restore original find',
    machine: 'Workbench',
    stationId: 'craftBench',
    input: { material: 'serviceKit', quantity: 1 },
    inputs: [
      { material: 'serviceKit', quantity: 1 },
      { material: 'circuit', quantity: 1 },
    ],
    durationSeconds: 30,
    powerWatts: 0,
    output: null,
    installs: 'restore-find',
  },
  {
    id: 'Z3',
    label: 'Upgrade original find',
    machine: 'Workbench',
    stationId: 'craftBench',
    input: { material: 'frame', quantity: 1 },
    inputs: [
      { material: 'frame', quantity: 1 },
      { material: 'circuit', quantity: 1 },
    ],
    durationSeconds: 25,
    powerWatts: 0,
    output: null,
    installs: 'upgrade-find',
  },
];

/** Optional room fittings use the same paid, delivered and installed construction jobs. */
export const fixtureRecipes: readonly Recipe[] = [
  ['Survey Drone', 'T11', 2, 2],
  ['Growing Bed', 'T01', 2, 1],
  ['Sofa', 'T01', 2, 0],
  ['Dining Table', 'T01', 2, 0],
  ['Shower', 'T01', 2, 1],
  ['Telescope', 'T06', 1, 2],
  ['Recovery Bed', 'T01', 2, 1],
  ['Toy Shelf', 'T01', 1, 0],
  ['Family Picture', 'T01', 1, 0],
  ['Coolant Pump', 'T09', 1, 2],
  ['Sheet Press', 'T01', 2, 1],
  ['Rod Machine', 'T01', 2, 1],
  ['Dispatch Hub', 'T05', 1, 2],
  ['Xenobiology Lab', 'T13', 2, 2],
  ['Precision Optics', 'T22', 1, 2],
  ['Airlock Chamber', 'T01', 3, 2],
].map(([kind, technology, iron, copper], index) => ({
  id: `F${index + 1}`,
  label: String(kind),
  machine: 'Build Site',
  stationId: 'craftBench',
  technology: String(technology),
  input: { material: 'ironBar', quantity: Number(iron) },
  inputs: [
    { material: 'ironBar', quantity: Number(iron) },
    ...(copper ? [{ material: 'copperBar' as const, quantity: Number(copper) }] : []),
  ],
  durationSeconds: 30,
  powerWatts: 0,
  output: null,
  installs: String(kind),
}));

const industryRecipeIds: ReadonlySet<string> = new Set(
  [
    ...industryRecipes,
    ...researchRecipes,
    ...upgradeRecipes,
    ...extractionRecipes,
    ...extractionOutputRecipes,
    ...serviceRecipes,
    ...fixtureRecipes,
  ].map((recipe) => recipe.id),
);
export function isIndustryRecipe(id: string): id is IndustryRecipeId {
  return industryRecipeIds.has(id);
}
