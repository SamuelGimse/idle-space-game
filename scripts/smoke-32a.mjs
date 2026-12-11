import {
  strict as assert,
} from 'node:assert';
import {
  test,
} from 'node:test';

import {
  createHome,
} from '../src/content/home.ts';
import {
  planConstruction,
  replaceGeometry,
  suggestedPlacement,
} from '../src/sim/constructionLayout.ts';
import {
  canOccupy,
  interactionGap,
  planFlight,
  safeFlight,
  spaceTargets,
  targetGap,
} from '../src/sim/exploration.ts';
import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  collisionParts,
  distanceToHull,
  shipAnchor,
  tilePosition,
} from '../src/sim/shipGeometry.ts';

function flyTo(session, id) {
  session.setCourse(id);
  for (let step = 0; step < 3000 && session.systems.autoTarget; step++) {
    session.systems.tick(0.1, false);
    assert.ok(canOccupy(session.systems.position, session.systems.hull));
  }
  assert.equal(session.systems.autoTarget, null);
  assert.ok(session.systems.withinRange(id));
}

function reload(session) {
  const copy = new CrewSession(createHome());
  copy.restore(session.snapshot());
  return copy;
}

test('32a: standard game can salvage once without resetting or receiving another coffin', () => {
  let session = new CrewSession(createHome(), undefined, 20);
  assert.equal(session.salvageWreck(), null);
  assert.ok(session.exploration.coffinFound);
  flyTo(session, 'wreck');
  assert.equal(session.canRecoverCoffin, false);
  assert.equal(session.canSalvageWreck, true);
  assert.equal(session.salvageWreck(), 'ore');
  assert.equal(session.ironOre.total, 21);
  assert.equal(session.salvageWreck(), null);
  session = reload(session);
  assert.equal(session.ironOre.total, 21);
  assert.equal(session.salvageWreck(), null);
  assert.equal(session.exploration.wreckSalvaged, true);
});

test('32a: expedition salvage gives only the missing coffin; legacy recovered save is not salvageable again', () => {
  let session = new CrewSession(createHome(), undefined, 20);
  session.beginExpedition();
  flyTo(session, 'wreck');
  assert.equal(session.salvageWreck(), 'coffin');
  assert.equal(session.ironOre.total, 0);
  assert.equal(session.salvageWreck(), null);
  const legacy = session.snapshot();
  delete legacy.exploration.wreckSalvaged;
  session = new CrewSession(createHome());
  session.restore(legacy);
  assert.equal(session.exploration.wreckSalvaged, true);
  assert.equal(session.canSalvageWreck, false);
});

test('32a: released manual flight controls permit salvage without resetting the game', () => {
  const session = new CrewSession(createHome(), undefined, 20);
  flyTo(session, 'wreck');
  session.toggleManualFlight();
  session.systems.setKey('KeyD', true);
  assert.equal(session.canSalvageWreck, false);
  session.systems.setKey('KeyD', false);
  assert.equal(session.canSalvageWreck, true);
  assert.equal(session.salvageWreck(), 'ore');
  assert.equal(session.systems.manualRequested, false);
});

test('32a: hull has solid rooms and solar wings, empty concave bays, and clipped bow corners', () => {
  const world = createHome();
  const hull = collisionParts(world);
  const engine = tilePosition(world.rooms.find((room) => room.id === 'engine'));
  const cockpit = tilePosition(world.rooms.find((room) => room.id === 'cockpit'));
  assert.equal(distanceToHull({ x: 0, y: 0 }, hull), 0);
  assert.equal(
    distanceToHull({ x: engine.x + 16 - shipAnchor.x, y: engine.y - 50 - shipAnchor.y }, hull),
    0,
  );
  assert.equal(
    distanceToHull({ x: cockpit.x + 135 - shipAnchor.x, y: cockpit.y + 40 - shipAnchor.y }, hull),
    0,
  );
  assert.ok(
    distanceToHull({ x: cockpit.x + 135 - shipAnchor.x, y: cockpit.y - 15 - shipAnchor.y }, hull) >
      5,
  );
  const wreck = spaceTargets[0];
  const position = { x: wreck.position.x - 230, y: wreck.position.y + 130 };
  assert.ok(
    Math.hypot(position.x - wreck.position.x, position.y - wreck.position.y) < 340 + wreck.radius,
  );
  assert.ok(targetGap(position, 'wreck', hull) > 0);
  assert.ok(canOccupy(position, hull));
  const start = { x: position.x, y: position.y + 200 };
  assert.deepEqual(safeFlight(start, position, hull), position);
});

test('32a: continuous swept collision prevents tunneling, docking succeeds from eight directions', () => {
  const hull = collisionParts(createHome());
  for (const target of spaceTargets) {
    for (let index = 0; index < 8; index++) {
      const angle = (index * Math.PI) / 4;
      const start = {
        x: target.position.x + Math.cos(angle) * 600,
        y: target.position.y + Math.sin(angle) * 600,
      };
      if (!canOccupy(start, hull)) continue;
      const end = {
        x: target.position.x - Math.cos(angle) * 600,
        y: target.position.y - Math.sin(angle) * 600,
      };
      const contact = safeFlight(start, end, hull);
      assert.ok(canOccupy(contact, hull));
      assert.ok(spaceTargets.some((item) => targetGap(contact, item.id, hull) < 1e-3));
      const route = planFlight(start, target.id, hull);
      assert.ok(route.length || targetGap(start, target.id, hull) <= interactionGap);
      let point = start;
      for (const waypoint of route) {
        assert.deepEqual(safeFlight(point, waypoint, hull), waypoint);
        point = waypoint;
      }
      assert.ok(targetGap(point, target.id, hull) <= interactionGap + 1e-5);
    }
  }
});

test('32a: completed geometry immediately changes collider and cannot install a module into an obstacle', () => {
  const world = createHome();
  const systems = new ShipSystems(world);
  const original = systems.hull;
  const placement = suggestedPlacement(world, 'workshop', 'test');
  assert.ok(placement);
  const plan = planConstruction(world, { ...placement, id: 'test', kind: 'workshop' });
  assert.ok(plan);
  const position = tilePosition(plan.room);
  const point = {
    x: position.x + plan.room.width * 8 - shipAnchor.x,
    y: position.y + plan.room.height * 8 - shipAnchor.y,
  };
  assert.ok(distanceToHull(point, original) > 0);
  assert.equal(distanceToHull(point, collisionParts(plan.ship)), 0);
  // Find a location where a circular obstacle fits in old empty space but intersects the module.
  const wreck = spaceTargets[0];
  let obstruction;
  for (let y = point.y - 100; y <= point.y + 100 && !obstruction; y += 4) {
    for (let x = point.x - 100; x <= point.x + 100; x += 4) {
      const candidate = { x: wreck.position.x - x, y: wreck.position.y - y };
      if (canOccupy(candidate, original) && !canOccupy(candidate, collisionParts(plan.ship))) {
        obstruction = candidate;
        break;
      }
    }
  }
  assert.ok(obstruction);
  systems.restore({ ...systems.snapshot(), position: obstruction });
  assert.equal(systems.canInstall(plan.ship), false);
  systems.restore(undefined);
  assert.equal(systems.canInstall(plan.ship), true);
  replaceGeometry(world, plan.ship);
  assert.notEqual(systems.hull, original);
  assert.equal(distanceToHull(point, systems.hull), 0);
});

test('32a: previous center-radius flight route is replanned and old non-overlapping position is preserved', () => {
  const session = new CrewSession(createHome(), undefined, 20);
  const legacy = session.snapshot();
  delete legacy.exploration.wreckSalvaged;
  legacy.systems.autoTarget = 'wreck';
  legacy.systems.autoRoute = [{ x: 688, y: -120 }];
  session.restore(legacy);
  assert.deepEqual(session.systems.position, { x: 0, y: 0 });
  // A previous stop can be just outside the new surface-based interaction range.
  flyTo(session, 'wreck');
  assert.ok(session.canSalvageWreck);
});
