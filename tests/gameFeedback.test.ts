import {
  expect,
  test,
} from 'vitest';

import {
  feedbackExamples,
} from '../src/content/feedbackShowcase.ts';
import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  type FeedbackFact,
  GameFeedback,
} from '../src/sim/gameFeedback.ts';
import {
  Industry,
} from '../src/sim/industry.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  bundleRewards,
  enqueueRewards,
} from '../src/ui/feedbackQueue.ts';

test('a restored baseline is silent and a real level jump shows the full committed change', () => {
  const feed = new GameFeedback();
  const before: FeedbackFact = {
    key: 'level:engineering',
    kind: 'level',
    label: 'Engineering',
    value: 3,
    detail: '+2.7% speed',
  };
  feed.observe([before]);
  expect(feed.since(0)).toEqual([]);
  feed.observe([{ ...before, value: 6, detail: '+6.0% speed' }]);
  const event = feed.since(0)[0];
  expect(event?.title).toBe('Level up!');
  expect(event?.lines[0]).toMatchObject({
    label: 'Engineering',
    value: '3 → 6',
    detail: '+2.7% speed → +6.0% speed',
  });
  feed.observe([{ ...before, value: 6, detail: '+6.0% speed' }]);
  expect(feed.since(0)).toHaveLength(1);
  feed.restore();
  feed.observe([{ ...before, value: 6 }]);
  expect(feed.since(0)).toEqual([]);
});

test('real salvage receipts match stored materials and the unique item, once per source', () => {
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  const industry = new Industry(
    createStarterHome(false),
    inventory,
    new ProductionOrders(undefined, inventory),
  );
  const feed = new GameFeedback();
  industry.onFeedback = (event) => feed.emit(event);
  industry.salvage('feedback-wreck');
  const event = feed.since(0)[0];
  expect(event?.kind).toBe('salvage');
  expect(event?.lines.filter((line) => line.material)).toEqual([
    expect.objectContaining({
      material: 'brokenBoard',
      quantity: inventory.view('brokenBoard').total,
    }),
    expect.objectContaining({
      material: 'robotParts',
      quantity: inventory.view('robotParts').total,
    }),
  ]);
  expect(event?.lines.find((line) => line.rarity)).toMatchObject({
    label: industry.items[0]?.name,
    rarity: industry.items[0]?.rarity,
  });
  const stored = inventory.snapshot();
  industry.salvage('feedback-wreck');
  bundleRewards(feed.since(0));
  expect(inventory.snapshot()).toEqual(stored);
  expect(feed.since(0)).toHaveLength(1);
});

test('a physical restoration produces the level and room results, while cancel and reload do not', () => {
  const session = new CrewSession(createStarterHome());
  const saved = session.snapshot();
  session.restore({
    ...saved,
    crewXp: { mechanics: 118, engineering: 0, crafting: 0, robotics: 0 },
  });
  session.director.setClock(420);
  session.enableFeedback();
  expect(session.feedback.since(0)).toEqual([]);
  expect(session.requestRestoration('storage')).toBe(true);
  expect(session.cancelRestoration('storage')).toBe(true);
  expect(session.feedback.since(0).some((event) => event.kind === 'room')).toBe(false);
  expect(session.requestRestoration('storage')).toBe(true);
  for (let step = 0; step < 3000 && !session.cargoRestored; step++) session.tick(1 / 30);
  session.tick(0.25);
  expect(session.cargoRestored).toBe(true);
  const events = session.feedback.since(0);
  expect(events.some((event) => event.kind === 'room')).toBe(true);
  expect(events.some((event) => event.kind === 'computer')).toBe(true);
  expect(events.some((event) => event.kind === 'level')).toBe(true);
  const completed = session.snapshot();
  const resumed = new CrewSession(createStarterHome());
  resumed.enableFeedback();
  resumed.restore(completed);
  resumed.tick(0.25);
  session.tick(0.25);
  expect(resumed.feedback.since(0).filter((event) => event.major)).toEqual([]);
  expect(resumed.crewProgress).toEqual(session.crewProgress);
});

test('inventory callbacks run only after a valid deposit and never during restore', () => {
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  const receipts: number[] = [];
  inventory.onDeposit = (material, quantity) => {
    expect(inventory.view(material).total).toBe(quantity);
    receipts.push(quantity);
  };
  expect(() => inventory.deposit('ironBar', -1)).toThrow();
  inventory.restore({ ironOre: 0, ironBar: 0 });
  expect(receipts).toEqual([]);
  inventory.deposit('ironBar', 3, 1);
  expect(receipts).toEqual([3]);
});

test('first-material history survives reload without replay and old saves remain valid', () => {
  const feed = new GameFeedback();
  feed.deposit('copperBar', 'Copper bar', 2, 0);
  expect(feed.since(0).filter((event) => event.kind === 'material')).toHaveLength(1);
  const loaded = new GameFeedback();
  loaded.restore(feed.snapshot());
  expect(loaded.since(0)).toEqual([]);
  loaded.deposit('copperBar', 'Copper bar', 3, 0);
  expect(loaded.since(0).map((event) => event.kind)).toEqual(['delivery']);
  expect(() => loaded.restore()).not.toThrow();
  expect(() => loaded.restore(Array.from({ length: 2049 }, () => 'x'))).toThrow();
});

test('a fragment burst is grouped and bounded without ejecting a major result', () => {
  const feed = new GameFeedback();
  feed.emit({ kind: 'level', title: 'Level up!', source: 'Callum', lines: [] });
  for (let index = 0; index < 4096; index++)
    feed.emit({
      kind: 'capture',
      title: 'Captured',
      source: String(index),
      position: { x: 5, y: 8 },
      lines: [{ label: 'Iron ore', value: '+1', material: 'ironOre', quantity: 1 }],
    });
  expect(feed.since(0)).toHaveLength(2);
  expect(feed.since(0)[1]?.lines[0]?.quantity).toBe(4096);
  for (let index = 0; index < 200; index++) {
    feed.advance(0.1);
    feed.emit({ kind: 'hit', title: 'Hit', source: String(index), lines: [] });
  }
  expect(feed.since(0)).toHaveLength(128);
  expect(feed.since(0).some((event) => event.kind === 'level')).toBe(true);
});

test('salvage, multiple skills and overall level share one reward window', () => {
  const feed = new GameFeedback();
  feed.emit({
    kind: 'level',
    title: 'Level up!',
    source: 'Callum',
    lines: [{ label: 'Callum', value: '3 → 4' }],
  });
  feed.emit({
    kind: 'salvage',
    title: 'Salvage complete',
    source: 'Wreck',
    lines: [{ label: 'Parts', value: '+2' }],
  });
  const bundle = bundleRewards(feed.since(0));
  expect(bundle?.title).toBe('Salvage complete');
  expect(bundle?.events).toHaveLength(2);
  if (!bundle) throw new Error('Missing bundle');
  let queue = [bundle];
  for (let index = 0; index < 100; index++)
    queue = enqueueRewards(queue, {
      ...bundle,
      id: index + 3,
      events: bundle.events.map((event) => ({ ...event, time: index + 3 })),
    });
  expect(queue).toHaveLength(8);
});

test('all thirty auditions are read-only and each is explicitly labelled as a preview', () => {
  expect(feedbackExamples.map((entry) => entry.id)).toEqual(
    Array.from({ length: 30 }, (_, index) => 'F' + String(index + 1).padStart(2, '0')),
  );
  const session = new CrewSession(createStarterHome());
  session.enableFeedback();
  const before = session.snapshot();
  for (const example of feedbackExamples) {
    expect(example.event.source).toContain('Preview only');
    session.feedback.emit(example.event);
  }
  expect(session.snapshot()).toEqual(before);
});

test('a level result arriving with the same salvage updates the open bundle without another Continue', () => {
  const feed = new GameFeedback();
  feed.emit({
    kind: 'salvage',
    title: 'Salvage complete',
    source: 'Wreck',
    lines: [{ label: 'Scrap', value: '+2' }],
  });
  const first = bundleRewards(feed.since(0));
  if (!first) throw new Error('Missing salvage result');
  const cursor = feed.latestId;
  feed.advance(0.1);
  feed.emit({
    kind: 'level',
    title: 'Level up!',
    source: 'Exploration',
    lines: [{ label: 'Exploration', value: '1 → 2' }],
  });
  const second = bundleRewards(feed.since(cursor));
  if (!second) throw new Error('Missing level result');
  const queue = enqueueRewards([first], second);
  expect(queue).toHaveLength(1);
  expect(queue[0]?.id).toBe(first.id);
  expect(queue[0]?.title).toBe('Salvage complete');
  expect(queue[0]?.events).toHaveLength(2);
});
