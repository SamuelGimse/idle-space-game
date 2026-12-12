import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createModularHome,
  expansionPorts,
} from '../src/content/home.ts';
import {
  type HatchCorridorBlueprint,
} from '../src/sim/corridorGeometry.ts';
import {
  commitCorridor,
  emptyCorridorTopology,
  previewCorridor,
  replayCorridorTopology,
} from '../src/sim/corridorTopology.ts';
import {
  shortestRoute,
} from '../src/sim/path.ts';
import {
  tileKey,
} from '../src/sim/ship.ts';

function blueprint(portId: string, id = 'corridor-1'): HatchCorridorBlueprint {
  return { id, portId, kind: 'cross', rotation: 0, mirrored: false, lane: 0 };
}

function setup() {
  const ship = createModularHome();
  const port = expansionPorts(ship)[0];
  if (!port) throw new Error('Missing port');
  const topology = emptyCorridorTopology();
  const proposal = previewCorridor(ship, topology, blueprint(port.id));
  if (!proposal) throw new Error('Missing corridor preview');
  return { ship, port, topology, proposal };
}

test('committed corridor roundtrips exact geometry and stable attachment IDs', () => {
  const { ship, port, topology, proposal } = setup();
  const before = structuredClone(ship);
  const built = commitCorridor(ship, topology, proposal);
  if (!built) throw new Error('Expected valid commit');
  const saved = JSON.parse(JSON.stringify(built.topology)) as typeof topology;
  const replayed = replayCorridorTopology(createModularHome(), saved);
  expect(replayed).toEqual(built);
  const module = built.topology.modules[0];
  if (!module) throw new Error('Missing saved module');
  expect(module.blueprint.portId).toBe(port.id);
  expect(module.door.id).toBe(proposal.module.door.id);
  expect(module.connectors.filter((connector) => !connector.sealed)).toHaveLength(1);
  expect(
    shortestRoute(built.routeShip, module.approach, new Set([tileKey(module.entry)])),
  ).not.toBeNull();
  expect(ship).toEqual(before);
  expect(topology.modules).toHaveLength(0);
});

test('closed saved attachment blocks route without altering base or input', () => {
  const { ship, topology, proposal } = setup();
  const built = commitCorridor(ship, topology, proposal);
  if (!built) throw new Error('Expected valid commit');
  const saved = structuredClone(built.topology);
  const module = saved.modules[0];
  if (!module) throw new Error('Missing module');
  module.door.open = false;
  const replay = replayCorridorTopology(ship, saved);
  if (!replay) throw new Error('Expected valid closed-door replay');
  expect(
    shortestRoute(replay.routeShip, module.approach, new Set([tileKey(module.entry)])),
  ).toBeNull();
  expect(built.topology.modules[0]?.door.open).toBe(true);
  expect(ship.doors.some((door) => door.id === module.door.id)).toBe(false);
});

test('distinct original hatches can be committed in stable order', () => {
  const { ship, topology, proposal } = setup();
  const built = commitCorridor(ship, topology, proposal);
  if (!built) throw new Error('Expected first commit');
  const port = expansionPorts(built.routeShip).at(-1);
  if (!port) throw new Error('Expected unused port');
  const next = previewCorridor(ship, built.topology, blueprint(port.id, 'corridor-2'));
  if (!next) throw new Error('Expected second preview');
  const both = commitCorridor(ship, built.topology, next);
  expect(both?.topology.modules.map((module) => module.blueprint.id)).toEqual([
    'corridor-1',
    'corridor-2',
  ]);
  expect(replayCorridorTopology(ship, both?.topology ?? topology)).toEqual(both);
  expect(commitCorridor(ship, built.topology, proposal)).toBeNull();
});

test('stale preview and newly protected tile are rejected without mutation', () => {
  const { ship, topology, proposal } = setup();
  const door = ship.doors.find((entry) => !entry.passage && entry.open);
  if (!door) throw new Error('Missing open room door');
  door.open = false;
  const before = structuredClone(ship);
  expect(commitCorridor(ship, topology, proposal)).toBeNull();
  door.open = true;
  const protectedBefore = structuredClone(ship);
  expect(commitCorridor(ship, topology, proposal, [proposal.module.entry])).toBeNull();
  expect(ship).toEqual(protectedBefore);
  door.open = false;
  expect(ship).toEqual(before);
});

test('tampered cell geometry and duplicate modules or ports fail replay', () => {
  const { ship, topology, proposal } = setup();
  const built = commitCorridor(ship, topology, proposal);
  if (!built) throw new Error('Expected valid commit');
  const module = built.topology.modules[0];
  if (!module) throw new Error('Missing module');
  expect(
    replayCorridorTopology(ship, {
      version: 1,
      modules: [module, module],
    }),
  ).toBeNull();
  const duplicatePort = { ...module, blueprint: { ...module.blueprint, id: 'different' } };
  expect(
    replayCorridorTopology(ship, {
      version: 1,
      modules: [module, duplicatePort],
    }),
  ).toBeNull();
  const altered = { ...module, floor: module.floor.slice(1) };
  expect(replayCorridorTopology(ship, { version: 1, modules: [altered] })).toBeNull();
  expect(replayCorridorTopology(createHome(), built.topology)).toBeNull();
});

test('preview door state is detached and never trusted as committed geometry', () => {
  const { ship, topology, proposal } = setup();
  const existing = proposal.routePreview.doors.find((door) => !door.open);
  if (!existing) throw new Error('Missing locked door');
  existing.open = true;
  proposal.routePreview.lockedRooms?.clear();
  const built = commitCorridor(ship, topology, proposal);
  expect(built?.routeShip.doors.find((door) => door.id === existing.id)?.open).toBe(false);
  expect(built?.routeShip.lockedRooms?.size).toBe(9);
  expect(ship.lockedRooms?.size).toBe(9);
});
