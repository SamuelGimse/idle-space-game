import {
  expect,
  it,
} from 'vitest';

import {
  createStarterHome,
  stationFor,
} from '../src/content/home.ts';
import {
  ActorGroup,
} from '../src/sim/actorGroup.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  Journey,
} from '../src/sim/journey.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  buildShip,
  tileKey,
} from '../src/sim/ship.ts';
import {
  TransportBot,
} from '../src/sim/transportBot.ts';
import {
  createWorld,
} from '../src/sim/world.ts';

function compactSession(ore = 0): CrewSession {
  return new CrewSession(createStarterHome(false), undefined, ore);
}

it('gives Pip and manufactured robots five times the starting range and preserves saved charge', () => {
  for (const workerId of ['primary', 'machine:utility']) {
    const world = {
      ...createWorld(buildShip([{ id: 'main-corridor', x: 0, y: 0, width: 30, height: 3 }]), {
        x: 2,
        y: 1,
      }),
      starterDeck: true as const,
    };
    const production = new ProductionOrders();
    const bot = new TransportBot(world, production, () => false, workerId);
    const initial = bot.snapshot().batteryCharge;
    const destination = {
      id: 'battery-range-test',
      tiles: [{ x: 22, y: 1 }],
      facing: 'east' as const,
    };
    for (let step = 0; step < 600 && bot.travel.position.x !== 22; step++) {
      bot.tick(simulationStep, { destination, holding: false, arrive: () => false });
    }
    expect(bot.travel.position).toEqual({ x: 22, y: 1 });
    expect(initial).toBe(120);
    expect(bot.snapshot().batteryCharge).toBeCloseTo(116, 6);
    const saved = bot.snapshot();
    const restored = new TransportBot(world, production, () => false, workerId);
    restored.restore(saved);
    expect(restored.snapshot()).toEqual(saved);
    expect(restored.chargeRatio).toBeCloseTo(116 / 120, 6);
  }
});

it('combines the new starting endurance with existing robot efficiency upgrades', () => {
  const world = {
    ...createWorld(buildShip([{ id: 'main-corridor', x: 0, y: 0, width: 30, height: 3 }]), {
      x: 2,
      y: 1,
    }),
    starterDeck: true as const,
  };
  const bot = new TransportBot(world, new ProductionOrders());
  bot.efficiency = () => 0.5;
  const destination = {
    id: 'battery-upgrade-test',
    tiles: [{ x: 22, y: 1 }],
    facing: 'east' as const,
  };
  for (let step = 0; step < 600 && bot.travel.position.x !== 22; step++) {
    bot.tick(simulationStep, { destination, holding: false, arrive: () => false });
  }
  expect(bot.travel.position).toEqual({ x: 22, y: 1 });
  expect(bot.snapshot().batteryCharge).toBeCloseTo(118, 6);
});

function until(session: CrewSession, ready: () => boolean): void {
  for (let step = 0; step < 180 / simulationStep && !ready(); step++) {
    session.tick(simulationStep);
  }
  expect(ready(), session.status).toBe(true);
}

function commissionPip(session: CrewSession): void {
  session.director.setClock(420);
  expect(session.botAvailable).toBe(false);
  expect(session.requestRestoration('pip')).toBe(false);
  for (let count = 1; count <= 3; count++) {
    expect(session.requestSmeltIron('repair-material-' + count)).toBe(true);
    until(session, () => session.ironBars.total === count);
    expect(session.roomReadout('pip').canOrder).toBe(count === 3);
  }
  expect(session.requestRestoration('pip')).toBe(true);
  expect(session.requestRestoration('pip')).toBe(false);
  until(session, () => session.botAvailable);
  expect(session.ironBars.total).toBe(0);
}

it('starts with damaged Pip in Cargo and resumes a paid 60-second Workshop repair', () => {
  const fresh = new CrewSession(createStarterHome());
  const cargo = stationFor('robotDock', fresh.bot.travel.ship);
  expect(fresh.damagedPip?.position).toEqual(cargo?.tiles[0]);
  expect(fresh.roomReadout('pip').prerequisites).toContain('Workshop');

  let session = compactSession();
  const initial = session.snapshot();
  session.restore({
    ...initial,
    production: { ...initial.production, stock: { ...initial.production.stock, ironBar: 3 } },
  });
  session.director.setClock(540);
  expect(session.roomReadout('pip')).toMatchObject({ seconds: 60, required: 3 });
  expect(session.requestRestoration('pip')).toBe(true);
  expect(session.ironBars.reserved).toBe(3);
  until(session, () => session.damagedPip?.carried === true);
  expect(session.ironBars.total).toBe(0);
  const inTransit = session.snapshot();
  session = compactSession();
  session.restore(inTransit);
  expect(session.damagedPip?.carried).toBe(true);
  until(session, () => (session.restorationWeld?.progress ?? 0) >= 0.25);
  const midWeld = session.snapshot();
  expect(session.damagedPip?.position).toEqual({ x: 26, y: 22 });
  session = compactSession();
  session.restore(midWeld);
  expect(session.snapshot()).toEqual(midWeld);
  until(session, () => (session.restorationWeld?.progress ?? 0) >= 59 / 60);
  expect(session.botAvailable).toBe(false);
  until(session, () => session.botAvailable);
  expect(session.ironBars.total).toBe(0);
  expect(session.damagedPip).toBeNull();
});

it('keeps the cost and destination of a legacy Pip job already in a checkpoint', () => {
  const session = compactSession();
  const old = session.snapshot();
  if (!old.restoration) throw new Error('Missing restoration state');
  session.restore({
    ...old,
    production: { ...old.production, stock: { ...old.production.stock, ironBar: 1 } },
    restoration: { ...old.restoration, orders: [{ roomId: 'pip', progress: 0, collected: false }] },
  });
  session.director.setClock(540);
  expect(session.roomReadout('pip')).toMatchObject({ seconds: 18, required: 1 });
  expect(session.ironBars.reserved).toBe(1);
  until(session, () => session.botAvailable);
  expect(session.bot.travel.position).toEqual(
    stationFor('robotDock', session.travel.ship)?.tiles[0],
  );
});

it('repairs Pip in the Workshop and keeps its ore under single custody across low-charge reload', () => {
  let session = compactSession(4);
  commissionPip(session);
  expect(session.bot.travel.position).toEqual({ x: 26, y: 22 });
  expect(session.bot.status).toContain('Battery 100%');
  expect(session.setTransportPolicy('auto')).toBe(true);
  expect(session.requestSmeltIron('pip-load')).toBe(true);
  until(session, () => session.botCargo === 'ironOre');
  expect(session.callumCargo).toBeNull();
  expect(session.ironOre.total).toBe(0);
  const carried = session.snapshot();
  expect(carried.production.orders.find((order) => order.id === 'pip-load')?.status).toBe(
    'carrying-ore',
  );
  carried.pip.batteryCharge = 0;
  session = compactSession();
  session.restore(carried);
  expect(session.botCargo).toBe('ironOre');
  expect(session.assignTransport('pip-load', 'callum')).toBe(false);
  until(session, () => session.furnaceReadout.ore === 1);
  expect(session.botCargo).toBeNull();
  expect(session.furnaceReadout.ore).toBe(1);
  until(session, () => session.ironBars.total === 1);
  expect(session.furnaceReadout.ore).toBe(0);
  expect(session.ironOre.total).toBe(0);
});

it('brings low-charge Pip to the nearest reachable charger, waits for power and resumes an old save', () => {
  const session = compactSession(3);
  commissionPip(session);
  const nearestDock = stationFor('robotDockTwo', session.bot.travel.ship);
  const chargerTile = nearestDock?.tiles[0];
  if (!chargerTile) throw new Error('Missing secondary charger');
  const before = session.snapshot();
  before.pip.batteryCharge = 15;
  before.pip.travel = {
    ...before.pip.travel,
    position: chargerTile,
    order: null,
    stepEnd: null,
    progress: 0,
  };
  before.systems.solarEnabled = false;
  before.systems.batteryCharge = 0;
  session.restore(before);
  session.tick(1);
  expect(session.bot.travel.position).toEqual(chargerTile);
  expect(session.bot.canTakeLoad).toBe(false);
  expect(session.bot.status).toContain('Waiting for charger power');
  expect(session.bot.charging).toBe(false);
  expect(session.snapshot().pip.batteryCharge).toBe(15);

  session.systems.solarEnabled = true;
  session.tick(1);
  expect(session.bot.status).toContain('Charging');
  expect(session.bot.charging).toBe(true);
  expect(session.snapshot().pip.batteryCharge).toBeCloseTo(17);
  const charging = session.snapshot();
  const restored = compactSession();
  restored.restore(charging);
  expect(restored.snapshot()).toEqual(charging);
  expect(restored.bot.canTakeLoad).toBe(false);
  until(restored, () => restored.bot.canTakeLoad);
  expect(restored.bot.charging).toBe(false);
  expect(restored.bot.status).toContain('Battery 100%');

  const previousVersion = structuredClone(charging);
  delete previousVersion.pip.batteryCharge;
  restored.restore(previousVersion);
  restored.tick(simulationStep);
  expect(restored.bot.canTakeLoad).toBe(true);
  expect(restored.bot.status).toContain('Battery 100%');
});

it('waits outside a sealed charger room and walks in once a route opens', () => {
  const session = compactSession(3);
  commissionPip(session);
  const ship = session.bot.travel.ship;
  const cargoDoor = ship.doors.find((door) => door.roomIds.includes('storage'));
  const spine = ship.rooms.find((room) => room.id === 'main-corridor');
  if (!cargoDoor || !spine) throw new Error('Missing cargo access');
  const waiting = session.snapshot();
  waiting.pip.batteryCharge = 24;
  waiting.pip.travel = {
    ...waiting.pip.travel,
    position: { x: spine.x + 2, y: spine.y + 1 },
    order: null,
    stepEnd: null,
    progress: 0,
  };
  const savedDoor = waiting.doors.find((door) => door.id === cargoDoor.id);
  if (!savedDoor) throw new Error('Missing cargo door in save');
  savedDoor.open = false;
  session.restore(waiting);
  session.tick(2);
  expect(session.bot.status).toContain('Waiting for a reachable charger');
  expect(session.bot.travel.position).toEqual(waiting.pip.travel.position);
  expect(session.snapshot().pip.batteryCharge).toBe(24);
  expect(session.toggleDoor(cargoDoor)).toBe(true);
  until(session, () => session.bot.status.startsWith('Charging'));
  expect(session.bot.travel.position).not.toEqual(waiting.pip.travel.position);
  expect(session.bot.canTakeLoad).toBe(false);
});

it('gets two oncoming actors through the same doorway without overlapping reservations', () => {
  const ship = buildShip([
    { id: 'left', x: 0, y: 0, width: 4, height: 3 },
    { id: 'right', x: 5, y: 0, width: 4, height: 3 },
  ]);
  const doorway = ship.doors[0];
  if (!doorway) throw new Error('Missing shared doorway');
  doorway.open = true;
  const leftStart = { x: 2, y: 1 };
  const rightStart = { x: 6, y: 1 };
  const world = createWorld(ship, leftStart);
  const left = new Journey(world);
  const right = new Journey(world, { id: 'ellie', name: 'Ellie', speed: 2, position: rightStart });
  const traffic = new ActorGroup(world);
  traffic.add(left);
  traffic.add(right);
  left.go({ id: 'east', tiles: [rightStart], facing: 'east' });
  right.go({ id: 'west', tiles: [leftStart], facing: 'west' });
  for (
    let step = 0;
    step < 300 && (left.state !== 'arrived' || right.state !== 'arrived');
    step++
  ) {
    traffic.update();
    left.tick(simulationStep);
    right.tick(simulationStep);
    const reserved = [...left.reservedTiles, ...right.reservedTiles].map(tileKey);
    expect(new Set(reserved).size).toBe(reserved.length);
  }
  expect(left.position).toEqual(rightStart);
  expect(right.position).toEqual(leftStart);
});
