import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  MiningCannon,
} from '../src/sim/miningCannon.ts';
import {
  MiningDrone,
} from '../src/sim/miningDrone.ts';
import {
  collisionParts,
} from '../src/sim/shipGeometry.ts';
import {
  Universe,
} from '../src/sim/universe.ts';

const owner = 'test-launch-dock';
const settings = { speed: 100, range: 900, clearance: 3, miningSeconds: 2 };

function setup() {
  const ship = createStarterHome(false);
  const shipPosition = { x: 1200, y: 700 };
  const bow = Math.max(...collisionParts(ship).map((part) => part.x + part.width));
  const position = { x: shipPosition.x + bow + 7, y: shipPosition.y };
  const universe = new Universe();
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  let hasSpace = true;
  const dock = {
    position: () => position,
    space: () => ({ ship, shipPosition, targets: universe.around(position, settings.range) }),
    canReceive: () => hasSpace,
    receive: (ore: 'ironOre' | 'copperOre' | 'titaniumOre') => {
      inventory.deposit(ore, 1);
      return true;
    },
  };
  return {
    universe,
    inventory,
    drone: new MiningDrone(universe, owner, dock, settings),
    hasSpace: (available: boolean) => {
      hasSpace = available;
    },
  };
}

function lastUnit(universe: Universe): void {
  while (universe.remaining('asteroid') > 1) expect(universe.consume('asteroid')).toBe(true);
}

test('a canceled reservation leaves the last unit visible and available to another miner', () => {
  const first = setup();
  lastUnit(first.universe);
  expect(first.drone.request('wreck')).toBe(false);
  expect(first.drone.request('asteroid')).toBe(true);
  expect(first.drone.request('asteroid')).toBe(false);
  expect(first.universe.reserveExtraction('another-dock', 'asteroid')).toBe(false);
  expect(first.universe.remaining('asteroid')).toBe(1);
  expect(first.universe.consume('asteroid')).toBe(false);

  const resumed = setup();
  resumed.universe.restore(first.universe.snapshot());
  resumed.drone.restore(first.drone.snapshot());
  expect(resumed.drone.readout.phase).toBe('outbound');
  expect(resumed.universe.remaining('asteroid')).toBe(1);
  expect(resumed.universe.available('asteroid')).toBe(0);
  expect(resumed.drone.recall()).toBe(true);
  resumed.drone.tick(1);
  expect(resumed.drone.readout.active).toBe(false);
  expect(resumed.universe.consume('asteroid')).toBe(true);
  expect(resumed.inventory.view('ironOre').total).toBe(0);
});

test('the last unit survives an in-flight checkpoint and produces exactly one receipt at the dock', () => {
  const first = setup();
  lastUnit(first.universe);
  const cannon = new MiningCannon(first.universe, first.inventory);
  const damaged = MiningCannon.fromSnapshot(first.universe, first.inventory, {
    ...cannon.snapshot(),
    damage: [['asteroid', 1]],
  });
  expect(first.drone.request('asteroid')).toBe(true);
  expect(damaged.health('asteroid')).toBe(1);
  expect(damaged.aimVector({ x: 1754, y: 700 }, 'east')).toBeUndefined();

  first.drone.tick(8);
  expect(first.drone.readout.phase).toBe('mining');
  first.drone.tick(2);
  expect(first.drone.readout.phase).toBe('returning');
  expect(first.drone.readout.carrying).toBe(true);
  expect(first.universe.remaining('asteroid')).toBe(0);
  expect(first.inventory.view('ironOre').total).toBe(0);
  expect(damaged.snapshot().damage).toEqual([]);
  expect(
    MiningCannon.fromSnapshot(first.universe, first.inventory, damaged.snapshot()).health(
      'asteroid',
    ),
  ).toBe(0);

  const resumed = setup();
  const world = first.universe.snapshot();
  const flight = first.drone.snapshot();
  resumed.universe.restore(world);
  resumed.drone.restore(flight);
  resumed.drone.tick(8);
  expect(resumed.drone.readout.phase).toBe('docked');
  resumed.hasSpace(false);
  resumed.drone.tick(1);
  expect(resumed.inventory.view('ironOre').total).toBe(0);
  expect(resumed.drone.readout.carrying).toBe(true);
  const docked = resumed.drone.snapshot();
  resumed.hasSpace(true);
  resumed.drone.tick(1);
  resumed.drone.tick(1);
  expect(resumed.inventory.view('ironOre').total).toBe(1);
  expect(resumed.drone.readout.completed).toBe(1);
  expect(resumed.universe.extractionClaim(owner)).toBeUndefined();
  expect(resumed.drone.request('asteroid')).toBe(false);
  expect(() => resumed.drone.restore(docked)).toThrow(/Invalid mining drone mission/);
  expect(resumed.inventory.view('ironOre').total).toBe(1);

  const reopened = setup();
  reopened.universe.restore(resumed.universe.snapshot());
  reopened.inventory.restore(resumed.inventory.snapshot());
  reopened.drone.restore(resumed.drone.snapshot());
  reopened.drone.tick(1);
  expect(reopened.inventory.view('ironOre').total).toBe(1);
  expect(reopened.drone.readout.completed).toBe(1);
});

test('a checkpoint cannot create an ore receipt without a matching asteroid removal', () => {
  const { universe, drone } = setup();
  expect(drone.request('asteroid')).toBe(true);
  const world = universe.snapshot();
  const mission = drone.snapshot();
  expect(() =>
    universe.restore({
      ...world,
      extractionClaims: [{ owner, targetId: 'asteroid', cargo: true }],
    })).toThrow(/Invalid carried ore/);
  expect(universe.snapshot()).toEqual(world);
  expect(() =>
    drone.restore({
      ...mission,
      mission: mission.mission && { ...mission.mission, phase: 'docked' },
    })).toThrow(/Invalid mining drone mission/);
  expect(drone.snapshot()).toEqual(mission);
});
