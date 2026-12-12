import {
  readFileSync,
} from 'node:fs';

import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createModularHome,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  inspectMigration,
  validateMigrationConservation,
} from '../src/sim/migrationPreflight.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

type Snapshot = ReturnType<CrewSession['snapshot']>;

function historical(file: string, key: string): Snapshot {
  const raw = readFileSync(new URL('./fixtures/' + file + '.json', import.meta.url), 'utf8');
  const parsed = JSON.parse(raw) as Record<string, Snapshot>;
  const snapshot = parsed[key];
  if (!snapshot) throw new Error('Missing historical fixture');
  return snapshot;
}

function until(session: CrewSession, condition: () => boolean): void {
  for (let step = 0; step < 180 / simulationStep; step++) {
    if (condition()) return;
    session.tick(simulationStep);
  }
  throw new Error('Scenario did not reach expected state');
}

test('historical v1/v2 cargo fixtures retain stock, IDs, carrier and time', () => {
  const inputs = [historical('legacy-23c', 'snapshot'), historical('legacy-23d', 'actual')];
  for (const input of inputs) {
    const original = structuredClone(input);
    const report = inspectMigration(input, 'home-v3');
    expect(report.status).toBe('same-layout');
    expect(report.normalized?.layout).toBe('home-v3');
    expect(report.ledger?.stock.ironOre.total).toBe(19);
    expect(report.ledger?.entries).toContainEqual({
      owner: 'production:' + input.production.orders[0]?.id,
      material: 'ironOre',
      quantity: 1,
      state: 'carried',
      holder: 'Pip',
    });
    expect(report.normalized?.director.elapsed).toBe(input.director.elapsed);
    expect(validateMigrationConservation(input, report.normalized).conserved).toBe(true);
    expect(input).toEqual(original);
  }
});

test('legacy boundary relocation is deterministic and separately reported', () => {
  const input = historical('legacy-23d', 'boundary');
  const before = structuredClone(input);
  const result = inspectMigration(input, 'home-v3');
  expect(result.status, JSON.stringify(result.findings)).toBe('same-layout');
  expect(result.normalized?.ellie.travel.position).toEqual({ x: 15, y: 5 });
  expect(result.normalized?.callum.stepEnd).toBeNull();
  expect(result.normalization.length).toBeGreaterThan(0);
  expect(inspectMigration(input, 'home-v3')).toEqual(result);
  expect(input).toEqual(before);
});

test('cross-layout preflight preserves source and explicitly blocks conversion', () => {
  const input = historical('legacy-23d', 'actual');
  const report = inspectMigration(input, 'home-v4');
  expect(report.status).toBe('mapping-required');
  expect(report.findings.some((finding) => finding.code === 'MAPPING_REQUIRED')).toBe(true);
  expect(report.original).toEqual(input);
  expect(report.ledger?.stock.ironOre.total).toBe(19);
});

test('invalid stock, movement and duplicate human reservations fail actual validation', () => {
  const input = historical('legacy-23d', 'actual');
  const stock = structuredClone(input);
  Object.assign(stock.production.stock, { ironOre: -1 });
  const movement = structuredClone(input);
  movement.callum.progress = 1;
  const duplicate = new CrewSession(createModularHome()).snapshot();
  duplicate.ellie.travel.position = { ...duplicate.callum.position };
  for (const candidate of [stock, movement, duplicate]) {
    const before = structuredClone(candidate);
    const report = inspectMigration(candidate, 'home-v3');
    expect(report.status).toBe('rejected');
    expect(report.findings[0]?.code).toBe('SOURCE_INVALID');
    expect(candidate).toEqual(before);
  }
});

test('missing older modular food defaults are allowed; experimental meals are retained', () => {
  const current = new CrewSession(createModularHome()).snapshot();
  const legacy = structuredClone(current);
  delete legacy.food;
  if (legacy.restoration) delete legacy.restoration.pipCommissioned;
  const report = inspectMigration(legacy, 'home-v4');
  expect(report.status).toBe('same-layout');
  expect(report.normalized?.food?.cultured).toBe(2);
  const experiment = { ...current, food: { ...current.food, meals: { future: [1, 2] } } };
  const rejected = inspectMigration(experiment, 'home-v4');
  expect(rejected.status).toBe('rejected');
  expect(rejected.findings[0]?.code).toBe('EXPERIMENTAL_MEALS');
  expect(rejected.original).toEqual(experiment);
});

test('physical garden cargo and restoration reservation survive detached roundtrip', () => {
  const session = new CrewSession(createModularHome());
  session.director.setClock(480);
  expect(session.requestRestoration('storage')).toBe(true);
  until(session, () => session.cargoRestored);
  expect(session.recoverRoomScrap()).toBe(true);
  expect(session.requestRestoration('smelter')).toBe(true);
  const reserved = inspectMigration(session.snapshot(), 'home-v4');
  expect(reserved.status).toBe('same-layout');
  expect(reserved.ledger?.stock.scrap).toEqual({ total: 5, reserved: 3, available: 2 });
  expect(reserved.ledger?.entries).toContainEqual({
    owner: 'restore:smelter',
    material: 'scrap',
    quantity: 3,
    state: 'reserved',
    holder: 'inventory',
  });
  expect(session.cancelRestoration('smelter')).toBe(true);
  expect(session.director.enqueue('garden')).toBe(true);
  until(session, () => session.foodReadout.carrying);
  const carrying = session.snapshot();
  const checked = inspectMigration(carrying, 'home-v4');
  expect(checked.normalized?.food?.carrying).toBe(true);
  expect(validateMigrationConservation(carrying, checked.normalized).conserved).toBe(true);
});

test('overlapping completed construction is rejected; unknown fields are not discarded', () => {
  const input = new CrewSession(createModularHome()).snapshot();
  const overlap = structuredClone(input);
  overlap.construction.nextId = 2;
  overlap.construction.completed = [
    { id: 'build-1', kind: 'workshop', x: 6, y: 4, rotation: 0, mirrored: false },
  ];
  expect(inspectMigration(overlap, 'home-v4').status).toBe('rejected');
  const future = { ...input, customProgress: { id: 'future-feature', count: 1 } };
  const report = inspectMigration(future, 'home-v4');
  expect(report.status).toBe('rejected');
  expect(report.findings.some((finding) => finding.path === '/customProgress')).toBe(true);
  expect(report.original).toEqual(future);
});

test('conservation rejects changed materials, order IDs, clock or exploration state', () => {
  const session = new CrewSession(createHome(), undefined, 4);
  expect(session.requestSmeltIron('original')).toBe(true);
  const source = session.snapshot();
  const changed = structuredClone(source);
  Object.assign(changed.production.stock, { ironOre: 5 });
  changed.director.elapsed += 1;
  const order = changed.production.orders[0];
  if (!order) throw new Error('Missing reserved order');
  Object.assign(order, { id: 'changed' });
  Object.assign(changed.systems.universe, { discovered: [] });
  const result = validateMigrationConservation(source, changed);
  expect(result.conserved).toBe(false);
  expect(result.findings.some((finding) => finding.code === 'LEDGER_CONFLICT')).toBe(true);
  expect(result.findings.some((finding) => finding.path === '/director/elapsed')).toBe(true);
  expect(result.findings.some((finding) => finding.path === '/production/orders/0/id')).toBe(true);
  expect(result.findings.some((finding) => finding.path === '/systems/universe/discovered')).toBe(
    true,
  );
  expect(validateMigrationConservation(source, source).conserved).toBe(true);
});
