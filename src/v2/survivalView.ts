import type {
  Group,
  Scene,
} from 'three';

import {
  alien,
  animateAlien,
  colors,
} from './creatures.ts';
import type {
  Point,
} from './space.ts';
import {
  isBoss,
  type Run,
  stone,
  warningTime,
} from './survival.ts';
export function enemyView(scene: Scene) {
  const active = new Map<number, Group>();
  return (r: Run, ship: Point) => {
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
  for (const s of r.shots) {
    const p = at(s),
      q = at({ x: s.x - s.vx * 0.048, y: s.y - s.vy * 0.048 });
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
      line(p, at(fx.end), '#99e8ff', 2);
      continue;
    }
    const t = 1 - fx.life / 0.38;
    c.globalAlpha = 1 - t;
    c.lineWidth = 2;
    const tint = fx.source ? colors[fx.source] : '#ff7f47';
    circle(p, fx.radius * scale * t, fx.kind === 'pulse' ? '#75efff' : tint);
    if (fx.kind === 'burst') {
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
