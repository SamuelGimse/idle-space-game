import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  technologies,
} from '../src/content/industryCatalog.ts';
import {
  materialIds,
} from '../src/content/materials.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  orderStationWork,
  readStationWork,
} from '../src/ui/stationWork.ts';
function fresh(stock = 0) {
  const session = new CrewSession(createStarterHome(false));
  const saved = session.snapshot();
  saved.production.stock = Object.fromEntries(
    materialIds.map((id) => [id, stock]),
  ) as typeof saved.production.stock;
  session.restore(saved);
  session.director.setClock(420);
  return session;
}
test('bench shows its basic recipes and exact material shortage without changing the save', () => {
  const session = fresh();
  const before = session.snapshot();
  const bench = readStationWork(session, 'craftBench');
  expect(bench.research).toBe(false);
  expect(bench.tasks.find((task) => task.id === 'craftPlate')).toMatchObject({
    result: '1 Metal plate → Cargo Hold',
    reason: 'Need 1 Iron bar',
  });
  expect(bench.tasks.some((task) => task.id === 'craftPart')).toBe(false);
  expect(readStationWork(session, 'makerBench').tasks.some((task) => task.id === 'craftPart')).toBe(
    true,
  );
  expect(orderStationWork(session, 'craftBench', 'craftPart')).toBe(false);
  expect(session.snapshot()).toEqual(before);
});
test('a real bench action reserves once and exposes the actual local queue and cancellation', () => {
  const session = fresh(5);
  expect(orderStationWork(session, 'craftBench', 'craftPlate')).toBe(true);
  const jobs = readStationWork(session, 'craftBench').jobs;
  expect(jobs).toHaveLength(1);
  expect(jobs[0]?.label).toContain('Craft metal plate');
  expect(readStationWork(session, 'labBench').jobs).toEqual([]);
  expect(session.materialStock.ironBar.reserved).toBe(1);
  expect(session.cancelProduction(jobs[0]?.id ?? '')).toBe(true);
  expect(session.materialStock.ironBar.reserved).toBe(0);
});
test('research exposes prerequisites, materials, unlocked results and queued state', () => {
  const session = fresh(100);
  const saved = session.snapshot();
  if (!saved.industry) throw new Error('Missing industry');
  const ancestors = new Set<string>();
  const add = (id: string) => {
    if (ancestors.has(id)) return;
    ancestors.add(id);
    technologies.find((tech) => tech.id === id)?.requires.forEach(add);
  };
  technologies.find((tech) => tech.id === 'T03')?.requires.forEach(add);
  saved.industry.technologies = [...ancestors];
  session.restore(saved);
  const read = readStationWork(session, 'labBench');
  expect(read.research).toBe(true);
  const task = read.tasks.find((entry) => entry.id === 'T03');
  expect(task?.reason).toBeNull();
  expect(task?.result).toContain('Unlocks');
  expect(orderStationWork(session, 'labBench', 'T03')).toBe(true);
  expect(
    readStationWork(session, 'labBench').tasks.find((entry) => entry.id === 'T03'),
  ).toMatchObject({ queued: true, reason: 'Research queued' });
  expect(readStationWork(session, 'labBench').jobs).toHaveLength(1);
  expect(orderStationWork(session, 'labBench', 'T03')).toBe(false);
});
test('completed research remains visible and disabled instead of pretending it is a new order', () => {
  const session = fresh(100);
  const saved = session.snapshot();
  if (!saved.industry) throw new Error('Missing industry');
  saved.industry.technologies = technologies.map((tech) => tech.id);
  session.restore(saved);
  const read = readStationWork(session, 'labBench');
  expect(read.tasks.length).toBeGreaterThan(20);
  expect(read.tasks.every((task) => task.learned && task.reason === 'Researched')).toBe(true);
  expect(orderStationWork(session, 'labBench', 'T03')).toBe(false);
});

test('the station explains a full work queue and offers only disabled tasks until a slot is free', () => {
  const session = fresh(100);
  for (let count = 0; count < 20 && session.canOrder; count++)
    expect(orderStationWork(session, 'craftBench', 'craftPlate')).toBe(true);
  expect(session.canOrder).toBe(false);
  expect(
    readStationWork(session, 'craftBench').tasks.find((task) => task.id === 'craftPlate')?.reason,
  ).toContain('Work queue full');
});

test('automatic bench work is visible locally without occupying the Work PC list', () => {
  const session = fresh(100);
  expect(session.setIndustryAutomatic('craftBench', 'available')).toBe(true);
  for (let step = 0; step < 30 && !session.stationProductionRows('craftBench').length; step++)
    session.tick(1 / 30);
  expect(session.stationProductionRows('craftBench').length).toBeGreaterThan(0);
  expect(session.productionRows).toEqual([]);
});
