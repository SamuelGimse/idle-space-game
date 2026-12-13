import {
  ok,
} from 'node:assert/strict';

import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  AmbientDebris,
  debrisRecoverySeconds,
} from '../src/sim/ambientDebris.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  hullRadius,
} from '../src/sim/exploration.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  Journey,
} from '../src/sim/journey.ts';
import {
  PhysicalMining,
} from '../src/sim/physicalMining.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  miningMounts,
} from '../src/sim/shipGeometry.ts';
import {
  Universe,
} from '../src/sim/universe.ts';

const planetId = 'sector:3:-4:outerPlanet';
const legacyStarterPlanet = 'sector:0:0:planet';

function orbitalFragments(universe: Universe, debris: AmbientDebris, id = planetId) {
  const planet = universe.target(id);
  ok(planet);
  debris.refresh(planet.position, planet.radius + 600);
  return debris.fragments().filter((fragment) => fragment.planetId === id);
}

test('deterministic scrap rings counter-orbit while deep space material drifts', () => {
  const universe = new Universe(true);
  const debris = new AmbientDebris(universe);
  debris.refresh({ x: 5_120, y: 5_120 }, 1_000);
  expect(debris.fragments()).toEqual([]);
  const fragments = orbitalFragments(universe, debris);
  expect(fragments.length).toBeGreaterThanOrEqual(2);
  expect(fragments.length).toBeLessThanOrEqual(5);
  const first = fragments[0];
  ok(first);
  const center = universe.target(planetId);
  const nextCenter = universe.target(planetId, 1);
  const next = debris.fragments(1).find((fragment) => fragment.id === first.id);
  ok(center && nextCenter && next);
  const x = first.position.x - center.position.x;
  const y = first.position.y - center.position.y;
  const nextX = next.position.x - nextCenter.position.x;
  const nextY = next.position.y - nextCenter.position.y;
  expect(x * nextY - y * nextX).toBeLessThan(0);
  expect(Math.hypot(x, y)).toBeGreaterThan(center.radius);
  expect(Math.hypot(nextX, nextY)).toBeCloseTo(Math.hypot(x, y), 5);
  expect(fragments.every((fragment) => fragment.material === 'scrap')).toBe(true);

  const deep = { x: 22_000, y: -13_000 };
  debris.refresh(deep, 2400);
  const drifting = debris.fragments().filter((fragment) => !fragment.planetId);
  expect(drifting.length).toBeGreaterThan(0);
  const restored = new AmbientDebris(universe);
  restored.refresh(deep, 2400);
  expect(restored.fragments()).toEqual(debris.fragments());
  expect(debris.fragments(5)).not.toEqual(debris.fragments());
  expect(drifting.every((fragment) => ['scrap', 'ironOre'].includes(fragment.material))).toBe(true);
});

test('enlarged outer planets keep a scrap ring and a reloadable fragment identity', () => {
  const universe = new Universe(true);
  const target = 'sector:-12:-4:outerPlanet';
  const body = universe.target(target);
  const debris = new AmbientDebris(universe);
  const first = orbitalFragments(universe, debris, target)[0];
  ok(body && first);
  expect(
    Math.hypot(first.position.x - body.position.x, first.position.y - body.position.y),
  ).toBeGreaterThan(body.radius);

  const loaded = new AmbientDebris(universe);
  loaded.restore({
    version: 1,
    held: [first.id],
    cooldowns: [],
    deflections: [],
    delivered: 0,
  });
  expect(loaded.heldIds).toEqual([first.id]);
  expect(orbitalFragments(universe, loaded, target).some(({ id }) => id === first.id)).toBe(false);
});

test('powered collector captures moving orbital scrap, resumes mid-pull and unloads only once', () => {
  const world = createStarterHome(false);
  const universe = new Universe(true);
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  const sample = orbitalFragments(universe, new AmbientDebris(universe))[0];
  const mounts = miningMounts(world);
  ok(sample && mounts);
  const position = {
    x: sample.position.x - mounts.collector.x + 60,
    y: sample.position.y - mounts.collector.y,
  };
  let mining = new PhysicalMining(world, universe, inventory);
  const operational = { cannon: false, collector: true };
  mining.tick(simulationStep, position, operational, 0);
  expect(mining.readout.buffered).toBe(0);
  expect(mining.readout.power.collector).toBe(0);
  for (let step = 0; step < 20; step++) {
    universe.advance(simulationStep, position);
    position.x += 86 * simulationStep;
    mining.tick(simulationStep, position, operational, 100);
  }
  const pulling = mining.snapshot();
  ok(pulling.ambient?.deflections.some((fragment) => fragment.id === sample.id));
  expect(pulling.buffer).not.toContain(sample.id);
  const copy = new PhysicalMining(world, universe, inventory);
  copy.restore(pulling);
  expect(copy.snapshot()).toEqual(pulling);
  mining = copy;
  for (let step = 0; step < 90 && !mining.snapshot().buffer.includes(sample.id); step++) {
    universe.advance(simulationStep, position);
    position.x += 86 * simulationStep;
    mining.tick(simulationStep, position, operational, 100);
  }
  const captured = mining.snapshot();
  expect(captured.buffer).toContain(sample.id);
  expect(captured.ambient?.held).toContain(sample.id);
  expect(inventory.view('scrap').total).toBe(0);
  const invalid = structuredClone(captured);
  invalid.buffer = invalid.buffer.filter((id) => id !== sample.id);
  expect(() => new PhysicalMining(world, universe, inventory).restore(invalid)).toThrow(/custody/);
  mining = new PhysicalMining(world, universe, inventory);
  mining.restore(captured);
  const journey = new Journey(world);
  const target = mining.destination(journey, true);
  ok(target);
  journey.go(target);
  journey.tick(60);
  expect(journey.state).toBe('arrived');
  const deposit = (material: Parameters<Inventory['deposit']>[0]) => inventory.deposit(material, 1);
  mining.work(journey, 2, true, deposit);
  expect(inventory.view('scrap').total).toBe(1);
  expect(mining.readout.ambientDelivered).toBe(1);
  expect(mining.snapshot().ambient?.held).not.toContain(sample.id);
  expect(mining.snapshot().ambient?.cooldowns.some(([id]) => id === sample.id)).toBe(true);
  const delivered = mining.snapshot();
  mining = new PhysicalMining(world, universe, inventory);
  mining.restore(delivered);
  const restored = new AmbientDebris(universe);
  restored.restore(delivered.ambient);
  expect(orbitalFragments(universe, restored).some((item) => item.id === sample.id)).toBe(false);
  universe.advance(debrisRecoverySeconds + 1, position);
  expect(orbitalFragments(universe, restored).some((item) => item.id === sample.id)).toBe(true);
});

test('orbit uses the increased hull clearance and older checkpoints migrate without teleporting', () => {
  const session = new CrewSession(createStarterHome(false), undefined, 0);
  const systems = session.systems;
  const planet = new Universe().target(legacyStarterPlanet);
  ok(planet);
  const radius = planet.radius + hullRadius(systems.hull);
  const oldPosition = { x: planet.position.x - radius - 46, y: planet.position.y };
  const save = systems.snapshot();
  systems.restore({
    ...save,
    position: oldPosition,
    orbitTarget: legacyStarterPlanet,
    universe: { ...save.universe, discovered: [...save.universe.discovered, legacyStarterPlanet] },
  });
  expect(systems.position).toEqual(oldPosition);
  expect(systems.orbitPath?.radius).toBeCloseTo(radius + 70);
  systems.tick(5, false);
  expect(systems.collisions).toBe(0);
  expect(systems.orbitTarget).toBe(legacyStarterPlanet);
  const center = systems.target(legacyStarterPlanet);
  ok(center);
  expect(
    Math.hypot(systems.position.x - center.position.x, systems.position.y - center.position.y),
  ).toBeCloseTo(radius + 70, 5);
});

test('older compact saves keep debris collected from the former starter planet without a radar fix', () => {
  const make = () => new CrewSession(createStarterHome(false), undefined, 0);
  const session = make();
  const checkpoint = session.snapshot();
  const mining = checkpoint.mining;
  ok(mining?.version === 3);
  const id = 'ambient:orbit:0:0:0';
  session.restore({
    ...checkpoint,
    mining: {
      ...mining,
      buffer: [id],
      ambient: { version: 1, held: [id], deflections: [], cooldowns: [], delivered: 0 },
    },
  });
  expect(session.systems.target(legacyStarterPlanet)).toEqual(
    new Universe().target(legacyStarterPlanet),
  );
  expect(session.systems.universe.isKnown(legacyStarterPlanet)).toBe(false);
  expect(session.mining?.fragmentMaterial(id)).toBe('scrap');
  const restored = make();
  restored.restore(session.snapshot());
  expect(restored.snapshot().mining).toEqual(session.snapshot().mining);
  expect(restored.systems.target(legacyStarterPlanet)).toEqual(
    session.systems.target(legacyStarterPlanet),
  );
});
