import {
  isInstallationRecipe,
  type RecipeId,
} from '../content/recipes.ts';
import type {
  OrderPriority,
} from './crewDirector.ts';
import {
  priorityOf,
  priorityRank,
} from './orderPriority.ts';

export const workFocuses = ['balanced', 'crafting', 'research', 'construction', 'repair'] as const;
export type WorkFocus = (typeof workFocuses)[number];

export function isWorkFocus(value: unknown): value is WorkFocus {
  return workFocuses.some((focus) => focus === value);
}

export function recipeFocus(recipeId: RecipeId): WorkFocus {
  if (recipeId.startsWith('T') || recipeId === 'Z9') return 'research';
  if (recipeId === 'Z1') return 'repair';
  return isInstallationRecipe(recipeId) ? 'construction' : 'crafting';
}

export function sortWorkForFocus<
  T extends { id: string; recipeId: RecipeId; priority?: OrderPriority },
>(orders: readonly T[], focus: WorkFocus): T[] {
  if (focus === 'balanced') return [...orders];
  return orders.toSorted(
    (a, b) =>
      Number(a.id.startsWith('auto-machine-')) - Number(b.id.startsWith('auto-machine-')) ||
      priorityRank(priorityOf(a)) - priorityRank(priorityOf(b)) ||
      Number(recipeFocus(b.recipeId) === focus) - Number(recipeFocus(a.recipeId) === focus),
  );
}
