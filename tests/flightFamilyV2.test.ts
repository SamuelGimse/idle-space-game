import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  ellieGames,
} from '../src/sim/elliePlay.ts';
import {
  familyEvents,
} from '../src/sim/family.ts';
import {
  createCrew,
} from '../src/v2/crew.ts';
import {
  agenda,
  daySeconds,
  dayTime,
  rememberFamily,
  shipClock,
  watch,
} from '../src/v2/family.ts';
import {
  familyProps,
} from '../src/v2/familyProps.ts';
import {
  newGame,
  restore,
} from '../src/v2/game.ts';

describe('Odyssey family day', () => {
  it('stages every original game and shared event with both actors present', () => {
    const play = new Set<string>(),
      together = new Set<string>(),
      work = new Set<string>();
    for (let time = 0; time < daySeconds; time++) {
      const dad = watch({ time }, false),
        kid = watch({ time }, true);
      if (
        ![dad, kid].every((p) =>
          [p.x, p.y, p.z, p.heading, p.sit, p.rest, p.pace].every(Number.isFinite))
      )
        throw Error('Invalid pose at ' + time);
      if (kid.act !== 'walk' && kid.event && kid.event === dad.event && dad.act !== 'walk')
        together.add(kid.event);
      play.add(kid.act);
      work.add(dad.act);
    }
    expect([...play]).toEqual(expect.arrayContaining(Object.keys(ellieGames)));
    expect([...together].sort()).toEqual(Object.keys(familyEvents).sort());
    expect([...work]).toEqual(
      expect.arrayContaining(['walk', 'pilot', 'work', 'read', 'sleep', 'eat', 'kneel']),
    );
  });
  it('wraps the clock and the agenda through the night without waking Ellie early', () => {
    expect(shipClock(dayTime(0).t)).toBe('08:00');
    const dawn = daySeconds - dayTime(0).t;
    expect(dayTime(dawn)).toEqual({ day: 2, t: 0 });
    expect(agenda(dawn - 1, false)[1]?.clock).toBe('06:00');
    for (const time of [dawn - 1, dawn, dawn + 1]) expect(watch({ time }, true).rest).toBe(1);
    expect(watch({ time: dawn + 2 }, false).rest).toBe(0);
  });
  it('resumes in the middle of the walk to bed with Ellie still in his arms', () => {
    const game = newGame();
    game.time = 1419.5 - dayTime(0).t;
    const saved = JSON.stringify(game),
      restored = restore(saved);
    const kid = watch(restored, true),
      dad = watch(restored, false);
    expect(kid).toEqual(watch(game, true));
    expect(dad).toEqual(watch(game, false));
    expect(kid.cradle).toBe(1);
    expect(kid.pace).toBe(0);
    expect(dad.pace).toBeGreaterThan(0);
    expect(Math.hypot(kid.x - dad.x, kid.y - dad.y)).toBeCloseTo(7);
    expect(watch({ time: game.time + 10 }, true)).toMatchObject({ place: 'bunk', cradle: 0 });
  });
  it('bends the seated pilot’s knees, animates props and folds the games away at night', () => {
    const dad = createCrew('Callum'),
      kid = createCrew('Ellie'),
      stage = familyProps();
    function pose(time: number) {
      const f = watch({ time }, false),
        e = watch({ time }, true);
      dad.animate(time, f.pace, f);
      kid.animate(time, e.pace, e);
      stage.update(f, e, time, dad.model, kid.model);
      return stage.group.children.filter((c) => c.visible);
    }
    expect(pose(6)).toHaveLength(1);
    expect(dad.model.getObjectByName('Callum boot 1')?.rotation.x).toBeGreaterThan(1);
    expect(pose(1238)).toHaveLength(1);
    expect(pose(1540)).toHaveLength(0);
    expect(dad.model.getObjectByName('Callum thigh 1')?.visible).toBe(false);
    stage.dispose();
  });
  it('puts the load onto Pip only while carrying cargo', () => {
    const pip = createCrew('Pip');
    const load = pip.model.getObjectByName('Pip load');
    for (const carrying of [false, true, false]) {
      pip.model.userData.carrying = carrying;
      pip.animate(12, 1);
      expect(load?.visible).toBe(carrying);
    }
  });
});

it('records each shared event only after both arrive and never duplicates it on another day', () => {
  const g = newGame();
  for (let time = 0; time < daySeconds; time++) {
    g.time = time;
    rememberFamily(g);
  }
  const saved = restore(JSON.stringify(g));
  expect(saved.moments.map((m) => m.id)).toEqual(Object.keys(familyEvents));
  for (let time = daySeconds; time < daySeconds * 2; time++) {
    saved.time = time;
    rememberFamily(saved);
  }
  expect(saved.moments).toEqual(g.moments);
});
it('stages Ellie in her own seat watching a survey and admiring the medals during play', () => {
  const g = newGame();
  g.archive.push('Aurora Ray · 3,4');
  g.firstTrips = [0];
  const stage = familyProps(),
    dad = createCrew('Callum'),
    kid = createCrew('Ellie');
  for (const [at, name, activity] of [
    [425, 'Ellie’s flight recorder', 'Aurora Ray'],
    [957, 'First delivery medals', 'medals'],
  ] as const) {
    g.time = at - 240;
    const e = watch(g, true);
    expect(e.activity).toContain(activity);
    if (at === 425) expect(e).toMatchObject({ sit: 1, x: 128, y: -21 });
    stage.update(watch(g, false), e, g.time, dad.model, kid.model, g.firstTrips.length);
    expect(stage.group.getObjectByName(name)?.visible).toBe(true);
  }
  stage.dispose();
});
