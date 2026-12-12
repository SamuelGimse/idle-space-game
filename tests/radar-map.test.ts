import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  projectRadarMap,
  readRadarMap,
} from '../src/sim/radarMap.ts';

describe('read-only radar map', () => {
  it('reads only known non-depleted objects and never discovers or changes course', () => {
    const systems = new ShipSystems();
    const before = systems.snapshot();
    const map = readRadarMap(systems, 'sector:0:0:planet');
    expect(map.targets.map((target) => target.id)).toEqual(['wreck', 'asteroid']);
    expect(map.targets.some((target) => target.selected || target.course)).toBe(false);
    expect(map.targets.find((target) => target.id === 'asteroid')?.outsideRange).toBe(true);
    expect(systems.snapshot()).toEqual(before);
    systems.universe.observe('sector:0:0:planet');
    expect(readRadarMap(systems).targets.some((target) => target.kind === 'planet')).toBe(true);
    expect(systems.universe.upgradeRadar(systems.position)).toBe(true);
    expect(readRadarMap(systems).range).toBe(3600);
    expect(
      readRadarMap(systems).targets.find((target) => target.id === 'asteroid')?.outsideRange,
    ).toBe(false);
  });

  it('uses north-up world-relative projection and clips distant targets to the rim', () => {
    const map = projectRadarMap({
      position: { x: -4097, y: 4096 },
      velocity: { x: 0, y: -10 },
      range: 100,
      known: [
        { id: 'near', name: 'Near', kind: 'wreck', position: { x: -4047, y: 4096 }, radius: 1 },
        { id: 'far', name: 'Far', kind: 'planet', position: { x: -4097, y: 1e100 }, radius: 2 },
      ],
      courseId: 'far',
      selectedId: 'near',
    });
    expect(map.sector).toEqual({ x: -2, y: 1 });
    expect(map.heading).toBe(0);
    expect(map.velocityTip).toEqual({ x: 120, y: 94 });
    expect(map.targets[0]?.point).toEqual({ x: 170, y: 120 });
    expect(map.targets[1]?.point).toEqual({ x: 120, y: 220 });
    expect(map.targets[1]?.course).toBe(true);
    expect(map.targets[1]?.outsideRange).toBe(true);
  });

  it('fails closed for invalid position or range and never emits non-finite markers', () => {
    const input = {
      position: { x: 0, y: 0 },
      velocity: { x: 0, y: 0 },
      range: 100,
      known: [
        {
          id: 'bad',
          name: 'Bad',
          kind: 'wreck' as const,
          position: { x: Infinity, y: 0 },
          radius: 0,
        },
      ],
      courseId: null,
      selectedId: null,
    };
    expect(projectRadarMap(input).targets).toEqual([]);
    expect(projectRadarMap(input).heading).toBeNull();
    expect(projectRadarMap({ ...input, position: { x: NaN, y: 0 } }).position).toBeNull();
    expect(projectRadarMap({ ...input, range: 0 }).range).toBeNull();
  });

  it('bounds the list without dropping a known selected or course target', () => {
    const known = Array.from({ length: 40 }, (_, index) => ({
      id: 'object-' + index,
      name: 'Object ' + index,
      kind: 'wreck' as const,
      position: { x: index + 1, y: 0 },
      radius: 1,
    }));
    const map = projectRadarMap({
      position: { x: 0, y: 0 },
      velocity: { x: 10, y: 0 },
      range: 20,
      known,
      courseId: 'object-39',
      selectedId: 'object-38',
    });
    expect(map.heading).toBe(90);
    expect(map.targets).toHaveLength(30);
    expect(map.omittedCount).toBe(10);
    expect(map.targets.some((target) => target.course)).toBe(true);
    expect(map.targets.some((target) => target.selected)).toBe(true);
  });
});
