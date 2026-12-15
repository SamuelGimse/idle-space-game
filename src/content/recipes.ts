import type {
  MaterialId,
} from '../sim/inventory.ts';
import {
  equipmentUpgradeCost,
  type StationEquipmentId,
} from './equipmentProgression.ts';
import {
  upgradedKinds,
} from './equipmentReplacements.ts';
import {
  extractionOutputRecipes,
  extractionRecipes,
  fixtureRecipes,
  type IndustryRecipeId,
  industryRecipes,
  researchRecipes,
  serviceRecipes,
  upgradeRecipes,
} from './industryCatalog.ts';
import type {
  MaterialAmount,
} from './materials.ts';

export type Recipe = {
  readonly id: string;
  readonly stationId:
    | 'furnace'
    | 'craftBench'
    | 'makerBench'
    | 'sheetPress'
    | 'rodMachine'
    | 'advancedWorkbench'
    | 'bayRobotDock'
    | 'desk'
    | 'pilotSeat'
    | 'collectorIntake'
    | 'garden'
    | 'reactor'
    | 'warpFuelTank'
    | 'probeCradle'
    | 'labBench'
    | `module-machine:${string}`
    | `machine:${string}`;
  readonly label: string;
  readonly inputs?: readonly MaterialAmount[];
  readonly machine?: string;
  readonly technology?: string;
  readonly autonomous?: boolean;
  readonly installs?: string;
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

export const smeltingRecipes = [
  { ...smeltIron, level: 1 },
  {
    ...smeltIron,
    id: 'reclaimScrap',
    label: 'Reclaim scrap',
    level: 1,
    durationSeconds: 14,
    input: { material: 'scrap', quantity: 2 },
  },
  {
    ...smeltIron,
    id: 'smeltCopper',
    label: 'Smelt copper',
    level: 10,
    durationSeconds: 15,
    input: { material: 'copperOre', quantity: 1 },
    output: { material: 'copperBar', quantity: 1 },
  },
  {
    ...smeltIron,
    id: 'smeltTitanium',
    label: 'Smelt titanium',
    level: 20,
    durationSeconds: 20,
    input: { material: 'titaniumOre', quantity: 1 },
    output: { material: 'titaniumBar', quantity: 1 },
  },
] as const satisfies readonly (Recipe & { readonly level: number })[];

export type SmeltingRecipeId = (typeof smeltingRecipes)[number]['id'];
export type FurnaceRecipeId = SmeltingRecipeId | 'R06';

export const automaticSmeltingRecipes = smeltingRecipes.filter(
  (recipe) => recipe.id !== 'reclaimScrap',
);
type AutomaticSmeltingRecipeId = (typeof automaticSmeltingRecipes)[number]['id'];
export type AutomaticSmeltingMaterial = 'auto' | AutomaticSmeltingRecipeId;

export function isAutomaticSmeltingRecipe(id: string): id is AutomaticSmeltingRecipeId {
  return automaticSmeltingRecipes.some((recipe) => recipe.id === id);
}

export function isSmeltingRecipe(id: RecipeId): id is SmeltingRecipeId {
  return smeltingRecipes.some((recipe) => recipe.id === id);
}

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
    ...craftRecipes[0],
    id: 'salvagePlate',
    label: 'Recover metal plate from scrap',
    durationSeconds: 12,
    input: { material: 'scrap', quantity: 2 },
  },
  {
    ...craftRecipes[1],
    id: 'salvagePart',
    label: 'Recover mechanical part from scrap',
    durationSeconds: 20,
    input: { material: 'scrap', quantity: 2 },
  },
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
  {
    id: 'craftServoMotor',
    stationId: 'advancedWorkbench',
    label: 'Assemble servo motor',
    durationSeconds: 25,
    powerWatts: 35,
    input: { material: 'mechanicalPart', quantity: 2 },
    output: { material: 'servoMotor', quantity: 1 },
  },
  {
    id: 'craftControlCore',
    stationId: 'advancedWorkbench',
    label: 'Assemble control core',
    durationSeconds: 40,
    powerWatts: 30,
    input: { material: 'copperBar', quantity: 3 },
    output: { material: 'controlCore', quantity: 1 },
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
  processor: {
    id: 'installBasicProcessor',
    stationId: 'bayRobotDock',
    label: 'Install basic processor',
    durationSeconds: 25,
    powerWatts: 0,
    input: { material: 'mechanicalPart', quantity: 1 },
    output: null,
  },
  builderTool: {
    id: 'installPipBuilderTool',
    stationId: 'bayRobotDock',
    label: 'Install Pip builder tool',
    durationSeconds: 30,
    powerWatts: 0,
    input: { material: 'metalRod', quantity: 1 },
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
  electricDrive: {
    id: 'installElectricDrive',
    stationId: 'reactor',
    label: 'Install auxiliary electric drive',
    durationSeconds: 50,
    powerWatts: 0,
    input: { material: 'ironBar', quantity: 3 },
    output: null,
  },
  boostDrive: {
    id: 'installBoostDrive',
    stationId: 'reactor',
    label: 'Refit auxiliary drive for boost',
    durationSeconds: 70,
    powerWatts: 0,
    input: { material: 'mechanicalPart', quantity: 2 },
    output: null,
  },
  driveTank: {
    id: 'installDriveTank',
    stationId: 'warpFuelTank',
    label: 'Install basic drive tank',
    durationSeconds: 25,
    powerWatts: 0,
    input: { material: 'metalPlate', quantity: 2 },
    output: null,
  },
  drivePipe: {
    id: 'installDrivePipe',
    stationId: 'reactor',
    label: 'Install basic fuel pipe',
    durationSeconds: 20,
    powerWatts: 0,
    input: { material: 'ironBar', quantity: 2 },
    output: null,
  },
  basicFuel: {
    id: 'refineBasicFuel',
    stationId: 'warpFuelTank',
    label: 'Refine basic drive fuel',
    durationSeconds: 12,
    powerWatts: 20,
    input: { material: 'ironOre', quantity: 1 },
    output: null,
  },
} as const satisfies Record<string, Recipe>;

export const equipmentRecipes = {
  smelter: {
    id: 'upgradeSmelter',
    stationId: 'furnace',
    label: 'Upgrade smelter',
  },
  greenhouse: {
    id: 'upgradeGreenhouse',
    stationId: 'garden',
    label: 'Upgrade greenhouse',
  },
  workshop: {
    id: 'upgradeWorkshop',
    stationId: 'craftBench',
    label: 'Upgrade workshop',
  },
  probe: {
    id: 'upgradeProbe',
    stationId: 'probeCradle',
    label: 'Upgrade mining probe',
  },
} as const satisfies Record<StationEquipmentId, Pick<Recipe, 'id' | 'stationId' | 'label'>>;

export type EquipmentRecipeId = (typeof equipmentRecipes)[StationEquipmentId]['id'];

export function equipmentForRecipe(id: RecipeId): StationEquipmentId | undefined {
  return (Object.keys(equipmentRecipes) as StationEquipmentId[]).find(
    (key) => equipmentRecipes[key].id === id,
  );
}

export function equipmentRecipe(kind: StationEquipmentId, level: number): Recipe {
  const { material, quantity, seconds } = equipmentUpgradeCost(level);
  return {
    ...equipmentRecipes[kind],
    input: { material, quantity },
    durationSeconds: seconds,
    powerWatts: 0,
    output: null,
  };
}

export type CraftRecipeId = CraftRecipe['id'];
export type InstallationKind = keyof typeof installationRecipes;
export type InstallationRecipeId = (typeof installationRecipes)[InstallationKind]['id'];
export type RecipeId =
  SmeltingRecipeId | CraftRecipeId | InstallationRecipeId | EquipmentRecipeId | IndustryRecipeId;

export const recipes: readonly Recipe[] = [
  ...industryRecipes,
  ...researchRecipes,
  ...serviceRecipes,
  ...fixtureRecipes,
  ...upgradeRecipes,
  ...extractionRecipes,
  ...extractionOutputRecipes,
  ...smeltingRecipes,
  ...craftRecipes,
  ...starterCraftRecipes,
  ...Object.values(installationRecipes),
];

export function isInstallationRecipe(id: RecipeId): boolean {
  return (
    recipes.some((recipe) => recipe.id === id && recipe.output === null) ||
    !!equipmentForRecipe(id) ||
    Object.values(installationRecipes).some((recipe) => recipe.id === id)
  );
}

/** Purchased equipment improvements, excluding construction, research and fuel. */
export function isUpgradeRecipe(id: RecipeId): boolean {
  return (
    !!equipmentForRecipe(id) ||
    Object.values(installationRecipes).some(
      (recipe) => recipe.id === id && id !== 'refineBasicFuel',
    ) ||
    upgradeRecipes.some((recipe) => recipe.id === id) ||
    !!upgradedKinds[recipeFor(id).installs ?? ''] ||
    id === 'Z3' ||
    id === 'Z4'
  );
}

export function isRecipeId(id: string): id is RecipeId {
  return (
    recipes.some((recipe) => recipe.id === id) ||
    Object.values(equipmentRecipes).some((recipe) => recipe.id === id)
  );
}

export function recipeFor(id: RecipeId): Recipe {
  const equipment = equipmentForRecipe(id);
  if (equipment) return equipmentRecipe(equipment, 2);
  const recipe = recipes.find((entry) => entry.id === id);
  if (!recipe) throw new Error('Unknown production recipe');
  return recipe;
}

export function recipeInputs(recipe: Recipe): readonly MaterialAmount[] {
  return recipe.inputs ?? (recipe.input.quantity > 0 ? [recipe.input] : []);
}
export function isAutonomousRecipe(id: RecipeId): boolean {
  return isSmeltingRecipe(id) || recipeFor(id).autonomous === true;
}

/** Furnace recipe families include the original catalogue as well as saved prototype jobs. */
export function isFurnaceRecipe(id: RecipeId): boolean {
  return isSmeltingRecipe(id) || recipeFor(id).machine?.startsWith('Furnace') === true;
}
