import type {
  Group,
  Scene,
} from 'three';

import {
  alien,
  animateAlien,
  colors,
} from './creatures.ts';
import {
  flyingModel,
  razorRotor,
} from './odyssey.ts';
import type {
  Point,
} from './space.ts';
import {
  isBoss,
  type Run,
  stone,
  warningTime,
} from './survival.ts';
import {
  bladeAngle,
} from './survivalGear.ts';
export function enemyView(scene: Scene) {
  const active = new Map<number, Group>();
  const blades: Group[] = [],
    rockets: Group[] = [];
  function modelAt(pool: Group[], i: number, kind: 'seeker' | 'saw') {
    let model = pool[i];
    if (!model) {
      model = kind === 'saw' ? razorRotor() : flyingModel(kind);
      model.scale.setScalar(kind === 'saw' ? 1.95 : 1.1);
      pool.push(model);
      scene.add(model);
    }
    model.visible = true;
    return model;
  }
  return (r: Run, ship: Point) => {
    for (const model of blades) model.visible = false;
    for (const model of rockets) model.visible = false;
    const count = r.weapons.saw ? Math.min(8, r.weapons.saw + 1) : 0;
    for (let i = 0; i < count; i++) {
      const a = bladeAngle(r.time, i, count);
      const model = modelAt(blades, i, 'saw');
      model.position.set(175 * Math.cos(a), -175 * Math.sin(a), 18);
      model.rotation.z = r.time * 12;
    }
    let i = 0;
    for (const shot of r.shots)
      if (shot.rocket) {
        const model = modelAt(rockets, i++, 'seeker');
        model.position.set(shot.x - ship.x, ship.y - shot.y, 18);
        model.rotation.z = -Math.atan2(shot.vy, shot.vx);
      }
    const alive = new Set<number>();
    for (const e of r.enemies) {
      alive.add(e.id);
      let model = active.get(e.id);
      if (!model) {
        model = alien(e.kind);
        active.set(e.id, model);
        scene.add(model);
      }
      model.position.set(e.x - ship.x, ship.y - e.y, 15 + 4 * Math.sin(r.time * 3 + e.id));
      animateAlien(model, e, r.time);
    }
    for (const [id, model] of active)
      if (!alive.has(id)) {
        scene.remove(model);
        active.delete(id);
      }
  };
}

export function paintBattle(
  c: CanvasRenderingContext2D,
  r: Run,
  ship: Point,
  project: (p: Point, z: number) => Point,
  scale: number,
  width: number,
  height: number,
) {
  const at = (p: Point) => project(p, 18);
  const center = at(ship);
  c.save();
  c.lineCap = 'round';
  function circle(p: Point, size: number, color: string, fill = false) {
    c.beginPath();
    c.arc(p.x, p.y, size, 0, Math.PI * 2);
    if (fill) {
      c.fillStyle = color;
      c.fill();
    } else {
      c.strokeStyle = color;
      c.stroke();
    }
  }
  function line(a: Point, b: Point, color: string, w: number) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
  if (r.hurt > 3.56) {
    const red = c.createRadialGradient(
      width / 2,
      height / 2,
      0,
      width / 2,
      height / 2,
      Math.hypot(width, height) / 2,
    );
    red.addColorStop(0.48, '#ff180000');
    red.addColorStop(1, '#f5362766');
    c.fillStyle = red;
    c.fillRect(0, 0, width, height);
  }
  if (r.shield > 0) {
    c.lineWidth = 1.5;
    circle(center, 152 * scale, '#79dfff88');
  }
  for (const bit of r.scrap) {
    const p = at(bit),
      d = scale * (5 + Math.min(bit.value, 6) + Math.sin(6 * r.time + bit.x));
    c.save();
    c.translate(p.x, p.y);
    c.rotate(Math.PI / 4);
    c.fillStyle = '#73f7ff';
    c.shadowBlur = 12;
    c.shadowColor = '#22ccff';
    c.fillRect(-d / 2, -d / 2, d, d);
    c.restore();
  }
  for (const e of r.enemies) {
    const p = at(e),
      size = e.radius * scale,
      color = colors[e.kind];
    if (p.x < 15 || p.y < 15 || p.x > width - 15 || p.y > height - 15) {
      const a = Math.atan2(p.y - height / 2, p.x - width / 2);
      const radius = Math.min(
        (width / 2 - 19) / Math.abs(Math.cos(a)),
        (height / 2 - 19) / Math.abs(Math.sin(a)),
      );
      c.save();
      c.translate(width / 2 + Math.cos(a) * radius, height / 2 + Math.sin(a) * radius);
      c.rotate(a);
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(6, 0);
      c.lineTo(-4, 4);
      c.lineTo(-4, -4);
      c.fill();
      c.restore();
      continue;
    }
    if (e.chilled && e.chilled > 0) circle(p, size, '#75d6ff44', true);
    if (e.flash > 0) circle(p, size, '#fff4bb88', true);
    if (stone(e.kind) && e.cool > 0 && e.cool <= warningTime) {
      const end = at({ x: e.x + Math.cos(e.heading) * 427, y: e.y + Math.sin(e.heading) * 427 });
      c.setLineDash([6, 7]);
      line(p, end, color + '99', 2);
      c.setLineDash([]);
      circle(p, size * (1 + e.cool), color);
    }
    if (e.hp < e.max || isBoss(e.kind)) {
      c.fillStyle = '#33151d';
      c.fillRect(p.x - size, p.y - size - 9, 2 * size, 3);
      c.fillStyle = color;
      c.fillRect(p.x - size, p.y - size - 9, (2 * size * e.hp) / e.max, 3);
    }
  }
  if (r.weapons.saw) {
    const count = Math.min(8, r.weapons.saw + 1);
    for (let i = 0; i < count; i++) {
      const angle = bladeAngle(r.time, i, count);
      const point = (a: number) =>
        at({ x: ship.x + 175 * Math.cos(a), y: ship.y + 175 * Math.sin(a) });
      for (let k = 2; k < 11; k++) {
        line(
          point(angle - k * 0.075),
          point(angle - (k + 1) * 0.075),
          'rgba(135,217,239,' + (11 - k) * 0.051 + ')',
          2.2,
        );
      }
    }
  }
  for (const shell of r.shells) {
    const p = at(shell),
      source = shell.origin ? at(shell.origin) : center,
      size = scale * shell.radius;
    c.lineWidth = 1.4;
    c.setLineDash([8, 7]);
    circle(p, size, '#ff915e99');
    c.setLineDash([]);
    circle(p, (size * shell.delay) / 0.65, '#ffd891');
    const q = {
      x: p.x + ((source.x - p.x) * shell.delay) / 0.65,
      y:
        p.y +
        ((source.y - p.y) * shell.delay) / 0.65 -
        70 * Math.sin((Math.PI * shell.delay) / 0.65),
    };
    circle(q, 5, '#ff9a50', true);
    circle(q, 2.5, '#fff3ce', true);
  }
  for (const s of r.shots) {
    const p = at(s),
      q = at({ x: s.x - s.vx * 0.048, y: s.y - s.vy * 0.048 });
    if (s.rocket) {
      const len = Math.max(1, Math.hypot(s.vx, s.vy));
      const jet = (d: number) => at({ x: s.x - (d * s.vx) / len, y: s.y - (d * s.vy) / len });
      c.shadowColor = '#ff813c';
      c.shadowBlur = 8;
      line(jet(10), jet(48), '#ff7527aa', 4);
      line(jet(10), jet(34), '#ffeda2', 1.8);
      continue;
    }
    const color = '#bbdfeb';
    c.shadowColor = color;
    c.shadowBlur = 5;
    line(p, q, color, Math.min(3, 1.45 + 0.14 * r.levels.rail));
    circle(p, 2, '#fffadc', true);
  }
  c.shadowBlur = 0;
  for (const fx of r.effects) {
    const p = at(fx);
    if (fx.end) {
      const q = at(fx.end);
      c.save();
      if (fx.kind === 'beam') {
        c.globalAlpha = fx.life / 0.38;
        line(p, q, '#46dff545', 2 * fx.radius * scale);
        line(p, q, '#39c6ec', 7);
        line(p, q, '#f4ffff', 3);
      } else {
        c.shadowColor = '#8781ff';
        c.shadowBlur = 7;
        let last = p;
        for (let i = 1; i <= 12; i++) {
          const t = i / 12,
            k = i === 12 ? 0 : 8 * Math.sin(i * 31.8 + fx.life * 45);
          const next = { x: p.x + (q.x - p.x) * t + k, y: p.y + (q.y - p.y) * t - 0.74 * k };
          line(last, next, '#958afe99', 5);
          line(last, next, '#f4ecff', 1.6);
          last = next;
        }
      }
      c.restore();
      continue;
    }
    const t = 1 - fx.life / 0.38;
    c.globalAlpha = 1 - t;
    c.lineWidth = 2;
    const tint = fx.source ? colors[fx.source] : '#ff7f47';
    circle(p, fx.radius * scale * t, fx.kind === 'pulse' ? '#75efff' : tint);
    if (fx.kind === 'critical') {
      c.font = 'bold 12px monospace';
      c.fillStyle = '#ffe2a6';
      c.fillText('CRIT', p.x - 15, p.y - 19 - 32 * t);
    }
    if (fx.kind === 'explosion') circle(p, fx.radius * scale * Math.sqrt(t), '#ff974438', true);
    if (fx.kind === 'burst' || fx.kind === 'explosion') {
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4,
          d = (0.45 + i * 0.08) * fx.radius * scale * t;
        const spark = (n: number) => ({
          x: p.x + Math.cos(a) * d * n,
          y: p.y + Math.sin(a) * d * n,
        });
        line(spark(0.6), spark(1), i % 2 ? tint : '#fff3ca', 2);
      }
    }
    c.globalAlpha = 1;
  }
  c.restore();
}
