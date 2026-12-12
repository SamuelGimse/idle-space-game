import type {
  MaterialId,
} from '../sim/inventory.ts';

type RestorationRecipe = {
  readonly name: string;
  readonly material: MaterialId;
  readonly quantity: number;
  readonly seconds: number;
  readonly prerequisites: readonly string[];
  readonly service: string;
};

// Recovered 42d prototype balance. These values are not final game balance.
export const restorationRecipes = {
  storage: {
    name: 'Cargo hold',
    material: 'scrap',
    quantity: 0,
    seconds: 10,
    prerequisites: [],
    service: 'Storage, scrap recovery and Work PC activation',
  },
  smelter: {
    name: 'Smelter',
    material: 'scrap',
    quantity: 3,
    seconds: 15,
    prerequisites: ['storage'],
    service: 'Iron smelting',
  },
  collection: {
    name: 'Collection room',
    material: 'scrap',
    quantity: 2,
    seconds: 20,
    prerequisites: ['storage'],
    service: 'Prototype extraction enabled; cannon and physical magnetic collection are planned.',
  },
  makerLab: {
    name: 'Workshop',
    material: 'ironBar',
    quantity: 2,
    seconds: 24,
    prerequisites: ['smelter'],
    service:
      'Crafting workshop and fabricator restored; Build PC online. Component recipes are planned.',
  },
  airlock: {
    name: 'Airlock',
    material: 'ironBar',
    quantity: 1,
    seconds: 22,
    prerequisites: ['smelter'],
    service: 'Airlock structure restored; pressure cycles and physical EVA are planned.',
  },
  robotBay: {
    name: 'Robot bay',
    material: 'ironBar',
    quantity: 2,
    seconds: 28,
    prerequisites: ['makerLab'],
    service:
      'One docking position; commission Pip separately. Charging and battery simulation are planned.',
  },
  greenhouse: {
    name: 'Greenhouse',
    material: 'ironBar',
    quantity: 2,
    seconds: 25,
    prerequisites: ['smelter'],
    service: 'Growing equipment restored; expanded crop production is planned.',
  },
  researchLab: {
    name: 'Research lab',
    material: 'ironBar',
    quantity: 3,
    seconds: 30,
    prerequisites: ['makerLab'],
    service: 'Laboratory infrastructure restored; research progression is planned.',
  },
  probeBay: {
    name: 'Mining probe bay',
    material: 'ironBar',
    quantity: 4,
    seconds: 40,
    prerequisites: ['researchLab'],
    service: 'Launch bay infrastructure restored; crewed probe missions are planned.',
  },
  pip: {
    name: 'Pip',
    material: 'ironBar',
    quantity: 1,
    seconds: 18,
    prerequisites: ['robotBay'],
    service: 'Commission the existing prototype transport robot.',
  },
} as const satisfies Record<string, RestorationRecipe>;

export type RestorationId = keyof typeof restorationRecipes;

export function isRestorationId(id: string): id is RestorationId {
  return Object.hasOwn(restorationRecipes, id);
}

export function restorationRecipe(id: string): RestorationRecipe | undefined {
  return isRestorationId(id) ? restorationRecipes[id] : undefined;
}
