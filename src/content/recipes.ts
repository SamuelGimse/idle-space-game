import type {
  MaterialId,
} from '../sim/inventory.ts';

export type Recipe = {
  readonly id: string;
  readonly stationId: 'furnace' | 'craftBench' | 'makerBench';
  readonly label: string;
  readonly input: { readonly material: MaterialId; readonly quantity: number };
  readonly durationSeconds: number;
  readonly powerWatts: number;
  readonly output: { readonly material: MaterialId; readonly quantity: number };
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
// Workbench is manual; fabricator requires 40 W of spare solar power.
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
    powerWatts: 40,
    input: { material: 'ironBar', quantity: 1 },
    output: { material: 'mechanicalPart', quantity: 1 },
  },
] as const satisfies readonly Recipe[];

export type CraftRecipeId = (typeof craftRecipes)[number]['id'];
export type RecipeId = typeof smeltIron.id | CraftRecipeId;

const recipes = [smeltIron, ...craftRecipes];

export function isRecipeId(id: string): id is RecipeId {
  return recipes.some((recipe) => recipe.id === id);
}

export function recipeFor(id: RecipeId): Recipe {
  const recipe = recipes.find((entry) => entry.id === id);
  if (!recipe) throw new Error('Unknown production recipe');
  return recipe;
}
