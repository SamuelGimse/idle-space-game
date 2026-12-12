import type {
  Destination,
} from '../sim/journey.ts';
import type {
  Fixture,
} from '../sim/ship.ts';

type RestoredEquipment = Omit<Fixture, 'id'> & {
  readonly id: Fixture['id'];
  readonly roomId: string;
  readonly name: string;
  readonly sprite: string;
  readonly approachX: number;
  readonly approachY: number;
  readonly facing: Destination['facing'];
};

// Physical infrastructure only; later production, EVA and probe systems are not implemented.
export const restoredEquipment: readonly RestoredEquipment[] = [
  {
    roomId: 'collection',
    id: 'collectorIntake',
    name: 'Collection receiver',
    sprite: 'gasCollectorL1',
    x: 2,
    y: 4,
    width: 2,
    height: 2,
    approachX: 3,
    approachY: 3,
    facing: 'south',
  },
  {
    roomId: 'makerLab',
    id: 'makerBench',
    name: 'Fabricator',
    sprite: 'fabricatorL1',
    x: 2,
    y: 2,
    width: 2,
    height: 2,
    approachX: 3,
    approachY: 4,
    facing: 'north',
  },
  {
    roomId: 'makerLab',
    id: 'craftBench',
    name: 'Workbench',
    sprite: '',
    x: 1,
    y: 0,
    width: 2,
    height: 1,
    approachX: 1,
    approachY: 1,
    facing: 'north',
  },
  {
    roomId: 'airlock',
    id: 'evaLocker',
    name: 'EVA suit station',
    sprite: 'suitL1',
    x: 1,
    y: 4,
    width: 2,
    height: 1,
    approachX: 2,
    approachY: 3,
    facing: 'south',
  },
  {
    roomId: 'robotBay',
    id: 'robotDock',
    name: 'Charging dock',
    sprite: 'robotChargerL1',
    x: 3,
    y: 4,
    width: 1,
    height: 1,
    approachX: 3,
    approachY: 3,
    facing: 'south',
  },
  {
    roomId: 'greenhouse',
    id: 'greenhouseBed',
    name: 'Grow bed',
    sprite: 'gardenL1',
    x: 2,
    y: 4,
    width: 2,
    height: 1,
    approachX: 3,
    approachY: 3,
    facing: 'south',
  },
  {
    roomId: 'researchLab',
    id: 'labBench',
    name: 'Research station',
    sprite: 'researchLabL1',
    x: 2,
    y: 2,
    width: 2,
    height: 2,
    approachX: 3,
    approachY: 4,
    facing: 'north',
  },
  {
    roomId: 'probeBay',
    id: 'probeCradle',
    name: 'Probe launch cradle',
    sprite: '',
    x: 2,
    y: 2,
    width: 3,
    height: 3,
    approachX: 3,
    approachY: 1,
    facing: 'south',
  },
];

export function equipmentRoom(id: string): string | undefined {
  return restoredEquipment.find((entry) => entry.id === id)?.roomId;
}
