import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  createHome,
} from '../src/content/home.ts';
import {
  CrewDirector,
  crewPhase,
  elliePhase,
  queueCapacity,
} from '../src/sim/crewDirector.ts';
import {
  Journey,
} from '../src/sim/journey.ts';

function setup() {
  const world = createHome();
  const travel = new Journey(world);
  return { director: new CrewDirector(travel), travel };
}

describe('family schedule', () => {
  it('includes play, help, Ellie bedtime, evening work and midnight sleep', () => {
    expect(crewPhase(12 * 60 + 30)).toBe('play-break');
    expect(crewPhase(13 * 60)).toBe('work');
    expect(crewPhase(17 * 60 + 30)).toBe('help-ellie');
    expect(crewPhase(18 * 60)).toBe('ellie-bedtime');
    expect(crewPhase(18 * 60 + 15)).toBe('work');
    expect(crewPhase(23 * 60 + 59)).toBe('work');
    expect(crewPhase(0)).toBe('sleep');
    expect(crewPhase(7 * 60)).toBe('work');
    expect(elliePhase(18 * 60)).toBe('sleep');
    expect(elliePhase(12 * 60 + 45)).toBe('with-dad');
  });

  it('pauses manual tasks for family time and resumes after bedtime', () => {
    const { director, travel } = setup();
    director.setClock(17 * 60 + 29);
    expect(director.enqueue('furnace')).toBe(true);
    director.tick(1);
    expect(director.phase).toBe('help-ellie');
    expect(travel.active?.id).toBe('sink');
    director.setClock(18 * 60);
    expect(travel.active?.id).toBe('nightstand');
    director.setClock(18 * 60 + 15);
    expect(travel.active?.id).toBe('furnace');
  });

  it('goes to bed at midnight and continues work at 07:00', () => {
    const { director, travel } = setup();
    director.setClock(0);
    expect(travel.active?.id).toBe('bed');
    director.setClock(7 * 60);
    expect(director.phase).toBe('work');
    expect(travel.active?.id).not.toBe('bed');
  });
});

describe('computer queue', () => {
  it('gains capacity through computer upgrades', () => {
    const { director } = setup();
    expect(queueCapacity(1)).toBe(3);
    expect(director.enqueue('garden')).toBe(true);
    expect(director.enqueue('coffee')).toBe(true);
    expect(director.enqueue('furnace')).toBe(true);
    expect(director.enqueue('tools')).toBe(false);
    expect(director.upgradeComputer()).toBe(5);
    expect(director.enqueue('tools')).toBe(true);
  });

  it('finds maintenance when the ordered queue is empty', () => {
    const { director, travel } = setup();
    director.setClock(9 * 60);
    expect(travel.active?.id).toBe('reactor');
  });

  it('keeps queued orders when schedule interrupts', () => {
    const { director } = setup();
    director.setClock(23 * 60 + 59);
    director.enqueue('coffee');
    director.enqueue('garden');
    director.tick(1);
    expect(director.phase).toBe('sleep');
    expect(director.queue.map((order) => order.stationId)).toEqual(['coffee', 'garden']);
  });
});

describe('explicit work pause', () => {
  it('retains active work progress and keeps the order paused across a save', () => {
    const { director } = setup();
    expect(director.enqueue('coffee')).toBe(true);
    director.tick(2);
    const active = director.activeOrder;
    if (!active) throw new Error('Expected active work');
    expect(director.setPaused(active.id, true)).toBe(true);
    expect(director.activeOrder).toBeNull();
    expect(director.queue[0]?.progressSeconds).toBe(active.progressSeconds);
    const restored = setup().director;
    restored.restore(director.snapshot());
    restored.tick(30);
    expect(restored.queue[0]?.paused).toBe(true);
    expect(restored.queue[0]?.progressSeconds).toBe(active.progressSeconds);
    expect(restored.setPaused(active.id, false)).toBe(true);
    restored.tick(30);
    expect(restored.finished).toBe(1);
  });
});
