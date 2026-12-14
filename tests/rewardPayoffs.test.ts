import {
  expect,
  test,
  vi,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  reactionAge,
} from '../src/render/rewardDetails.ts';
import {
  GameFeedback,
} from '../src/sim/gameFeedback.ts';
import {
  nextRewardGoal,
  rewardPayoffs,
} from '../src/sim/rewardPayoffs.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

const capture = (feed: GameFeedback, quantity: number, preview = false) =>
  feed.emit({
    kind: 'capture',
    source: 'intake',
    title: 'Captured',
    preview,
    lines: [{ label: 'Iron ore', material: 'ironOre', quantity, value: '+' + quantity }],
  });
test('haul summary totals actual captures even when ordinary feed events coalesce', () => {
  const feed = new GameFeedback();
  capture(feed, 2);
  capture(feed, 3);
  capture(feed, 50, true);
  feed.advance(2.4);
  expect(feed.since(0).filter((event) => event.source.startsWith('haul:'))).toHaveLength(0);
  feed.advance(0.2);
  const haul = feed.since(0).find((event) => event.source.startsWith('haul:'));
  expect(haul?.lines.map((line) => line.quantity)).toEqual([5, 5]);
  expect(haul?.major).toBe(false);
  feed.advance(10);
  expect(feed.since(0).filter((event) => event.source.startsWith('haul:'))).toHaveLength(1);
});
test('hidden and restored hauls never replay delayed celebrations', () => {
  const feed = new GameFeedback();
  capture(feed, 3);
  feed.setPresentation(false);
  feed.advance(5);
  feed.setPresentation(true);
  feed.advance(5);
  expect(feed.since(0).some((event) => event.source.startsWith('haul:'))).toBe(false);
  capture(feed, 3);
  feed.restore();
  feed.advance(5);
  expect(feed.since(0)).toEqual([]);
});
test('goals inspect real shortages without placing orders or changing inventory', () => {
  const world = createStarterHome();
  const session = new CrewSession(world);
  const before = session.snapshot();
  const goal = nextRewardGoal(session);
  expect(goal).toMatchObject({ id: 'storage', target: 'room' });
  expect(goal?.progress).toBeGreaterThanOrEqual(0);
  expect(goal?.progress).toBeLessThanOrEqual(1);
  expect(session.snapshot()).toEqual(before);
  rewardPayoffs(session, world);
  expect(session.snapshot()).toEqual(before);
});
test('robot assignment alone earns no first-delivery trophy', () => {
  const world = createStarterHome(false);
  const session = new CrewSession(world);
  const saved = session.snapshot();
  if (!saved.restoration) throw new Error('Missing restoration');
  saved.restoration.pipCommissioned = true;
  saved.pip.enabled = true;
  session.restore(saved);
  session.industry.discover('robot-delivery');
  expect(
    rewardPayoffs(session, world).keepsakes.some((item) =>
      item.id.startsWith('milestone:delivery:')),
  ).toBe(false);
});
test('every robot owns its delivery identity, position, reaction and durable keepsake', () => {
  const world = createStarterHome(false);
  const session = new CrewSession(world);
  session.enableFeedback();
  const robots = ['hauler-7', 'utility-2'].map((id, index) => ({
    id,
    name: index ? 'Cargo Finch' : 'Copper Hauler',
    feet: { x: 8 + index, y: 4 },
    cargo: 'ironOre' as const,
  }));
  vi.spyOn(session.industryRobots, 'readout', 'get').mockReturnValue(
    robots as typeof session.industryRobots.readout,
  );
  expect(rewardPayoffs(session, world).robots.filter((robot) => robot.firstTrip)).toHaveLength(2);
  const delivery = (
    session as unknown as { production: { onDelivery: (units: number, workerId: string) => void } }
  ).production.onDelivery;
  delivery(3, 'hauler-7');
  const event = session.feedback.since(0).find((entry) => entry.kind === 'automation');
  expect(event).toMatchObject({
    title: 'Copper Hauler · first delivery',
    source: 'hauler-7',
    position: { x: 8, y: 4 },
  });
  expect(reactionAge(session.feedback, 'hauler-7')).toBe(0);
  expect(reactionAge(session.feedback, 'utility-2')).toBeNull();
  const read = rewardPayoffs(session, world);
  expect(read.robots.find((robot) => robot.id === 'hauler-7')?.firstTrip).toBe(false);
  expect(read.robots.find((robot) => robot.id === 'utility-2')?.firstTrip).toBe(true);
  expect(read.keepsakes.find((item) => item.id === 'milestone:delivery:hauler-7')?.name).toContain(
    'Copper Hauler',
  );
  delivery(2, 'hauler-7');
  expect(session.feedback.since(0).filter((entry) => entry.kind === 'automation')).toHaveLength(1);
  const restored = new CrewSession(createStarterHome(false));
  restored.restore(session.snapshot());
  expect(
    rewardPayoffs(restored, createStarterHome(false)).keepsakes.some((item) =>
      item.name.includes('Copper Hauler')),
  ).toBe(true);
  expect(restored.industry.hasDiscovery('automation-delivered:hauler-7')).toBe(true);
  expect(restored.feedback.since(0)).toEqual([]);
});
test('real transport first trip ends only at physical delivery', () => {
  const world = createStarterHome(false);
  const session = new CrewSession(world);
  const saved = session.snapshot();
  if (!saved.restoration) throw new Error('Missing restoration');
  saved.restoration.pipCommissioned = true;
  saved.pip.enabled = true;
  saved.production.stock = { ...saved.production.stock, ironOre: 3 };
  session.restore(saved);
  session.director.setClock(420);
  session.enableFeedback();
  session.setTransportPolicy('pip');
  session.requestSmeltIron();
  let carrying = false;
  for (let step = 0; step < 600 && !session.feedback.remembered('first-delivery:primary'); step++) {
    session.tick(1 / 30);
    if (session.botCargo) {
      carrying = true;
      expect(
        rewardPayoffs(session, world).robots.find((robot) => robot.id === 'primary')?.firstTrip,
      ).toBe(true);
    }
  }
  expect(carrying).toBe(true);
  expect(session.industry.hasDiscovery('automation-delivered:primary')).toBe(true);
  expect(
    rewardPayoffs(session, world).robots.find((robot) => robot.id === 'primary')?.firstTrip,
  ).toBe(false);
});
test('keepsake visits are finite, interrupted by family routines, and never replay on load', () => {
  const session = new CrewSession(createStarterHome(false));
  expect(session.ellie.admireKeepsake('Moon fern')).toBe(true);
  expect(session.ellie.goal).toBe('garden');
  const restored = new CrewSession(createStarterHome(false));
  restored.restore(session.snapshot());
  expect(restored.ellie.watchingKeepsake).toBe(false);
  session.director.setClock(22 * 60);
  session.tick(1 / 30);
  expect(session.ellie.goal).toBe('bunk');
  expect(session.ellie.watchingKeepsake).toBe(false);
  expect(session.ellie.admireKeepsake('Moon fern')).toBe(true);
  for (let step = 0; step < 1000; step++) session.ellie.tick(1 / 30);
  expect(session.ellie.watchingKeepsake).toBe(false);
});

test('delivery completed with presentation disabled stays earned without a later first-delivery replay', () => {
  const session = new CrewSession(createStarterHome(false));
  const delivery = (
    session as unknown as { production: { onDelivery: (units: number, workerId: string) => void } }
  ).production.onDelivery;
  delivery(1, 'offline-hauler');
  session.enableFeedback();
  delivery(1, 'offline-hauler');
  expect(session.feedback.since(0).filter((event) => event.kind === 'automation')).toEqual([]);
  expect(session.industry.deliveryKeepsakes).toContainEqual({
    id: 'offline-hauler',
    name: 'offline-hauler',
  });
});
