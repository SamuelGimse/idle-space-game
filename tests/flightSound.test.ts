import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  bankRate,
} from '../src/v2/acoustics.ts';
import {
  minimumInterval,
  soundFrame,
  soundState,
} from '../src/v2/flightSound.ts';
import {
  fieldSite,
  launch,
  newGame,
  order,
  restore,
  tick,
} from '../src/v2/game.ts';
import {
  send,
} from '../src/v2/industry.ts';
import {
  miners,
} from '../src/v2/miners.ts';
import {
  machines,
} from '../src/v2/shipSound.ts';
import {
  renderCue,
  soundBank,
  soundLength,
} from '../src/v2/soundDesign.ts';
import {
  sector,
} from '../src/v2/space.ts';
const visible = () => true;
const rest = { throttle: 0, turn: 0, brake: false };

describe('V2 ship sounds', () => {
  it('starts ongoing loops without replaying saved launches, hits or rewards', () => {
    const g = newGame();
    g.slots[0] = 'smelter';
    g.level.smelter = 1;
    g.batches.smelter = { left: 2, output: 'ironBar' };
    g.pod.copper = 3;
    send(g);
    launch(g, fieldSite(g));
    tick(g, rest, 0.1);
    const loaded = restore(JSON.stringify(g));
    const before = JSON.stringify(loaded);
    const state = soundState(loaded, true);
    expect(soundFrame(loaded, state, null, visible)).toEqual({
      cabin: true,
      rolling: false,
      machine: 'furnace_work_loop_8s',
      shots: [],
    });
    expect(soundFrame(loaded, state, state, visible).feedback).toBeUndefined();
    expect(JSON.stringify(loaded)).toBe(before);
  });
  it('keeps idle exterior silent and follows manual thrust, not coasting', () => {
    const g = newGame();
    const a = soundState(g, false);
    const silent = { cabin: false, rolling: false, machine: null, shots: [] };
    expect(soundFrame(g, a, a, visible)).toEqual(silent);
    g.thrust = 1;
    const b = soundState(g, false);
    expect(soundFrame(g, b, a, visible).shots).toEqual(['engine_start']);
    expect(soundFrame(g, b, b, visible)).toEqual(silent);
    const c = soundState(g, true);
    expect(soundFrame(g, c, b, visible).machine).toBe('engine_idle_loop_8s');
    g.thrust = 0;
    g.velocity.x = 80;
    const coast = soundState(g, true);
    expect(soundFrame(g, coast, c, visible).machine).toBeNull();
    g.thrust = 1;
    expect(soundFrame(g, soundState(g, true), coast, visible).shots).toEqual(['engine_accelerate']);
  });
  it('plays each contact once, prioritizes shatter and suppresses offscreen impacts', () => {
    const g = newGame(),
      a = soundState(g, false);
    g.cooldown = 100;
    g.level.auxiliary = 1;
    g.mounts[0] = 'auxiliary';
    tick(g, rest, 0.1);
    const hit = g.hits[0];
    if (!hit) throw Error('No cannon hit');
    const b = soundState(g, false);
    expect(soundFrame(g, b, a, visible).tool).toBe('auxiliary');
    expect(soundFrame(g, b, b, visible).feedback).toBeUndefined();
    hit.tool = 'bounce';
    expect(soundFrame(g, b, a, visible).tool).toBe('bounce');
    hit.before = hit.count;
    expect(soundFrame(g, b, a, visible).feedback).toBe('shatter');
    expect(soundFrame(g, b, a, () => false).feedback).toBeUndefined();
    g.receipts.push({ item: 'iron', time: g.time, count: 1 });
    expect(soundFrame(g, b, a, () => false).feedback).toBe('capture');
  });
  it('separates tool launches from later impacts and ignores existing flights on load', () => {
    const g = newGame();
    g.mounts[0] = 'dart';
    g.level.dart = 1;
    g.cooldown = 30;
    const a = soundState(g, false);
    tick(g, rest, 0.03);
    const b = soundState(g, false);
    expect(soundFrame(g, b, a, visible).launched).toBe('dart');
    expect(soundFrame(g, b, null, visible).launched).toBeUndefined();
    expect(soundFrame(g, b, b, visible).launched).toBeUndefined();
    for (let i = 0; i < 150; i++) {
      const prev = soundState(g, false);
      tick(g, rest, 0.03);
      if (g.hits.length) {
        expect(soundFrame(g, soundState(g, false), prev, visible).tool).toBe('dart');
        return;
      }
    }
    throw Error('Missing delayed contact');
  });
  it('tracks pod doors, payouts and dispatched probes across both views', () => {
    const g = newGame(),
      a = soundState(g, true);
    g.pod.copper = 1;
    send(g);
    const b = soundState(g, true);
    expect(soundFrame(g, b, a, visible).shots).toEqual(['door_slide_open']);
    expect(soundFrame(g, { ...b, inside: false }, a, visible).feedback).toBe('launch');
    g.trip = 0;
    g.sales = 1;
    const c = soundState(g, true);
    expect(soundFrame(g, c, b, visible)).toMatchObject({
      shots: ['door_slide_close'],
      feedback: 'harvest',
    });
    launch(g, fieldSite(g));
    expect(soundFrame(g, soundState(g, true), c, visible).shots).toEqual(['airlock_outer_open']);
  });
  it('synchronizes welding and completion with the actual installation', () => {
    const g = newGame();
    g.credits = 200;
    const a = soundState(g, true);
    order(g, 'solar', 0);
    const queued = soundState(g, true);
    expect(soundFrame(g, queued, a, visible).shots).toEqual([]);
    if (!g.order) throw Error('Missing installation');
    g.order.left = 6;
    const b = soundState(g, true);
    expect(soundFrame(g, b, queued, visible).shots).toEqual(['eva_weld_contact']);
    expect(soundFrame(g, b, b, visible).shots).toEqual([]);
    g.order.left = 0.01;
    tick(g, rest, 0.03);
    expect(soundFrame(g, soundState(g, true), b, visible)).toMatchObject({
      shots: ['solar_panel_deploy'],
      feedback: 'upgrade',
    });
  });
  it('recognizes research thresholds and levels only on crossing', () => {
    const g = newGame();
    const a = soundState(g, false);
    g.career.points.transport = 100;
    const b = soundState(g, false);
    expect(soundFrame(g, b, a, visible).feedback).toBe('research');
    g.career.xp = 80;
    const c = soundState(g, false);
    expect(soundFrame(g, c, b, visible).feedback).toBe('level');
    expect(soundFrame(g, c, c, visible).feedback).toBeUndefined();
  });
  it('uses a single robot and furnace layer inside, with no ignition on camera change', () => {
    const g = newGame();
    g.slots[0] = 'smelter';
    const a = soundState(g, true);
    g.batches.smelter = { left: 2, output: 'ironBar' };
    g.bots = Array(4).fill({ to: 'pod', from: 'stock', item: 'iron', total: 1, left: 0.7 });
    const b = soundState(g, true);
    expect(soundFrame(g, b, a, visible)).toMatchObject({
      shots: ['furnace_ignite'],
      machine: 'furnace_work_loop_8s',
      rolling: true,
    });
    const c = soundState(g, false);
    expect(soundFrame(g, c, b, visible)).toMatchObject({ machine: null, rolling: false });
    expect(soundFrame(g, b, c, visible).shots).toEqual([]);
  });
  it('marks only a newly detected wreck signal', () => {
    const g = newGame(),
      a = soundState(g, false);
    for (let i = 1; i < 1000; i++) {
      const wreck = sector(i, 0).find((b) => b.kind === 'wreck');
      if (wreck) {
        g.position = { x: wreck.x, y: wreck.y };
        break;
      }
    }
    const b = soundState(g, false);
    expect(soundFrame(g, b, a, visible).shots).toEqual(['radar_interesting_signal']);
    expect(soundFrame(g, b, b, visible).shots).toEqual([]);
  });
});

describe('Odyssey stereo sound bank', () => {
  it('renders every tool, ship action and reward with headroom and continuous loop boundaries', () => {
    expect(new Set(soundBank).size).toBe(soundBank.length);
    for (const id of [
      ...Object.keys(miners),
      ...minimumInterval.keys(),
      ...Object.keys(machines),
    ]) {
      expect(soundBank).toContain(id);
    }
    const signatures = new Set<number>();
    for (const id of soundBank) {
      const length = Math.ceil(bankRate * soundLength(id));
      const left = new Float32Array(length),
        right = new Float32Array(length);
      renderCue(id, left, bankRate, 0);
      renderCue(id, right, bankRate, 1);
      let peak = 0,
        power = 0,
        stereo = 0;
      for (let i = 0; i < length; i++) {
        const l = left[i] ?? 0,
          r = right[i] ?? 0;
        peak = Math.max(peak, Math.abs(l), Math.abs(r));
        power += l * l + r * r;
        stereo += Math.abs(l - r);
      }
      expect(peak, id).toBeLessThan(0.26);
      expect(power, id).toBeGreaterThan(0.001);
      expect(stereo, id).toBeGreaterThan(0.001);
      signatures.add(power);
      for (const data of [left, right]) {
        if (Object.hasOwn(machines, id)) {
          expect(Math.abs((data[0] ?? 0) - (data.at(-1) ?? 0)), id).toBeLessThan(0.009);
        } else {
          expect(Math.abs(data[0] ?? 1), id).toBe(0);
          expect(Math.abs(data.at(-1) ?? 1), id).toBe(0);
        }
      }
    }
    expect(signatures.size).toBe(soundBank.length);
  });
});
