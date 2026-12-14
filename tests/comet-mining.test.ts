import {
  expect,
  test,
} from 'vitest';

import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  cometIceYield,
  MiningCannon,
} from '../src/sim/miningCannon.ts';
import {
  cometContainsSeeds,
  generateSector,
  Universe,
} from '../src/sim/universe.ts';

test.each([false, true])(
  'cannon mining yields water ice even when a comet has no seed, seeds=%s',
  (seeds) => {
    const comets = Array.from({ length: 32 * 32 }, (_, index) =>
      generateSector(-16 + (index % 32), -16 + Math.floor(index / 32), true))
      .flat()
      .filter((target) => target.kind === 'comet');
    const comet = comets.find((target) => cometContainsSeeds(target.id) === seeds);
    if (!comet) throw new Error('Missing comet fixture');
    const universe = new Universe(true);
    const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
    let cannon = new MiningCannon(universe, inventory, true);
    const context = {
      muzzle: { x: comet.position.x - comet.radius - 30, y: comet.position.y },
      operational: true,
      grantedWatts: 100,
      tuning: { targetId: comet.id, spreadDegrees: 0, mineral: 'waterIce' as const },
    };
    for (let step = 0; step < 300 && cannon.health(comet.id) === 2; step++)
      cannon.tick(1 / 30, context);
    expect(cannon.health(comet.id)).toBe(1);
    expect(cannon.fragments).toHaveLength(0);
    cannon = MiningCannon.fromSnapshot(universe, inventory, cannon.snapshot(), true);
    expect(cannon.health(comet.id)).toBe(1);
    for (let step = 0; step < 300 && universe.remaining(comet.id); step++)
      cannon.tick(1 / 30, context);
    expect(universe.remaining(comet.id)).toBe(0);
    expect(
      universe.around(comet.position, comet.radius).some((target) => target.id === comet.id),
    ).toBe(false);
    expect(
      cannon.fragments.filter(
        (fragment) => cannon.cometFragmentMaterial(fragment.id) === 'waterIce',
      ),
    ).toHaveLength(cometIceYield);
    expect(
      cannon.fragments.filter(
        (fragment) => cannon.cometFragmentMaterial(fragment.id) === 'frozenSeeds',
      ),
    ).toHaveLength(Number(seeds));
    expect(cannon.hasReleasedSeed(comet.id)).toBe(seeds);
    const saved = cannon.snapshot();
    cannon = MiningCannon.fromSnapshot(universe, inventory, saved, true);
    expect(cannon.snapshot()).toEqual(saved);
    expect(cannon.breakComet(comet.id, context.muzzle)).toBe(false);
    expect(cannon.fragments).toHaveLength(cometIceYield + Number(seeds));
  },
);

test('a seed-only fragment from an older comet save remains a single seed without new ice', () => {
  const id = 'sector:-4:-2:biomeComet';
  const universe = new Universe(true);
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  const cannon = new MiningCannon(universe, inventory, true);
  expect(cannon.breakComet(id, { x: 0, y: 0 })).toBe(true);
  const old = cannon.snapshot();
  const fragment = old.fragments[0];
  if (!fragment) throw new Error('Missing seed');
  const seedOnly = { ...old, fragments: [fragment], emitted: [[id, 1] as const] };
  const loaded = MiningCannon.fromSnapshot(universe, inventory, seedOnly, true);
  expect(loaded.snapshot()).toEqual(seedOnly);
  expect(loaded.cometFragmentMaterial(fragment.id)).toBe('frozenSeeds');
  expect(loaded.breakComet(id, { x: 0, y: 0 })).toBe(false);
});
