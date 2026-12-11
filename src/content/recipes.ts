import type {
  MaterialId,
} from '../sim/inventory.ts';

export type Recipe = {
  readonly id: string;
  readonly stationId: 'furnace';
  readonly label: string;
  readonly input: { readonly material: MaterialId; readonly quantity: number };
  readonly durationSeconds: number;
  readonly output: { readonly material: MaterialId; readonly quantity: number };
};

export const smeltIron = {
  id: 'smeltIron',
  stationId: 'furnace',
  label: 'Smelt iron',
  durationSeconds: 12,
  input: { material: 'ironOre', quantity: 1 },
  output: { material: 'ironBar', quantity: 1 },
} as const satisfies Recipe;
