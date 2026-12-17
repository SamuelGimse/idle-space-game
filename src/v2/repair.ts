import {
  ExtrudeGeometry,
  Group,
  MathUtils,
  MeshBasicMaterial,
  Shape,
  Vector3,
} from 'three';

import {
  metalFinish,
} from './finish.ts';
import type {
  Game,
} from './game.ts';
import {
  aftLength,
  bayPoint,
} from './layout.ts';
import {
  Workshop,
} from './odyssey.ts';

const hull = metalFinish(0x867f72, 0.42, 0.59);
const steel = metalFinish(0xa9a9a2, 0.65, 0.35);
const carbon = metalFinish(0x242833, 0.55, 0.52);
const copper = metalFinish(0xbc672d, 0.55, 0.46);
const gold = metalFinish(0xd29a45, 0.68, 0.42);
const windowGlass = metalFinish(0x143242, 0.56, 0.16);
const blue = new MeshBasicMaterial({ color: 0x73ddff });
const lamp = new MeshBasicMaterial({ color: 0xffc272 });
const white = new MeshBasicMaterial({ color: 0xd0f5ff });
const sides = [-1, 1];
type XY = [number, number];

function plate(p: Workshop, m: typeof hull, outline: XY[], z: number, depth: number) {
  const s = new Shape();
  for (const [i, [x, y]] of outline.entries())
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  s.closePath();
  p.add(
    m,
    new ExtrudeGeometry(s, { depth, bevelSize: 0.85, bevelThickness: 0.7, bevelSegments: 2 }),
    0,
    0,
    z,
  );
}

// The tender has a recessed bridge, two cargo racks and independent outboard drives.
function tender() {
  const p = new Workshop();
  plate(
    p,
    carbon,
    [
      [-39, -13],
      [-20, -26],
      [9, -22],
      [29, -12],
      [35, 0],
      [29, 12],
      [9, 22],
      [-20, 26],
      [-39, 13],
    ],
    -8,
    13,
  );
  plate(
    p,
    hull,
    [
      [-23, -14],
      [15, -17],
      [36, -10],
      [42, -4],
      [42, 4],
      [36, 10],
      [15, 17],
      [-23, 14],
    ],
    2,
    7,
  );
  plate(
    p,
    carbon,
    [
      [6, -11],
      [25, -12],
      [36, -7],
      [38, 0],
      [36, 7],
      [25, 12],
      [6, 11],
    ],
    9,
    3,
  );
  plate(
    p,
    windowGlass,
    [
      [16, -9],
      [26, -10],
      [34, -6],
      [36, 0],
      [34, 6],
      [26, 10],
      [16, 9],
    ],
    12,
    2,
  );
  p.line(steel, 0.72, [17, 0, 15], [31, 0, 15], [37, 0, 13]);
  p.box(steel, 11, 0, 13, 6, 19, 2);
  for (const s of sides) {
    const y = s * 30;
    p.line(steel, 1, [10, s * 11, 13], [26, s * 11, 14], [35, s * 7, 14], [39, s * 4, 9]);
    p.line(blue, 0.45, [27, s * 8.5, 15], [33, s * 5.6, 15]);
    p.line(steel, 0.7, [23, s * 10, 15], [30, s * 0.4, 15]);
    p.box(lamp, 39, s * 5, 11, 2.4, 3, 1);
    p.line(carbon, 3.2, [-31, s * 10, 0], [-37, y, 0]);
    p.line(steel, 2, [-10, s * 10, 3], [-27, y, 3]);
    plate(
      p,
      copper,
      [
        [-36, y - s * 5],
        [-7, y - s * 9],
        [15, y - s * 7],
        [4, y + s * 5],
        [-30, y + s * 6],
      ],
      0,
      5,
    );
    p.barrel(carbon, -22, y, 4, 45, 8, 6);
    p.barrel(hull, -10, y, 4, 24, 8, 6.5);
    p.barrel(copper, -26, y, 4, 10, 8.3);
    for (const x of [-39, -34, -30, -20, -4]) p.rim(steel, x, y, 4, 8, 0.75);
    p.barrel(carbon, -47, y, 4, 10, 8, 5);
    p.rim(steel, -52, y, 4, 8, 0.8);
    p.barrel(blue, -52, y, 4, 1.4, 6);
    p.line(steel, 1.15, [-44, y, 10], [-31, y, 13], [-8, y, 12], [3, y, 8]);
    p.box(lamp, -9, y + s * 4, 10, 9, 1.25, 1);
    p.barrel(gold, -8, s * 16, 8, 26, 5);
    for (const x of [-18, -4, 3]) p.rim(carbon, x, s * 16, 8, 5, 0.9);
    // Forks form open cradles for the two mobile repair units.
    p.line(steel, 2.2, [4, s * 20, 5], [12, s * 25, 5], [35, s * 25, 5], [43, s * 21, 5]);
    p.line(carbon, 1.2, [2, s * 17, 5], [14, s * 22, 6], [31, s * 22, 6]);
    p.box(copper, 33, s * 25, 5, 8, 5, 6);
    p.ball(lamp, 42, s * 21, 6, 1.6);
    p.line(steel, 0.52, [-18, y + s * 4, 6], [-22, y + s * 14, 7]);
    p.ball(s > 0 ? blue : lamp, -22, y + s * 14, 7, 1.05);
  }
  p.box(carbon, -18, 0, 10, 40, 20, 3);
  for (const x of [-31, -20, -9]) {
    p.box(hull, x, 0, 13, 9, 18, 4);
    p.box(carbon, x, 0, 15, 7, 13, 1);
    for (let i = -5; i <= 5; i += 2.5) p.box(steel, x, i, 15.8, 6, 0.9, 0.8);
  }
  p.disc(carbon, 1, 0, 13, 7, 5);
  p.disc(gold, 1, 0, 16, 6, 1);
  p.disc(steel, 1, 0, 17, 4, 1);
  p.disc(carbon, 1, 0, 18, 3, 1);
  p.box(lamp, 1, 0, 19, 3, 0.8, 1);
  const model = p.finish();
  model.name = 'Orbital repair tender';
  const jets = sides.map((s) => {
    const q = new Workshop();
    q.barrel(blue, -7, 0, 0, 14, 0.08, 4.4);
    q.barrel(white, -4, 0, 0, 8, 0.3, 4.8);
    const jet = q.finish();
    jet.position.set(-52, s * 30, 4);
    model.add(jet);
    return jet;
  });
  return { model, jets };
}
function mechanic(index: number) {
  const p = new Workshop();
  p.barrel(carbon, 0, 0, 0, 11, 6, 5);
  p.barrel(index ? gold : copper, -1, 0, 0, 7, 6.5, 6);
  p.rim(steel, 2, 0, 0, 6, 0.65);
  p.barrel(windowGlass, 5, 0, 0.6, 5, 5.4, 3.6);
  p.barrel(blue, 7.6, 0, 0.6, 1, 2.3);
  p.box(steel, 0, 0, 6, 6, 7, 1.4);
  p.box(carbon, 0, 0, 6.8, 4, 4, 0.8);
  p.box(lamp, 0, 0, 7.3, 3, 1, 0.5);
  for (const s of sides) {
    p.barrel(steel, -1, s * 7, 0, 9, 2.1);
    p.barrel(carbon, -6, s * 7, 0, 3, 2.4);
    p.barrel(blue, -8, s * 7, 0, 2, 1, 1.8);
    p.disc(carbon, 2, s * 6, 2, 2.5, 3);
    p.disc(gold, 2, s * 6, 4, 1.45, 1);
  }
  const model = p.finish();
  model.name = 'EVA mechanic ' + (index + 1);
  const arms = sides.map((s) => {
    const p = new Workshop();
    p.line(steel, 1, [0, 0, 0], [5, s * 2, -1], [10, 0, -3]);
    p.ball(copper, 5, s * 2, -1, 1.7);
    p.barrel(carbon, 10, 0, -3, 5, 1.4);
    p.line(gold, 0.75, [12, 0, -3], [14, -s * 2, -5]);
    p.ball(s < 0 ? white : lamp, 14, -s * 2, -5, 0.94);
    const arm = p.finish();
    arm.position.set(2, s * 6, 2);
    const tip = new Group();
    tip.position.set(14, -s * 2, -5);
    arm.add(tip);
    model.add(arm);
    return { arm, tip };
  });
  return { model, arms, welding: false };
}

const smooth = (x: number) => MathUtils.smoothstep(x, 0, 1);
export function repairCrew(frame: Group, index = 0) {
  const ship = tender(),
    bots = [mechanic(0), mechanic(1)];
  const root = ship.model;
  frame.add(root, ...bots.map((b) => b.model));
  let last = -1,
    heading = 0,
    side = 1,
    arrival = 0,
    lastAngle = 0;
  const up = new Vector3(0, 0, 1);
  const berth = new Vector3();
  let previous: Game['order'] = null;
  function update(
    g: Game,
    slot?: { x: number; y: number; z?: number },
    covered = true,
    task = g.order,
    count = 1,
  ) {
    const t = g.time;
    if (previous !== task) last = -1;
    previous = task;
    root.visible = !!task && !!slot;
    for (const bot of bots) bot.model.visible = bot.welding = false;
    if (!task || !slot) {
      last = -1;
      return;
    }
    const dt = last < 0 ? 0 : Math.max(0, t - last);
    const phase = 12 - task.left;
    if (last < 0) {
      side = index % 2 ? -1 : 1;
      arrival = t - phase;
      heading = 0;
    } else {
      const turn = g.angle - lastAngle;
      const lag = Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.65;
      berth.applyAxisAngle(up, lag);
      heading += lag;
    }
    lastAngle = g.angle;
    const edge = Math.max(
      172,
      side * slot.y + 92,
      ...g.bays.map((_, i) => side * bayPoint(i, g.design, g.bays).y + 105),
    );
    // Maintain a loose bearing instead of inheriting every change in hull heading.
    const inertia = last < 0 ? 1 : 1 - Math.exp(-dt * 2.1);
    // Port and starboard flight paths with staggered berths along the hull.
    const lane = [0, 0, -1, -1, 1, 1, -2][index] ?? 0;
    const center = count === 1 ? slot.x * 0.76 - 54 : -aftLength(g.bays) / 2 + lane * 164;
    const x = center + 82 * Math.sin(t * 0.54) + 22 * Math.sin(t * 1.11 + index * 0.3);
    const y = side * (edge + 32 + 21 * Math.cos(t * 0.74 + index));
    const z = Math.max(95, (slot.z ?? 0) + 76) + 10 * Math.sin(t * 1.62);
    const yaw = Math.atan2(slot.y - y, slot.x - x) + 0.16 * Math.cos(t * 0.86);
    berth.x += (x - berth.x) * inertia;
    berth.y += (y - berth.y) * inertia;
    berth.z += (z - berth.z) * inertia;
    heading += Math.atan2(Math.sin(yaw - heading), Math.cos(yaw - heading)) * inertia;
    const incoming = 1 - smooth((t - arrival) / 2.4);
    const departing = 1 - smooth(task.left / 1.95);
    root.position.set(
      berth.x - incoming * 640 + departing * 620,
      berth.y + side * (incoming + departing) * 400,
      berth.z + departing * 140,
    );
    root.rotation.set(
      0.13 * Math.sin(1.3 * t),
      0.08 * Math.cos(t * 1.8),
      heading * (1 - incoming - departing) - side * incoming * 0.45 + side * departing * 0.5,
      'ZYX',
    );
    ship.jets.forEach(
      (jet, i) =>
        (jet.scale.x = (0.5 + 1.6 * (incoming + departing)) * (1 + 0.14 * Math.sin(t * 29 + i))),
    );
    bots.forEach((bot, i) => {
      const s = i ? 1 : -1;
      const u = Math.min(
        smooth((phase - 1.9 - i * 0.25) / 1.65),
        smooth((task.left - 1.6 - i * 0.21) / 1.45),
      );
      const angle = t * 1.42 + index + i * Math.PI + 0.36 * Math.sin(3.8 * t + i);
      const a = angle + 0.27 * Math.sin(t * 5 + i);
      const height = (slot.z ?? 0) + (covered ? 83 : 38);
      const home = new Vector3(21, s * 21, 8).applyQuaternion(root.quaternion).add(root.position);
      const radius = 31 + 5 * Math.sin(3.1 * t + i);
      const botX = slot.x + radius * Math.cos(angle),
        botY = slot.y + radius * 0.83 * Math.sin(angle);
      const arc = Math.sin(Math.PI * u);
      bot.model.visible = true;
      bot.model.position.set(
        MathUtils.lerp(home.x, botX, u) + s * 37 * arc,
        MathUtils.lerp(home.y, botY, u) + side * 18 * arc,
        MathUtils.lerp(home.z, height + 4 * Math.sin(t * 4 + i), u) + 37 * arc,
      );
      const dir = Math.atan2(botY - home.y, botX - home.x) + (task.left < 4 ? Math.PI : 0);
      bot.model.rotation.set(
        0.13 * Math.cos(t * 5 + i),
        0.32 * u,
        dir + u * Math.atan2(Math.sin(a + Math.PI - dir), Math.cos(a + Math.PI - dir)),
        'ZYX',
      );
      bot.welding = u > 0.99 && Math.sin(t * 8 + i * 3) > -0.6;
      bot.arms.forEach(({ arm }, j) => {
        arm.rotation.z = (j ? 1 : -1) * (0.8 - 1.05 * u + 0.3 * Math.sin(t * 6 + j + i));
        arm.rotation.y = u * (0.24 + 0.13 * Math.cos(t * 7 + i + j));
      });
    });
    last = t;
  }
  return { update, bots, ship: root };
}
