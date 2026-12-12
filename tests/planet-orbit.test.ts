import {
  ok,
} from 'node:assert/strict';

import {
  expect,
  test,
} from 'vitest';

import {
  createModularHome,
} from '../src/content/home.ts';
import {
  planFlight,
} from '../src/sim/exploration.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

const homePlanet = 'sector:0:0:planet';
const giantPlanet = 'sector:4:20:planet';

function ship(): CrewSession {
  return new CrewSession(createModularHome(false), undefined, 0);
}

function near(id: string): CrewSession {
  const session = ship();
  const target = session.systems.target(id);
  ok(target);
  session.systems.universe.observe(id);
  const position = planFlight(
    { x: target.position.x - target.radius - 900, y: target.position.y },
    id,
    session.systems.hull,
    [target],
  ).at(-1);
  ok(position);
  const saved = session.snapshot();
  session.restore({ ...saved, systems: { ...saved.systems, position } });
  return session;
}

test('an orbital probe requires staying in orbit through return, including after reloading', () => {
  const session = near(homePlanet);
  expect(session.enterOrbit('asteroid')).toBe(false);
  expect(session.mineTarget(homePlanet)).toBe(false);
  expect(session.enterOrbit(homePlanet)).toBe(true);
  expect(session.mineTarget(homePlanet)).toBe(true);
  session.tick(30);
  expect(session.flightReadout.probe?.remaining).toBe(90);
  expect(session.setFlightKey('Space', true)).toBe(true);
  expect(session.flightReadout.probe).toBeNull();
  expect(session.ironOre.total).toBe(0);
  session.tick(4);
  expect(session.enterOrbit(homePlanet)).toBe(true);
  expect(session.mineTarget(homePlanet)).toBe(true);
  session.tick(45);
  const copy = ship();
  copy.restore(session.snapshot());
  expect(copy.flightReadout.probe?.remaining).toBe(75);
  copy.tick(74);
  expect(copy.ironOre.total).toBe(0);
  expect(copy.flightReadout.probe?.remaining).toBe(1);
  copy.tick(1);
  expect(copy.flightReadout.probe).toBeNull();
  expect(copy.ironOre.total).toBe(1);
  expect(copy.systems.orbitTarget).toBe(homePlanet);
});

test.each([homePlanet, giantPlanet])(
  'the ship completes a full orbit around %s and continues',
  (id) => {
    const { systems } = near(id);
    expect(systems.enterOrbit(id)).toBe(true);
    systems.tick(10, false);
    const path = systems.orbitPath;
    ok(path);
    const { radius } = path;
    function bearing(): number {
      const center = systems.target(id)?.position;
      ok(center);
      const position = systems.position;
      expect(Math.hypot(position.x - center.x, position.y - center.y)).toBeCloseTo(radius, 5);
      return Math.atan2(position.y - center.y, position.x - center.x);
    }
    let angle = bearing();
    let sweep = 0;
    const lap = (radius * Math.PI * 2) / 86;
    for (let seconds = 0; seconds < lap + 20; seconds += 20) {
      systems.tick(20, false);
      const next = bearing();
      sweep += (next - angle + 2 * Math.PI) % (2 * Math.PI);
      angle = next;
    }
    expect(sweep).toBeGreaterThan(2 * Math.PI);
    expect(systems.collisions).toBe(0);
    expect(systems.orbitTarget).toBe(id);
  },
  15000,
);
