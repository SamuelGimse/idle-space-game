import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  MeshBasicMaterial,
  type Scene,
  TorusGeometry,
} from 'three';

import {
  metalFinish,
} from './finish.ts';
import {
  Workshop,
} from './odyssey.ts';
import type {
  Point,
} from './space.ts';
import type {
  EnemyType,
  Run,
} from './survival.ts';

const colors = { hound: '#ff5541', ram: '#ff9e45', lancer: '#e482ff', warden: '#ff324b' };
const fleet = new Map<EnemyType, Group>();
function interceptor(kind: EnemyType) {
  const stored = fleet.get(kind);
  if (stored) return stored.clone();
  const body = new Workshop();
  const shell = metalFinish(kind === 'lancer' ? 0xad8dac : 0xb74a32, 0.46, 0.5);
  const frame = metalFinish(0x474452, 0.55, 0.41);
  const trim = metalFinish(0xb2a391, 0.6, 0.36);
  const light = new MeshBasicMaterial({ color: colors[kind] });
  const hot = new MeshBasicMaterial({ color: 0xffe6c8 });
  const boss = kind === 'warden';
  const broad = kind === 'ram' || boss;
  const wing = broad ? 13 : 9;
  const length = kind === 'lancer' ? 25 : 16;
  body.add(frame, new CylinderGeometry(3, 8, 24, 7).rotateZ(-Math.PI / 2), 0, 0, 0);
  body.disc(shell, 0, 0, 5, 7, 3);
  body.disc(frame, 1, 0, 6.7, 5.7, 1.6);
  body.disc(light, 2, 0, 7.6, 3.4, 1.2);
  body.disc(hot, 2, 0, 8.3, 1.65, 1);
  if (boss) {
    body.add(trim, new TorusGeometry(4.1, 0.45, 6, 28), 1.5, 0, 7.7);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      body.add(
        i % 2 ? trim : shell,
        new BoxGeometry(2.2, 1.7, 1).rotateZ(a),
        Math.cos(a) * 6.1,
        Math.sin(a) * 6.1,
        7,
      );
    }
  }
  for (const s of [-1, 1]) {
    const angle = s * (broad ? 0.8 : 0.47);
    body.add(shell, new BoxGeometry(19, 6, 7).rotateZ(angle), -3, s * wing * 0.72, 0);
    body.add(
      frame,
      new CylinderGeometry(0.4, 4, length, 5).rotateZ(-Math.PI / 2 - s * 0.2),
      6,
      s * wing,
      1,
    );
    body.add(light, new BoxGeometry(length * 0.63, 1.45, 1.3).rotateZ(-s * 0.2), 4, s * wing, 4);
    body.add(trim, new CylinderGeometry(2.1, 2.8, 5, 8).rotateZ(-Math.PI / 2), -11, s * 4, 1);
    body.add(light, new CylinderGeometry(2, 0.15, 7, 8).rotateZ(-Math.PI / 2), -17, s * 4, 1);
    body.add(frame, new BoxGeometry(10, 3, 1.4).rotateZ(angle), -4, s * wing * 0.72, 4.2);
    if (broad) {
      body.barrel(frame, -3, s * 14, 1, 15, 4.6, 5.3);
      body.barrel(trim, 4.7, s * 14, 1, 2, 4.4, 3.4);
      body.barrel(light, 6.2, s * 14, 1, 1.5, 3, 2.5);
      body.barrel(frame, 8.5, s * 14, 1, 4, 2, 1.5);
      body.rim(trim, 1.4, s * 14, 1, 5, 0.45);
      for (let i = 0; i < 4; i++) body.box(trim, -7 + i * 2, 14 * s, 6, 1, 3, 0.8);
    }
    if (boss) {
      body.add(
        shell,
        new CylinderGeometry(3.7, 1.8, 20, 6).rotateZ(-Math.PI / 2 + s * 0.87),
        -10,
        s * 12,
        3,
      );
      body.line(frame, 1.35, [-15, s * 5, 6], [-5, s * 18, 6], [5, s * 16, 6]);
      body.line(light, 0.45, [-15, s * 5, 7.3], [-5, s * 18, 7.3], [5, s * 16, 7.3]);
      body.line(trim, 0.45, [-11, s * 2, 6], [-9, s * 7, 5], [3, s * 10, 6], [12, s * 10, 4]);
      body.barrel(shell, -7, s * 6, 6, 7, 2, 1);
      body.barrel(frame, 12, s * 11, 2, 12, 2.4, 1.4);
      body.rim(trim, 15, s * 11, 2, 1.75, 0.5);
      body.barrel(light, 18, s * 11, 2, 2, 1.25, 0.95);
    }
  }
  const model = body.finish();
  fleet.set(kind, model);
  return model.clone();
}
export function enemyView(scene: Scene) {
  const active = new Map<number, Group>();
  return (r: Run, ship: Point) => {
    const alive = new Set<number>();
    for (const e of r.enemies) {
      alive.add(e.id);
      let model = active.get(e.id);
      if (!model) {
        model = interceptor(e.kind);
        active.set(e.id, model);
        scene.add(model);
      }
      model.position.set(e.x - ship.x, ship.y - e.y, 15 + 4 * Math.sin(r.time * 3 + e.id));
      model.rotation.set(0.15 * Math.sin(e.id + r.time * 4), 0, -e.heading, 'ZXY');
      model.scale.setScalar(e.radius / 17);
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
    if (e.kind === 'lancer' || e.kind === 'warden') {
      if (e.cool < 0.58) {
        c.setLineDash([4, 8]);
        line(p, center, color + '8c', 1.4);
        c.setLineDash([]);
      }
    }
    if (e.hp < e.max || e.kind === 'warden') {
      c.fillStyle = '#33151d';
      c.fillRect(p.x - size, p.y - size - 9, 2 * size, 3);
      c.fillStyle = color;
      c.fillRect(p.x - size, p.y - size - 9, (2 * size * e.hp) / e.max, 3);
    }
  }
  for (const s of r.shots) {
    const p = at(s),
      q = at({ x: s.x - s.vx * 0.048, y: s.y - s.vy * 0.048 });
    const color = s.enemy ? '#ff4538' : '#8aeaff';
    c.shadowColor = color;
    c.shadowBlur = 10;
    line(p, q, color, s.enemy ? 6 : 3);
    circle(p, s.enemy ? 3 : 2, '#fffadc', true);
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
    circle(p, fx.radius * scale * t, fx.kind === 'pulse' ? '#75efff' : '#ff7f47');
    if (fx.kind === 'burst') {
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4,
          d = (0.45 + i * 0.08) * fx.radius * scale * t;
        const spark = (n: number) => ({
          x: p.x + Math.cos(a) * d * n,
          y: p.y + Math.sin(a) * d * n,
        });
        line(spark(0.6), spark(1), i % 2 ? '#ff9952' : '#fff3ca', 2);
      }
    }
    c.globalAlpha = 1;
  }
  c.restore();
}
