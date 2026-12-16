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
  cannonLevel,
  cannonLevels,
} from '../src/content/miningCannonCatalog.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  type CannonContext,
  MiningCannon,
  projectileContact,
} from '../src/sim/miningCannon.ts';
import {
  Universe,
} from '../src/sim/universe.ts';

const ready: CannonContext = {
  muzzle: { x: 1754, y: 700 },
  operational: true,
  grantedWatts: 30,
};

function advance(cannon: MiningCannon, seconds: number, context = ready): void {
  for (let tick = 0; tick < Math.round(seconds * 30); tick++) cannon.tick(1 / 30, context);
}

function create(bars = 0) {
  const universe = new Universe();
  const inventory = new Inventory({ ironOre: 0, ironBar: bars });
  return { universe, inventory, cannon: new MiningCannon(universe, inventory) };
}

test('feedback reports confirmed impacts and final shatter once, without crediting storage', () => {
  const { cannon, universe, inventory } = create();
  const hits: { id: number; shattered: boolean }[] = [];
  cannon.onImpact = (impact) => hits.push({ id: impact.id, shattered: impact.shattered });
  advance(cannon, 120);
  ok(hits.length > 0);
  equal(new Set(hits.map((hit) => hit.id)).size, hits.length);
  equal(hits.filter((hit) => hit.shattered).length, 1);
  equal(inventory.view('ironOre').total, 0);
  const restored = MiningCannon.fromSnapshot(universe, inventory, cannon.snapshot());
  const replay: number[] = [];
  restored.onImpact = (impact) => replay.push(impact.id);
  advance(restored, 1, { ...ready, grantedWatts: 0 });
  equal(replay.length, 0);
});

test('starter is automatic, slow, short ranged and has large deterministic spread', () => {
  const { cannon } = create();
  equal(cannon.level, 1);
  equal(cannon.automaticEnabled, true);
  equal(cannon.settings.range, 160);
  equal(cannon.settings.cooldownSeconds, 15);
  equal(cannon.settings.spreadDegrees, 65);
  advance(cannon, 1, { ...ready, muzzle: { x: 0, y: 0 } });
  equal(cannon.snapshot().nextShotId, 1);
  advance(cannon, 1);
  equal(cannon.snapshot().nextShotId, 2);
  equal(cannon.health('asteroid'), 3);
  advance(cannon, 14.1);
  equal(cannon.snapshot().nextShotId, 3);
  advance(cannon, 1);
  equal(cannon.health('asteroid'), 3);
});

test('compact bow cannons fire three seconds apart and normalize an older recharge', () => {
  const universe = new Universe(true);
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  const cannon = new MiningCannon(universe, inventory, true);
  equal(cannon.settings.cooldownSeconds, 3);
  advance(cannon, 1 / 30);
  equal(cannon.snapshot().nextShotId, 2);
  equal(cannon.cooldownRemaining, 3);
  advance(cannon, 89 / 30);
  equal(cannon.snapshot().nextShotId, 2);
  advance(cannon, 1 / 30);
  equal(cannon.snapshot().nextShotId, 3);
  // Older partial hits retained all ore inside the asteroid.
  const oldUniverse = new Universe(true);
  const old = {
    ...cannon.snapshot(),
    version: 2 as const,
    cooldown: 7.5,
    emitted: [],
    fragments: [],
  };
  const loaded = MiningCannon.fromSnapshot(oldUniverse, inventory, old, true);
  equal(loaded.cooldownRemaining, 1.5);
  equal(loaded.recharge, 0.5);
  deepStrictEqual(
    MiningCannon.fromSnapshot(oldUniverse, inventory, loaded.snapshot(), true).snapshot(),
    loaded.snapshot(),
  );
  throws(() =>
    MiningCannon.fromSnapshot(oldUniverse, inventory, { ...old, cooldown: 15.01 }, true));
  throws(() => MiningCannon.fromSnapshot(oldUniverse, inventory, { ...old, version: 3 }, true));
  for (let level = 2; level <= 100; level++)
    ok(cannonLevel(level, true).cooldownSeconds < cannonLevel(level - 1, true).cooldownSeconds);
});

test('power, disabled and unrestored states do not fire; in-flight shots continue', () => {
  const { cannon, universe, inventory } = create();
  advance(cannon, 2, { ...ready, grantedWatts: 29 });
  advance(cannon, 2, { ...ready, operational: false });
  cannon.setAutomatic(false);
  advance(cannon, 2);
  equal(cannon.snapshot().nextShotId, 1);
  cannon.setAutomatic(true);
  advance(cannon, 1 / 30);
  equal(cannon.projectiles.length, 1);
  for (let tick = 0; tick < 30 && cannon.impacts.length === 0; tick++)
    advance(cannon, 1 / 30, { ...ready, grantedWatts: 0 });
  const impact = cannon.impacts[0];
  const asteroid = universe.target('asteroid');
  ok(impact && asteroid);
  equal(impact.shattered, false);
  ok(
    Math.abs(
      Math.hypot(impact.position.x - asteroid.position.x, impact.position.y - asteroid.position.y) -
        asteroid.radius,
    ) < 1e-6,
  );
  equal(MiningCannon.fromSnapshot(universe, inventory, cannon.snapshot()).impacts.length, 0);
  advance(cannon, 2, { ...ready, grantedWatts: 0 });
  equal(cannon.impacts.length, 0);
  equal(cannon.health('asteroid'), 3);
  equal(cannon.snapshot().nextShotId, 2);
  equal(cannon.snapshot().cooldown, 15);
});

test('swept contact resolves tunnelling, tangent, overlap and miss', () => {
  const center = { x: 0, y: 0 };
  equal(projectileContact({ x: -10, y: 0 }, { x: 10, y: 0 }, center, 2), 0.4);
  equal(projectileContact({ x: -10, y: 2 }, { x: 10, y: 2 }, center, 2), 0.5);
  equal(projectileContact(center, center, center, 2), 0);
  equal(projectileContact({ x: -10, y: 3 }, { x: 10, y: 3 }, center, 2), Infinity);
  equal(projectileContact({ x: -10, y: 0 }, { x: -10, y: 0 }, center, 2), Infinity);
});

test('only remaining asteroid stock becomes persistent physical fragments', () => {
  const { universe, inventory, cannon } = create();
  ok(universe.consume('asteroid'));
  advance(cannon, 120);
  equal(cannon.health('asteroid'), 0);
  equal(universe.remaining('asteroid'), 0);
  equal(cannon.fragments.length, 7);
  equal(new Set(cannon.fragments.map((fragment) => fragment.id)).size, 7);
  equal(inventory.view('ironOre').total, 0);
  equal(universe.remaining('wreck'), 1);
  const before = cannon.snapshot();
  advance(cannon, 120, { ...ready, muzzle: { x: 20_000, y: 20_000 }, grantedWatts: 0 });
  equal(cannon.fragments.length, 7);
  equal(cannon.snapshot().nextShotId, before.nextShotId);
});

test('identical checkpoints resume in-flight projectiles, damage and drift', () => {
  const first = create();
  advance(first.cannon, 15.1);
  ok(first.cannon.projectiles.length > 0);
  const second = create();
  second.universe.restore(first.universe.snapshot());
  const restored = MiningCannon.fromSnapshot(
    second.universe,
    second.inventory,
    first.cannon.snapshot(),
  );
  advance(first.cannon, 120);
  advance(restored, 120);
  deepStrictEqual(restored.snapshot(), first.cannon.snapshot());
  deepStrictEqual(second.universe.snapshot(), first.universe.snapshot());
  const third = create();
  third.universe.restore(first.universe.snapshot());
  const saved = first.cannon.snapshot();
  throws(() => {
    MiningCannon.fromSnapshot(third.universe, third.inventory, {
      ...saved,
      fragments: saved.fragments.slice(1),
    });
  });
});

test('simultaneous magnetic routes capture each selected fragment once across a checkpoint', () => {
  const { cannon, universe, inventory } = create();
  advance(cannon, 120);
  cannon.setAutomatic(false);
  const fragments = cannon.fragments;
  ok(fragments.length >= 4);
  const selected = fragments.filter((_, index) => index % 2 === 0);
  const capture = {
    ids: [...selected.map(({ id }) => id), selected[0]?.id ?? '', 'missing-fragment'],
    intake: { x: 0, y: 0 },
    speed: 80,
    routes: Object.fromEntries(
      selected.map(({ id }, index) => [
        id,
        {
          intake: { x: index * 30, y: 10 },
          speed: 80,
        },
      ]),
    ),
  };
  const context = { ...ready, operational: false, grantedWatts: 0, capture };
  for (let tick = 0; tick < 30; tick++) cannon.tick(1 / 30, context);
  const restored = MiningCannon.fromSnapshot(universe, inventory, cannon.snapshot());
  const captured: string[] = [];
  for (let tick = 0; tick < 1800; tick++) {
    captured.push(...cannon.tick(1 / 30, context));
    restored.tick(1 / 30, context);
  }
  deepStrictEqual(captured.sort(), selected.map(({ id }) => id).sort());
  deepStrictEqual(restored.snapshot(), cannon.snapshot());
  equal(cannon.fragments.length, fragments.length - selected.length);
  equal(inventory.view('ironOre').total, 0);
});

test('every level increases cost and work, improves range, cadence and precision', () => {
  equal(cannonLevels.length, 10);
  for (const [index, entry] of cannonLevels.entries()) {
    const previous = cannonLevels[index - 1];
    if (!previous) continue;
    ok(entry.range > previous.range);
    ok(entry.cooldownSeconds < previous.cooldownSeconds);
    ok(entry.spreadDegrees < previous.spreadDegrees);
    ok(entry.upgradeBars > previous.upgradeBars);
    ok(entry.upgradeSeconds > previous.upgradeSeconds);
  }
});

test('upgrade requires paid physical pickup, delivery and actual work', () => {
  const { cannon, inventory } = create(2);
  equal(cannon.requestUpgrade(false), false);
  equal(cannon.requestUpgrade(true), true);
  equal(cannon.requestUpgrade(true), false);
  deepStrictEqual(inventory.view('ironBar'), { total: 2, reserved: 2, available: 0 });
  equal(cannon.cancelUpgrade(), true);
  equal(inventory.view('ironBar').available, 2);
  equal(cannon.requestUpgrade(true), true);
  equal(cannon.workUpgrade(1000), false);
  equal(cannon.deliverUpgrade(), false);
  equal(cannon.pickupUpgrade(), true);
  equal(cannon.pickupUpgrade(), false);
  equal(cannon.cancelUpgrade(), false);
  equal(inventory.view('ironBar').total, 0);
  equal(cannon.deliverUpgrade(), true);
  equal(cannon.deliverUpgrade(), false);
  equal(cannon.workUpgrade(29), false);
  advance(cannon, 20);
  equal(cannon.level, 1);
  equal(cannon.snapshot().nextShotId, 1);
  equal(cannon.workUpgrade(1), true);
  equal(cannon.level, 2);
  equal(cannon.requestUpgrade(true), false);
});

test('upgrade checkpoint restores reservation and never charges carried material twice', () => {
  const first = create(4);
  ok(first.cannon.requestUpgrade(true));
  const second = create(4);
  const reserved = MiningCannon.fromSnapshot(
    second.universe,
    second.inventory,
    first.cannon.snapshot(),
  );
  equal(second.inventory.view('ironBar').reserved, 2);
  ok(reserved.pickupUpgrade());
  const third = create(2);
  const carried = MiningCannon.fromSnapshot(second.universe, third.inventory, reserved.snapshot());
  equal(third.inventory.view('ironBar').reserved, 0);
  equal(carried.pickupUpgrade(), false);
  ok(carried.deliverUpgrade());
  equal(carried.workUpgrade(20), false);
  const fourth = create(2);
  const working = MiningCannon.fromSnapshot(third.universe, fourth.inventory, carried.snapshot());
  equal(working.workUpgrade(10), true);
  equal(working.level, 2);
  equal(fourth.inventory.view('ironBar').total, 2);
  equal(working.requestUpgrade(true), false);
});
