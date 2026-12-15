import {
  expect,
  test,
} from 'vitest';

import {
  buildCapabilities,
  deviceCapabilities,
  materialCapabilities,
} from '../src/content/buildBenefits.ts';
import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  machineBenefits,
} from '../src/content/machinePerformance.ts';
import {
  equipmentBenefits,
} from '../src/content/upgradeBenefits.ts';
import {
  buildCatalog,
} from '../src/sim/buildQueue.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  PhysicalMining,
} from '../src/sim/physicalMining.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  Universe,
} from '../src/sim/universe.ts';

test('every starter upgrade and blueprint explains its result before it can be bought', () => {
  const session = new CrewSession(createStarterHome(false));
  for (const option of session.upgradeOptions)
    expect(option.effects.length, option.id).toBeGreaterThan(0);
  for (const kind of Object.keys(buildCatalog))
    expect(buildCapabilities(kind).summary, kind).not.toBe('');
  expect(buildCapabilities('industry-foundry').summary).toContain('equipment built separately');
  expect(buildCapabilities('advancedWorkshop').products.map((entry) => entry.name)).toEqual(
    expect.arrayContaining(['Servo motor', 'Control core']),
  );
});

test('equipment milestones explain new recipes, batch capacity and probe payload', () => {
  const furnace = equipmentBenefits('smelter', 9);
  expect(furnace).toContainEqual({ label: 'Batch capacity', before: '1', after: '2' });
  expect(furnace).toContainEqual({ label: 'Unlocks', after: 'Smelt copper' });
  expect(equipmentBenefits('smelter', 19)).toContainEqual({
    label: 'Unlocks',
    after: 'Smelt titanium',
  });
  expect(equipmentBenefits('probe', 9, 1, true)).toContainEqual({
    label: 'Samples / trip',
    before: '3',
    after: '4',
  });
  expect(equipmentBenefits('probe', 1)).toEqual([
    { label: 'Probe range', before: '600 px', after: '612 px' },
  ]);
  expect(equipmentBenefits('greenhouse', 100)).toEqual([]);
});

test('furnace and material previews retain research gates and downstream uses', () => {
  const products = deviceCapabilities('Furnace III').products;
  expect(products.some((entry) => entry.name === 'Iron bar')).toBe(true);
  expect(products.some((entry) => entry.name === 'Titanium alloy' && entry.requirement)).toBe(true);
  expect(materialCapabilities('ironBar').products.some((entry) => entry.name === 'Frame')).toBe(
    true,
  );
  expect(materialCapabilities('ironBar')).toBe(materialCapabilities('ironBar'));
  expect(
    materialCapabilities('servoMotor').products.some((entry) => entry.name.includes('Humanoid')),
  ).toBe(true);
});

test('industrial preview agrees with live radar and power after changing equipment level', () => {
  const session = new CrewSession(createStarterHome(false));
  const radar = session.industry.machine('pilotSeat');
  const reactor = session.industry.machine('reactor');
  expect(radar).toBeDefined();
  expect(reactor).toBeDefined();
  if (!radar || !reactor) throw new Error('Missing starter equipment');
  const radarPreview = machineBenefits(radar.kind, 1, 2);
  expect(radarPreview[0]?.before).toBe(`${session.industry.radarRange} px`);
  radar.level = 2;
  expect(radarPreview[0]?.after).toBe(`${session.industry.radarRange} px`);
  const powerPreview = machineBenefits(reactor.kind, 1, 2);
  session.industry.settlePower(10000, 1000);
  expect(powerPreview[0]?.before).toBe(`${reactor.charge} J`);
  reactor.level = 2;
  session.industry.settlePower(10000, 1000);
  expect(powerPreview[0]?.after).toBe(`${reactor.charge} J`);
});

test('next collector preview retains installed collector bonuses and infinite cargo policy', () => {
  const mining = new PhysicalMining(
    createStarterHome(false),
    new Universe(true),
    new Inventory({ ironOre: 0, ironBar: 0 }),
  );
  mining.additionalCollectors = () => 2;
  expect(mining.collector.range).toBe(760);
  expect(mining.collectorNext?.range).toBe(800);
  expect(mining.collectorNext?.speed).toBe(90);
  expect(mining.readout.bufferCapacity).toBeNull();
});
