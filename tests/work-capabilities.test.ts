import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  createHome,
  createModularHome,
} from '../src/content/home.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  Journey,
} from '../src/sim/journey.ts';
import {
  type ProductionStatus,
} from '../src/sim/production.ts';
import {
  RoomRestoration,
} from '../src/sim/roomRestoration.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  workCapabilities,
  workCapabilityContext,
} from '../src/sim/workCapabilities.ts';

describe('work-order capabilities', () => {
  it('reads a waiting manual order without mutating the session', () => {
    const session = new CrewSession(createHome());
    expect(session.director.enqueue('coffee')).toBe(true);
    const before = session.snapshot();
    const context = workCapabilityContext(session);
    const id = session.director.queue[0]?.id ?? -1;
    const row = workCapabilities({ kind: 'manual', id }, context);
    expect(row.key).toBe('manual:' + id);
    expect(row.capacityCost).toBe(1);
    expect(row.actions.cancel.allowed).toBe(true);
    expect(row.actions.priority.allowed).toBe(true);
    expect(row.actions.moveUp).toEqual({ allowed: false, reason: 'queue-boundary' });
    expect(row.actions.pause.allowed).toBe(true);
    expect(row.actions.resume.allowed).toBe(false);
    expect(row.assignments.pip.allowed).toBe(false);
    expect(session.snapshot()).toEqual(before);
    expect(workCapabilities({ kind: 'manual', id: -1 }, context).stage).toBe('stale-order');
  });

  it('matches cancellation and assignment guards through production stages', () => {
    const session = new CrewSession(createHome());
    expect(session.requestSmeltIron('A')).toBe(true);
    const context = workCapabilityContext(session);
    const base = context.snapshot.production.orders[0];
    if (!base) throw new Error('Expected a production order');
    const deniedCargo = { allowed: false, reason: 'cargo-in-transit' };
    const statuses: ProductionStatus[] = [
      'waiting-materials',
      'reserved',
      'carrying-ore',
      'smelting',
      'ready-output',
      'carrying-bar',
      'completed',
      'cancelled',
    ];
    for (const status of statuses) {
      const snapshot = {
        ...context.snapshot,
        production: { ...context.snapshot.production, orders: [{ ...base, status }] },
      };
      const row = workCapabilities(
        { kind: 'production', id: 'A' },
        { ...context, snapshot, botAvailable: false },
      );
      const carrying = status === 'carrying-ore' || status === 'carrying-bar';
      const terminal = status === 'completed' || status === 'cancelled';
      expect(row.actions.cancel.allowed).toBe(
        status === 'waiting-materials' || status === 'reserved',
      );
      expect(row.assignments.callum.allowed).toBe(!carrying && !terminal);
      expect(row.assignments.pip.allowed).toBe(false);
      expect(row.actions.resume.allowed).toBe(false);
      expect(row.actions.pause.allowed).toBe(!carrying && !terminal);
      if (carrying) expect(row.assignments.callum).toEqual(deniedCargo);
      if (status === 'smelting') expect(row.effectiveWorker).toBe('furnace');
    }
  });

  it('keeps paid restoration cargo locked but permits zero-cost cancellation', () => {
    const session = new CrewSession(createModularHome());
    const context = workCapabilityContext(session);
    const restoration = context.snapshot.restoration;
    if (!restoration) throw new Error('Expected modular restoration');
    const snapshot = {
      ...context.snapshot,
      restoration: {
        ...restoration,
        orders: [
          { roomId: 'storage' as const, progress: 0, collected: true },
          { roomId: 'smelter' as const, progress: 0, collected: true },
          { roomId: 'pip' as const, progress: 1, collected: true },
        ],
      },
    };
    const read = (id: string) =>
      workCapabilities({ kind: 'restoration', id }, { ...context, snapshot });
    expect(read('storage').actions.cancel.allowed).toBe(true);
    expect(read('storage').actions.pause.allowed).toBe(true);
    expect(read('smelter').actions.pause).toEqual({ allowed: false, reason: 'cargo-in-transit' });
    expect(read('pip').actions.pause.allowed).toBe(true);
    expect(read('smelter').actions.cancel).toEqual({ allowed: false, reason: 'cargo-in-transit' });
    expect(read('pip').actions.cancel).toEqual({ allowed: false, reason: 'material-consumed' });
    expect(read('pip').assignments.pip.allowed).toBe(false);
  });
});

it('restoration pause persists across a session save', () => {
  const session = new CrewSession(createModularHome());
  expect(session.requestRestoration('storage')).toBe(true);
  expect(session.setRestorationPaused('storage', true)).toBe(true);
  const saved = session.snapshot();
  const restored = new CrewSession(createModularHome());
  restored.restore(saved);
  expect(restored.restoration.active).toBe(false);
  expect(restored.restorationRows[0]?.capabilities.actions.resume.allowed).toBe(true);
  expect(restored.setRestorationPaused('storage', false)).toBe(true);
  expect(restored.restoration.active).toBe(true);
});

it('production priority capabilities match the real queue and preserve state in session saves', () => {
  const session = new CrewSession(createHome(), undefined, 1);
  expect(session.requestSmeltIron('A')).toBe(true);
  expect(session.requestSmeltIron('B')).toBe(true);
  expect(session.productionRows[1]?.capabilities.actions.moveUp.allowed).toBe(true);
  expect(session.cycleProductionPriority('B')).toBe(true);
  expect(session.productionRows[0]?.id).toBe('B');
  expect(session.productionRows[0]?.priority).toBe('high');
  expect(session.productionRows[0]?.capabilities.actions.moveDown.allowed).toBe(false);
  const restored = new CrewSession(createHome());
  restored.restore(session.snapshot());
  expect(restored.productionRows[0]?.priority).toBe('high');
  expect(restored.ironOre.reserved).toBe(1);
});

it('restoration priority and reorder select physical work without changing its reservations', () => {
  const world = createModularHome();
  world.lockedRooms?.delete('storage');
  for (const door of world.doors) {
    if (door.roomIds.includes('storage')) door.open = true;
  }
  const inventory = new Inventory({ ironOre: 0, ironBar: 0, scrap: 5 });
  const restoration = new RoomRestoration(world, inventory);
  const travel = new Journey(world);
  expect(restoration.request('smelter')).toBe(true);
  expect(restoration.request('collection')).toBe(true);
  expect(restoration.moveOrder('collection', -1)).toBe(true);
  expect(restoration.destination(travel)?.id).toBe('restore:collection:collect');
  expect(restoration.setPriority('smelter', 'high')).toBe(true);
  expect(restoration.destination(travel)?.id).toBe('restore:smelter:collect');
  const saved = restoration.snapshot();
  const next = new RoomRestoration(world, new Inventory({ ironOre: 0, ironBar: 0, scrap: 5 }));
  next.restore(saved);
  expect(next.rows[0]?.priority).toBe('high');
  expect(inventory.view('scrap').reserved).toBe(5);
  expect(next.destination(travel)?.id).toBe('restore:smelter:collect');
});
