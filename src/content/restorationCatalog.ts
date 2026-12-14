import type {
  MaterialId,
} from '../sim/inventory.ts';
import type {
  Fixture,
} from '../sim/ship.ts';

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
    service: 'Crafting workshop and fabricator restored; Build PC online.',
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
  sheetPress: {
    name: 'Sheet metal press',
    material: 'ironBar',
    quantity: 2,
    seconds: 20,
    prerequisites: ['smelter', 'makerLab'],
    service: 'Press iron bars into sheet metal at the Smelter.',
  },
  rodMachine: {
    name: 'Metal rod machine',
    material: 'ironBar',
    quantity: 2,
    seconds: 20,
    prerequisites: ['smelter', 'makerLab'],
    service: 'Form metal rods from iron bars at the Smelter.',
  },
  pip: {
    name: 'Pip',
    material: 'ironBar',
    quantity: 1,
    seconds: 18,
    prerequisites: ['robotBay'],
    service: 'Commission the existing prototype transport robot.',
  },
  humanoid: {
    name: 'Humanoid bot',
    material: 'titaniumBar',
    quantity: 4,
    seconds: 120,
    prerequisites: ['storage', 'makerLab'],
    service: 'Restore the damaged service robot in Engine Bay.',
  },
} as const satisfies Record<string, RestorationRecipe>;

export type RestorationId = keyof typeof restorationRecipes;

export const humanoidRepairMaterials = [
  { material: 'titaniumBar', quantity: 4 },
  { material: 'servoMotor', quantity: 2 },
  { material: 'controlCore', quantity: 1 },
] as const satisfies readonly { material: MaterialId; quantity: number }[];

const starterEquipment = [
  ['humanoid', 'humanoidDock'],
  ['researchLab', 'labBench'],
  ['probeBay', 'probeCradle'],
  ['sheetPress', 'sheetPress'],
  ['rodMachine', 'rodMachine'],
] as const satisfies readonly (readonly [RestorationId, Fixture['id']])[];

export function starterEquipmentRestoration(id: Fixture['id']): RestorationId | undefined {
  return starterEquipment.find(([, station]) => station === id)?.[0];
}

export function starterEquipmentStation(id: RestorationId): Fixture['id'] | undefined {
  return starterEquipment.find(([restoration]) => restoration === id)?.[1];
}

const previousStarterPipRecipe: RestorationRecipe = {
  ...restorationRecipes.pip,
  prerequisites: ['storage', 'smelter'],
  service: 'Commission Pip at the first charger in Cargo + Collection.',
};

const starterPipWeldingRecipe: RestorationRecipe = {
  ...restorationRecipes.pip,
  quantity: 3,
  seconds: 60,
  prerequisites: ['storage', 'makerLab'],
  service: 'Bring the damaged Pip from Cargo to the Workshop for welding.',
};

const starterRecipes: Partial<Record<RestorationId, RestorationRecipe>> = {
  storage: {
    ...restorationRecipes.storage,
    name: 'Cargo + Collection',
    service: 'Start the magnetic collector, recover scrap and activate the Work PC.',
  },
  smelter: {
    ...restorationRecipes.smelter,
    material: 'silicates',
    quantity: 2,
    service: 'Restore the furnace lining and start smelting ore.',
  },
  makerLab: {
    ...restorationRecipes.makerLab,
    material: 'scrap',
    prerequisites: ['storage'],
  },
  greenhouse: {
    ...restorationRecipes.greenhouse,
    material: 'silicates',
    prerequisites: ['storage'],
  },
  sheetPress: {
    ...restorationRecipes.sheetPress,
    material: 'scrap',
  },
  rodMachine: {
    ...restorationRecipes.rodMachine,
    material: 'scrap',
  },
  researchLab: {
    ...restorationRecipes.researchLab,
    name: 'Research station',
    service: 'Research the systems needed to restore the starter mining probe.',
  },
  probeBay: {
    ...restorationRecipes.probeBay,
    name: 'Starter mining probe',
    service: 'Restore the launch cradle above the Airlock floor hatch.',
  },
  pip: {
    ...starterPipWeldingRecipe,
    material: 'scrap',
  },
};

export function isRestorationId(id: string): id is RestorationId {
  return Object.hasOwn(restorationRecipes, id);
}

export function restorationRecipe(id: string, starterDeck = false): RestorationRecipe | undefined {
  return isRestorationId(id)
    ? ((starterDeck ? starterRecipes[id] : undefined) ?? restorationRecipes[id])
    : undefined;
}

export function restorationOrderRecipe(
  order: {
    roomId: RestorationId;
    pipRepair?: string;
    humanoidRepair?: string;
    salvageRecipe?: true;
  },
  starterDeck: boolean,
): RestorationRecipe {
  if (starterDeck && order.roomId === 'pip' && order.pipRepair === undefined)
    return previousStarterPipRecipe;
  if (starterDeck && order.roomId === 'humanoid' && order.humanoidRepair === undefined)
    return { ...restorationRecipes.humanoid, quantity: 3 };
  // Orders already reserved or carried keep their original material and prerequisites.
  if (starterDeck && !order.salvageRecipe) {
    if (order.roomId === 'pip') return starterPipWeldingRecipe;
    if (['smelter', 'makerLab', 'greenhouse', 'sheetPress', 'rodMachine'].includes(order.roomId))
      return restorationRecipes[order.roomId];
  }
  return (
    (starterDeck ? starterRecipes[order.roomId] : undefined) ?? restorationRecipes[order.roomId]
  );
}
