import type {
  MaterialId,
} from '../sim/inventory.ts';

export type Recipe = {
  readonly id: string;
  readonly stationId:
    | 'furnace'
    | 'craftBench'
    | 'makerBench'
    | 'sheetPress'
    | 'rodMachine'
    | 'advancedWorkbench'
    | 'desk'
    | 'pilotSeat'
    | 'collectorIntake';
  readonly label: string;
  readonly input: { readonly material: MaterialId; readonly quantity: number };
  readonly durationSeconds: number;
  readonly powerWatts: number;
  readonly output: { readonly material: MaterialId; readonly quantity: number } | null;
};

export const smeltIron = {
  id: 'smeltIron',
  stationId: 'furnace',
  label: 'Smelt iron',
  durationSeconds: 12,
  powerWatts: 60,
  input: { material: 'ironOre', quantity: 1 },
  output: { material: 'ironBar', quantity: 1 },
} as const satisfies Recipe;

// Prototype balance: one physical unit in, one physical component out.
export const craftRecipes = [
  {
    id: 'craftPlate',
    stationId: 'craftBench',
    label: 'Craft metal plate',
    durationSeconds: 8,
    powerWatts: 0,
    input: { material: 'ironBar', quantity: 1 },
    output: { material: 'metalPlate', quantity: 1 },
  },
  {
    id: 'craftPart',
    stationId: 'makerBench',
    label: 'Craft mechanical part',
    durationSeconds: 16,
    powerWatts: 20,
    input: { material: 'ironBar', quantity: 1 },
    output: { material: 'mechanicalPart', quantity: 1 },
  },
] as const satisfies readonly Recipe[];

export const starterCraftRecipes = [
  {
    id: 'pressSheet',
    stationId: 'sheetPress',
    label: 'Press sheet metal',
    durationSeconds: 5,
    powerWatts: 20,
    input: { material: 'ironBar', quantity: 1 },
    output: { material: 'metalPlate', quantity: 1 },
  },
  {
    id: 'formRod',
    stationId: 'rodMachine',
    label: 'Form metal rod',
    durationSeconds: 6,
    powerWatts: 24,
    input: { material: 'ironBar', quantity: 1 },
    output: { material: 'metalRod', quantity: 1 },
  },
  {
    id: 'craftAdvancedPart',
    stationId: 'advancedWorkbench',
    label: 'Machine mechanical part',
    durationSeconds: 8,
    powerWatts: 30,
    input: { material: 'metalRod', quantity: 1 },
    output: { material: 'mechanicalPart', quantity: 1 },
  },
] as const satisfies readonly Recipe[];

type CraftRecipe = (typeof craftRecipes | typeof starterCraftRecipes)[number];

export const craftStationNames = {
  craftBench: 'Workbench',
  makerBench: 'Fabricator',
  sheetPress: 'Sheet metal press',
  rodMachine: 'Rod machine',
  advancedWorkbench: 'Advanced workbench',
} as const satisfies Record<CraftRecipe['stationId'], string>;

// Installation consumes the delivered component in place; there is no output shipment.
export const installationRecipes = {
  computer: {
    id: 'installComputer',
    stationId: 'desk',
    label: 'Upgrade Work PC',
    durationSeconds: 12,
    powerWatts: 0,
    input: { material: 'mechanicalPart', quantity: 1 },
    output: null,
  },
  radar: {
    id: 'installRadar',
    stationId: 'pilotSeat',
    label: 'Upgrade radar',
    durationSeconds: 16,
    powerWatts: 0,
    input: { material: 'metalPlate', quantity: 1 },
    output: null,
  },
  collector: {
    id: 'installCollector',
    stationId: 'collectorIntake',
    label: 'Upgrade collector',
    durationSeconds: 18,
    powerWatts: 0,
    input: { material: 'metalPlate', quantity: 1 },
    output: null,
  },
} as const satisfies Record<string, Recipe>;

export type CraftRecipeId = CraftRecipe['id'];
export type InstallationKind = keyof typeof installationRecipes;
export type InstallationRecipeId = (typeof installationRecipes)[InstallationKind]['id'];
export type RecipeId = typeof smeltIron.id | CraftRecipeId | InstallationRecipeId;

const recipes = [
  smeltIron,
  ...craftRecipes,
  ...starterCraftRecipes,
  ...Object.values(installationRecipes),
];

export function isInstallationRecipe(id: RecipeId): id is InstallationRecipeId {
  return Object.values(installationRecipes).some((recipe) => recipe.id === id);
}

export function isRecipeId(id: string): id is RecipeId {
  return recipes.some((recipe) => recipe.id === id);
}

export function recipeFor(id: RecipeId): Recipe {
  const recipe = recipes.find((entry) => entry.id === id);
  if (!recipe) throw new Error('Unknown production recipe');
  return recipe;
}
