import {
  AmbientLight,
  BufferGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Mesh,
  OrthographicCamera,
  PCFShadowMap,
  Points,
  PointsMaterial,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';

import {
  spaceFraction,
} from '../sim/spaceCoordinates.ts';
import {
  machine,
} from './equipment.ts';
import {
  type Game,
  remaining,
  targets,
} from './game.ts';
import {
  goods,
} from './industry.ts';
import {
  actor,
  bayPoint,
  buildShip,
  release,
  spaceModel,
} from './models.ts';
import {
  type Body,
  cell,
  distance,
  isOre,
  type Point,
  profile,
} from './space.ts';

export const tilt = 0.855;
export const podPort = { x: 153, y: -93 };
function dust() {
  const points = [];
  for (let i = 0; i < 3000; i++)
    points.push(
      (spaceFraction(i, 0, 52) - 0.5) * 3600,
      (spaceFraction(i, 0, 53) - 0.5) * 3600,
      -620,
    );
  const buffer = new BufferGeometry();
  buffer.setAttribute('position', new Float32BufferAttribute(points, 3));
  return new Points(
    buffer,
    new PointsMaterial({
      size: 1.45,
      sizeAttenuation: false,
      color: 0xbfdcff,
      transparent: true,
      opacity: 0.72,
    }),
  );
}

export function createView(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement, g: Game) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const ctx = overlay.getContext('2d');
  if (!ctx) throw new Error('Missing overlay context');
  const c = ctx;
  const scene = new Scene(),
    camera = new OrthographicCamera(-1, 1, 1, -1, 1, 4600);
  camera.up.set(0, 0, 1);
  camera.position.set(0, -Math.sqrt(1 - tilt * tilt) * 2100, tilt * 2100);
  camera.lookAt(0, 0, 0);
  const key = new DirectionalLight(0xffe3c4, 2.08);
  key.position.set(-260, 175, 430);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -335, right: 335, top: 335, bottom: -335, far: 1100 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.normalBias = 0.52;
  key.shadow.bias = -0.00025;
  const rim = new DirectionalLight(0x76bfff, 1.35);
  rim.position.set(60, -300, 140);
  const stars = dust();
  const starPositions = stars.geometry.getAttribute('position');
  const homeStars = starPositions.array.slice();
  scene.add(
    key,
    rim,
    new HemisphereLight(0xffeadc, 0x99aed5, 0.75),
    new AmbientLight(0xffffff, 0.16),
    stars,
  );
  const frame = new Group(),
    crew = actor('callum'),
    ellie = actor('ellie'),
    pod = actor('pod'),
    service = actor('service'),
    podBot = actor('mechanic'),
    helper = actor('mechanic'),
    turret = actor('miner');
  const bots: Group[] = [];
  const scouts = [actor('mechanic'), actor('mechanic'), actor('mechanic')];
  scene.add(...scouts);
  const second = actor('miner');
  frame.add(second);
  second.position.set(133, -84, 19);
  let deck = buildShip(g);
  frame.add(deck, crew, ellie, pod, service, podBot, helper, turret);
  scene.add(frame);
  const objects = new Map<string, Group>();
  let width = 0,
    height = 0,
    scale = 1,
    signature = JSON.stringify(g.level),
    lastSector = '';
  const position = new Vector3();
  function screen(o: Group) {
    o.getWorldPosition(position);
    position.project(camera);
    return { x: ((1 + position.x) * width) / 2, y: ((1 - position.y) * height) / 2 };
  }
  function point(b: Point) {
    return {
      x: width / 2 + (b.x - g.position.x) * scale,
      y: height / 2 + (b.y - g.position.y) * scale * tilt,
    };
  }
  function hit(p: Point) {
    if (!g.trip && distance(p, screen(pod)) < Math.max(19, 26 * scale)) return 'pod';
    return targets(g)
      .filter((b) => distance(p, point(b)) < Math.max(20, b.radius * scale + 6))
      .sort((a, b) => distance(point(a), p) - distance(point(b), p))[0];
  }
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio);
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      overlay.width = width * dpr;
      overlay.height = height * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    scale = Math.min(width / 1010, height / 665) * g.zoom;
    Object.assign(camera, {
      left: -width / scale / 2,
      right: width / scale / 2,
      top: height / scale / 2,
      bottom: -height / scale / 2,
    });
    camera.updateProjectionMatrix();
  }
  function animateShip() {
    const k = JSON.stringify(g.level);
    if (k !== signature) {
      signature = k;
      frame.remove(deck);
      release(deck);
      deck = buildShip(g);
      frame.add(deck);
    }
    frame.rotation.z = -g.angle;
    scouts.forEach((scout, index) => {
      const mission = g.missions[index];
      scout.visible = !!mission;
      if (!mission) return;
      const t = Math.min(1, mission.left / 3, (mission.total - mission.left) / 3);
      const x = mission.target.x - g.position.x,
        y = g.position.y - mission.target.y;
      scout.position.set(x * t + Math.cos(g.time * 3) * 15, y * t + Math.sin(g.time * 3) * 15, 24);
      scout.rotation.z = Math.atan2(y, x);
    });
    crew.position.set(173 + 6 * Math.sin(g.time * 0.24), Math.sin(g.time * 0.21) * 24, 1);
    crew.rotation.z = 1.25 + Math.sin(g.time * 0.23) * 0.4;
    ellie.position.set(43 + 27 * Math.sin(g.time * 0.26), 4, 1);
    ellie.rotation.z = Math.cos(g.time * 0.26);
    const away = g.trip ? Math.min(1, Math.min(g.travelTime - g.trip, g.trip) / 2) : 0;
    pod.position.set(podPort.x + away * 400, podPort.y - away * 1060, 4 + away * 80);
    pod.rotation.z = -0.9 * away;
    const task = g.order;
    service.visible = podBot.visible = helper.visible = !!task;
    if (task) {
      const approach = 1 - Math.min(1, (12 - task.left) / 3, task.left / 2);
      service.position.set(70, 166 + 900 * approach, 18);
      const slot =
        machine(task.id) || task.id === 'room'
          ? bayPoint(task.bay)
          : task.id === 'pod'
            ? podPort
            : task.id === 'cannon' || task.id === 'beam'
              ? { x: 133, y: task.id === 'cannon' ? 84 : -84 }
              : task.id === 'solar' || task.id === 'cells'
                ? { x: -160, y: -119 }
                : { x: -164, y: 0 };
      for (const [i, bot] of [podBot, helper].entries()) {
        const travel = Math.min(
          1,
          Math.max(0, (9 - task.left) / 2),
          Math.max(0, (task.left - 2) / 2),
        );
        bot.position.set(
          70 + (slot.x - 70) * travel + 22 * i - 11,
          service.position.y + (slot.y - service.position.y) * travel,
          32 + 3 * Math.sin(g.time * 5 + i),
        );
        bot.visible = approach === 0;
      }
    }
    const stock = { x: -84, y: 39 };
    for (let i = 0; i < g.bots.length; i++) {
      let bot = bots[i];
      if (!bot) {
        bot = actor('bot');
        frame.add(bot);
        bots.push(bot);
      }
      const job = g.bots[i];
      let pos = { x: -84 + 16 * (i % 7), y: 0 };
      if (job) {
        const from = job.from === 'stock' ? stock : bayPoint(g.slots.indexOf(job.from));
        const to =
          job.to === 'pod'
            ? { x: 154, y: -71 }
            : job.to === 'stock'
              ? stock
              : bayPoint(g.slots.indexOf(job.to));
        const progress = (1 - job.left / job.total) * 2;
        const route = [
          { x: from.x, y: 0 },
          from,
          { x: from.x, y: 0 },
          { x: to.x, y: 0 },
          to,
          { x: to.x, y: 0 },
          { x: from.x, y: 0 },
        ];
        const step = progress * 3,
          index = Math.floor(step);
        const a = route[index] ?? stock,
          b = route[index + 1] ?? stock;
        pos = { x: a.x + (b.x - a.x) * (step - index), y: a.y + (b.y - a.y) * (step - index) };
        bot.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      }
      bot.position.set(pos.x, pos.y, 3 + Math.sin(g.time * 7 + i) * 1.3);
    }
    second.visible = g.level.beam > 0;
    second.rotation.z = turret.rotation.z;
    turret.position.set(133, 84, 19);
    if (g.aim)
      turret.rotation.z =
        g.angle -
        Math.atan2(
          g.aim.y - g.position.y - 133 * Math.sin(g.angle) + 84 * Math.cos(g.angle),
          g.aim.x - g.position.x - 133 * Math.cos(g.angle) - 84 * Math.sin(g.angle),
        );
  }
  function updateBodies(list: Body[]) {
    const active = new Set<string>();
    for (const b of list) {
      const xy = point(b);
      if (xy.x < -150 || xy.x > width + 150 || xy.y < -150 || xy.y > height + 150) continue;
      active.add(b.id);
      let group = objects.get(b.id);
      if (!group) {
        group = spaceModel(b);
        scene.add(group);
        objects.set(b.id, group);
      }
      const depth = b.kind === 'planet' ? -270 : -135;
      group.position.set(
        b.x - g.position.x,
        g.position.y - b.y - (depth * Math.sqrt(1 - tilt * tilt)) / tilt,
        depth,
      );
      group.scale.setScalar(
        b.radius * (isOre(b.kind) ? 0.65 + (0.35 * remaining(g, b)) / b.stock : 1),
      );
      group.rotation.z = g.time * 0.06 + b.x;
    }
    for (const [id, group] of objects)
      if (!active.has(id)) {
        scene.remove(group);
        group.traverse((o) => {
          if (o instanceof Mesh && !('isInstancedMesh' in o)) o.geometry.dispose();
        });
        release(group);
        objects.delete(id);
      }
  }
  function glow(x: number, y: number, r: number, color: string) {
    const gradient = c.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = gradient;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function paint(list: Body[]) {
    c.clearRect(0, 0, width, height);
    const proj = (x: number, y: number, z: number) => {
      position.set(x, y, z).applyMatrix4(frame.matrixWorld).project(camera);
      return { x: ((1 + position.x) * width) / 2, y: ((1 - position.y) * height) / 2 };
    };
    for (const sign of [-1, 1]) {
      for (const x of [-84, 0, 84]) {
        const l = proj(x, sign * 82, 19);
        glow(l.x, l.y, 29 * scale, '#ffa32a95');
        const d = proj(x, sign * 17, 4);
        glow(d.x, d.y, 24 * scale, '#ff9a2b69');
      }
      const nozzle = proj(-256, 39 * sign, -4);
      glow(nozzle.x, nozzle.y, scale * 19, '#69dcffcf');
      if (g.thrust > 0) {
        for (let i = 1; i < 8; i++) {
          const t = proj(-256 - i * (9 + Math.sin(g.time * 28)), 39 * sign, -4);
          glow(t.x, t.y, (23 - i * 2) * scale, '#4ddaff85');
        }
      }
    }
    const reactor = proj(-168, 0, 27);
    glow(reactor.x, reactor.y, 37 * scale, '#42fff899');
    g.bots.forEach((job, i) => {
      const bot = bots[i];
      if (!bot) return;
      const p = screen(bot);
      if (job && job.left / job.total < 0.83 && job.left / job.total > 0.34) {
        c.fillStyle = goods[job.item].color;
        c.fillRect(p.x - 4, p.y - 14 * scale, 8, 6);
      }
    });
    if (helper.visible) {
      const p = screen(helper);
      glow(p.x, p.y, 15 + Math.sin(g.time * 41) * 6, '#ffcc55');
    }
    for (const bit of g.fragments) {
      const u = point(bit);
      glow(u.x, u.y, 13, goods[bit.item].color);
      c.fillStyle = '#ffefd6';
      c.fillRect(u.x - 2, u.y - 2, 4, 4);
    }
    if (g.aim && g.flash > 0) {
      const t = screen(turret),
        p = point(g.aim);
      c.save();
      c.globalAlpha = Math.min(1, g.flash * 5);
      c.shadowColor = '#ff9637';
      c.shadowBlur = 12;
      c.lineWidth = 2.7;
      c.strokeStyle = '#ffdd87';
      c.beginPath();
      c.moveTo(t.x, t.y);
      c.lineTo(p.x, p.y);
      c.stroke();
      if (second.visible) {
        const origin = screen(second);
        c.strokeStyle = '#84efff';
        c.beginPath();
        c.moveTo(origin.x, origin.y);
        c.lineTo(p.x, p.y);
        c.stroke();
      }
      glow(p.x, p.y, 34, '#ffb03a');
      c.restore();
    }
    for (const b of list) {
      const selected = g.priority === b.id || g.aim?.id === b.id;
      if (!selected && isOre(b.kind)) continue;
      if (distance(b, g.position) < 115) continue;
      const p = point(b),
        r = b.radius * scale + 10;
      c.save();
      c.translate(p.x, p.y);
      c.strokeStyle = selected ? '#ffc86f' : '#7de8eb';
      c.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(0, 0, r, 0.5 + (i * Math.PI) / 2, 1.05 + (i * Math.PI) / 2);
        c.stroke();
      }
      c.fillStyle = '#f1edf1';
      c.font = '600 12px system-ui';
      c.textAlign = 'center';
      c.shadowColor = '#000';
      c.shadowBlur = 4;
      c.fillText(b.name + (isOre(b.kind) ? '  ·  ' + remaining(g, b) : ''), 0, -r - 8);
      c.restore();
    }
  }
  function render() {
    resize();
    const here = cell(g.position),
      id = here.x + ',' + here.y;
    if (id !== lastSector) {
      const palette = profile(here.x, here.y).palette;
      canvas.style.background =
        'radial-gradient(ellipse at 12% 15%, ' +
        palette.tint +
        '88, transparent 58%),radial-gradient(ellipse at 92% 82%, #22264677,transparent 57%),' +
        palette.background;
      lastSector = id;
    }
    for (let i = 0; i < starPositions.count; i++) {
      const x = (homeStars[3 * i] ?? 0) - g.position.x * 0.17,
        y = (homeStars[3 * i + 1] ?? 0) + g.position.y * 0.17;
      starPositions.setXY(
        i,
        x - Math.round(x / 3600) * 3600,
        y - Math.round(y / 3600) * 3600 + 375,
      );
    }
    starPositions.needsUpdate = true;
    const list = targets(g);
    animateShip();
    updateBodies(list);
    renderer.render(scene, camera);
    paint(list);
  }
  return {
    render,
    hit,
    dispose() {
      renderer.dispose();
      release(frame);
      for (const group of objects.values()) release(group);
    },
  };
}
