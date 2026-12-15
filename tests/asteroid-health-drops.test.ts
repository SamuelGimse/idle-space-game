import {
  deepStrictEqual,
  equal,
  ok,
  throws,
} from 'node:assert';

import {
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  type CannonContext,
  MiningCannon,
} from '../src/sim/miningCannon.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  Universe,
} from '../src/sim/universe.ts';

function create() {
  const universe = new Universe(true);
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  return { universe, inventory, cannon: new MiningCannon(universe, inventory, true) };
}

function context(universe: Universe, id = 'asteroid'): CannonContext {
  const target = universe.target(id);
  ok(target);
  return {
    muzzle: { x: target.position.x - target.radius - 20, y: target.position.y },
    operational: true,
    grantedWatts: 100,
    tuning: { targetId: id, spreadDegrees: 0 },
  };
}

function beam(cannon: MiningCannon, ready: CannonContext, damage = 1): void {
  cannon.tick(1 / 30, { ...ready, tuning: { ...ready.tuning, beam: true, damage: damage * 30 } });
}

test('real nonlethal hits shed ore at the surface in proportion to lost health', () => {
  const { universe, inventory, cannon } = create();
  const ready = context(universe);
  const asteroid = universe.target('asteroid');
  ok(asteroid);
  const impacts: boolean[] = [];
  cannon.onImpact = (hit) => impacts.push(hit.shattered);
  for (let step = 0; step < 200 && impacts.length < 2; step++) cannon.tick(1 / 30, ready);
  deepStrictEqual(impacts, [false, false]);
  equal(cannon.health('asteroid'), 2);
  equal(cannon.healthBar(asteroid), 0.5);
  equal(cannon.fragmentCount, 4);
  equal(universe.remaining('asteroid'), 4);
  equal(inventory.view('ironOre').total, 0, 'Drops must still travel through the collector');
  for (const fragment of cannon.fragments) {
    ok(
      Math.hypot(
        fragment.position.x - asteroid.position.x,
        fragment.position.y - asteroid.position.y,
      ) > asteroid.radius,
    );
    ok(fragment.velocity.x < 0, 'Ore moves outward from the impacted side');
  }
  deepStrictEqual(
    MiningCannon.fromSnapshot(universe, inventory, cannon.snapshot(), true).snapshot(),
    cannon.snapshot(),
  );
});

test('fractional beam damage accrues whole ore units without exhausting a living rich asteroid', () => {
  const { universe, inventory, cannon } = create();
  const id = 'industry:starter:iron-field';
  const asteroid = universe.target(id);
  ok(asteroid);
  const ready = context(universe, id);
  equal(cannon.health(id), asteroid.stock * 2);
  for (let step = 0; step < 59; step++) beam(cannon, ready, 1 / 30);
  equal(cannon.fragmentCount, 0);
  beam(cannon, ready, 1 / 30);
  equal(cannon.fragmentCount, 1);
  const loaded = MiningCannon.fromSnapshot(universe, inventory, cannon.snapshot(), true);
  for (let step = 60; step < asteroid.stock * 30; step++) beam(loaded, ready, 1 / 30);
  ok(Math.abs((loaded.health(id) ?? 0) - asteroid.stock) < 1e-6);
  equal(loaded.fragmentCount, Math.floor(asteroid.stock / 2));
  beam(loaded, ready, 10_000);
  equal(loaded.health(id), 0);
  equal(universe.remaining(id), 0);
  equal(loaded.fragmentCount, asteroid.stock);
  beam(loaded, ready, 10_000);
  equal(
    loaded.fragmentCount,
    asteroid.stock,
    'An overkill or subsequent beam cannot replay the yield',
  );
});

test('delivering early drops and reloading retains identities until the final harvest', () => {
  const { universe, inventory, cannon } = create();
  const ready = context(universe);
  beam(cannon, ready);
  const early = cannon.fragments.map(({ id }) => id);
  const first = cannon.fragments[0];
  ok(first);
  const captured = cannon.tick(1 / 30, {
    ...ready,
    operational: false,
    capture: { ids: early, intake: first.position, speed: 10_000 },
  });
  deepStrictEqual(captured.sort(), early.sort());
  deepStrictEqual([...cannon.retireDelivered(early[0] ?? '', new Set(early))].sort(), early.sort());
  equal(cannon.activeFragments, 0, 'Delivered drops free registry space before the asteroid dies');
  equal(cannon.retiredDelivered, 2);
  const restoredUniverse = new Universe(true);
  restoredUniverse.restore(universe.snapshot());
  const restored = MiningCannon.fromSnapshot(restoredUniverse, inventory, cannon.snapshot(), true);
  beam(restored, ready);
  const partial = restored.snapshot();
  deepStrictEqual(
    MiningCannon.fromSnapshot(restoredUniverse, inventory, partial, true).snapshot(),
    partial,
  );
  const active = partial.fragments[0];
  ok(active);
  throws(
    () =>
      MiningCannon.fromSnapshot(
        restoredUniverse,
        inventory,
        {
          ...partial,
          fragments: [{ ...active, id: early[0] ?? '', ordinal: 0 }, ...partial.fragments.slice(1)],
        },
        true,
      ),
    /Invalid fragment/,
  );
  beam(restored, ready, 100);
  equal(restored.health('asteroid'), 0);
  equal(restored.fragmentCount, 6);
  const all = [...early, ...restored.fragments.map(({ id }) => id)];
  equal(new Set(all).size, 8);
  deepStrictEqual(restored.snapshot().emitted, [['asteroid', 8]]);
  const remaining = restored.fragments[0];
  ok(remaining);
  for (let step = 0; step < 300 && restored.fragmentCount; step++)
    restored.tick(1 / 30, {
      ...ready,
      operational: false,
      capture: { ids: all, intake: remaining.position, speed: 10_000 },
    });
  equal(restored.retireDelivered(all[2] ?? '', new Set(all)).length, 6);
  equal(restored.retiredDelivered, 8);
  equal(restored.activeFragments, 0);
  deepStrictEqual(
    MiningCannon.fromSnapshot(restoredUniverse, inventory, restored.snapshot(), true).snapshot(),
    restored.snapshot(),
  );
});

test('other miners and extraction reservations share the same finite ore budget', () => {
  const { universe, inventory, cannon } = create();
  const ready = context(universe);
  ok(universe.consume('asteroid'));
  ok(universe.consume('asteroid'));
  beam(cannon, ready);
  equal(cannon.fragmentCount, 1);
  equal(universe.reserveExtraction('mining-drone:1', 'asteroid'), true);
  beam(cannon, ready);
  equal(cannon.health('asteroid'), 3);
  equal(cannon.fragmentCount, 1);
  ok(universe.takeExtraction('mining-drone:1'));
  beam(cannon, ready);
  equal(cannon.health('asteroid'), 2);
  equal(cannon.fragmentCount, 2);
  beam(cannon, ready, 100);
  equal(cannon.fragmentCount, 5);
  equal(universe.remaining('asteroid'), 0);
  deepStrictEqual(
    MiningCannon.fromSnapshot(universe, inventory, cannon.snapshot(), true).snapshot(),
    cannon.snapshot(),
  );
});

test('simultaneous salvo impacts stop at the original resource total', () => {
  const { universe, inventory, cannon } = create();
  const ready = context(universe);
  const salvo = { ...ready, tuning: { ...ready.tuning, salvo: 8 } };
  for (let step = 0; step < 60; step++) cannon.tick(1 / 30, salvo);
  equal(cannon.health('asteroid'), 0);
  equal(cannon.fragmentCount, 8);
  equal(new Set(cannon.fragments.map(({ id }) => id)).size, 8);
  equal(inventory.view('ironOre').total, 0);
  equal(universe.remaining('asteroid'), 0);
});

test('older partial damage resumes without changing the saved state or granting inventory', () => {
  const { universe, inventory, cannon } = create();
  const old = { ...cannon.snapshot(), version: 3 as const, damage: [['asteroid', 2] as const] };
  const loaded = MiningCannon.fromSnapshot(universe, inventory, old, true);
  equal(loaded.health('asteroid'), 2);
  equal(loaded.fragmentCount, 0);
  equal(inventory.view('ironOre').total, 0);
  beam(loaded, context(universe));
  equal(loaded.health('asteroid'), 1);
  equal(loaded.fragmentCount, 6);
  equal(universe.remaining('asteroid'), 2);
});

test('partial emission saves reject missing health, unconsumed ore and older schema versions', () => {
  const { universe, inventory, cannon } = create();
  beam(cannon, context(universe));
  const saved = cannon.snapshot();
  throws(
    () => MiningCannon.fromSnapshot(universe, inventory, { ...saved, damage: [] }, true),
    /Invalid emitted ore/,
  );
  throws(
    () => MiningCannon.fromSnapshot(universe, inventory, { ...saved, version: 3 }, true),
    /Invalid emitted ore/,
  );
  throws(
    () => MiningCannon.fromSnapshot(new Universe(true), inventory, saved, true),
    /Invalid emitted ore/,
  );
  throws(
    () =>
      MiningCannon.fromSnapshot(
        universe,
        inventory,
        { ...saved, damage: [['asteroid', 3.5]] },
        true,
      ),
    /Invalid emitted ore/,
  );
});

test('a complete compact session round-trips a living asteroid and its loose ore', () => {
  const createSession = () =>
    new CrewSession(createStarterHome(false), undefined, 0, false, true, true);
  const session = createSession();
  ok(session.mining);
  beam(session.mining.cannon, context(session.systems.universe));
  equal(session.systems.universe.remaining('asteroid'), 6);
  const saved = session.snapshot();
  const loaded = createSession();
  loaded.restore(saved);
  deepStrictEqual(loaded.snapshot().mining, saved.mining);
  equal(loaded.systems.universe.remaining('asteroid'), 6);
  equal(loaded.mining?.cannon.health('asteroid'), 3);
  equal(loaded.mining?.cannon.fragmentCount, 2);
});
