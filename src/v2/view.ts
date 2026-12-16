import {
  AmbientLight,
  BufferGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import {
  RoomEnvironment,
} from 'three/addons/environments/RoomEnvironment.js';

import {
  spaceFraction,
} from '../sim/spaceCoordinates.ts';
import {
  createCrew,
} from './crew.ts';
import {
  machine,
} from './equipment.ts';
import {
  fracture,
} from './fracture.ts';
import {
  type Game,
  remaining,
  surveyStatus,
  targets,
} from './game.ts';
import {
  rockSize,
} from './game.ts';
import {
  goods,
} from './industry.ts';
import {
  isMiner,
  miners,
  points,
  primary,
  starter,
} from './miners.ts';
import {
  actor,
  bayPoint,
  buildShip,
  engineMounts,
  release,
  spaceModel,
} from './models.ts';
import {
  dock,
  podPort,
} from './pod.ts';
import {
  type Body,
  cell,
  distance,
  isOre,
  type Point,
  profile,
} from './space.ts';
const homeAzimuth = -0.55;
const homeElevation = 0.64;
function dust() {
  const points = [];
  for (let i = 0; i < 12500; i++) {
    const a = spaceFraction(i, 0, 52) * Math.PI * 2;
    const z = spaceFraction(i, 0, 53) * 2 - 1;
    const r = Math.sqrt(1 - z * z);
    const range = 2400 + spaceFraction(i, 0, 54) * 1400;
    points.push(Math.cos(a) * r * range, Math.sin(a) * r * range, z * range);
  }
  const buffer = new BufferGeometry();
  buffer.setAttribute('position', new Float32BufferAttribute(points, 3));
  return new Points(
    buffer,
    new PointsMaterial({
      size: 1.15,
      sizeAttenuation: false,
      color: 0xbfdcff,
      transparent: true,
      opacity: 0.47,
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
    camera = new PerspectiveCamera(42, 1, 3, 7000);
  const environment = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const reflections = generator.fromScene(environment, 0.03, 0.1, 100, { size: 64 });
  environment.dispose();
  generator.dispose();
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.16;
  camera.up.set(0, 0, 1);
  let azimuth = homeAzimuth,
    elevation = homeElevation;
  function orbit(horizontal: number, vertical: number) {
    azimuth += horizontal;
    elevation = Math.max(0.21, Math.min(1.47, elevation + vertical));
  }
  function resetCamera() {
    azimuth = homeAzimuth;
    elevation = homeElevation;
    g.zoom = 1;
  }
  function bearing(dx: number, dy: number) {
    return Math.atan2(dy / Math.sin(elevation), dx) - azimuth;
  }
  const key = new DirectionalLight(0xf1f3ff, 2.5);
  key.position.set(-230, 380, 190);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -335, right: 335, top: 335, bottom: -335, far: 1100 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.normalBias = 0.52;
  key.shadow.bias = -0.00025;
  const rim = new DirectionalLight(0x92b1ce, 0.67);
  rim.position.set(140, -250, 75);
  const stars = dust();
  scene.add(
    key,
    rim,
    new HemisphereLight(0xffeadc, 0x99aed5, 0.095),
    new AmbientLight(0xffffff, 0.06),
    stars,
  );
  const frame = new Group(),
    pilot = createCrew('Callum'),
    child = createCrew('Ellie'),
    crew = pilot.model,
    ellie = child.model,
    launchBay = dock(frame),
    pod = launchBay.pod,
    service = actor('service'),
    podBot = actor('mechanic'),
    helper = actor('mechanic');
  const turrets = new Map<number, Group>();
  const debris = fracture();
  scene.add(debris.mesh);
  let roof = true;
  const setRoof = (visible: boolean) => {
    roof = visible;
  };
  frame.scale.setScalar(0.72);
  const workers: ReturnType<typeof createCrew>[] = [];
  const bots: Group[] = [];
  const scouts = [actor('mechanic'), actor('mechanic'), actor('mechanic')];
  scene.add(...scouts);
  let deck = buildShip(g);
  frame.add(deck, crew, ellie, service, podBot, helper);
  scene.add(frame);
  const objects = new Map<string, Group>();
  let width = 0,
    height = 0,
    scale = 1,
    signature = g.design + JSON.stringify(g.level),
    lastSector = '';
  const position = new Vector3();
  function screen(o: Group) {
    o.getWorldPosition(position);
    position.project(camera);
    return { x: ((1 + position.x) * width) / 2, y: ((1 - position.y) * height) / 2 };
  }
  // Planets occupy a distant layer. Keep their bearing at any camera tilt.
  function worldPosition(b: Body, out: Vector3) {
    const x = b.x - g.position.x,
      y = g.position.y - b.y;
    if (b.kind !== 'planet') return out.set(x, y, -104);
    const u = x * Math.cos(azimuth) - y * Math.sin(azimuth);
    const v = y * Math.cos(azimuth) + x * Math.sin(azimuth);
    return out.set(u * 1.1, v, -1660).applyMatrix4(camera.matrixWorld);
  }
  function bodyScale(b: Body) {
    if (b.kind === 'planet')
      return b.radius * (1 - MathUtils.smoothstep(distance(g.position, b), 1130, 1490));
    let size = 1;
    if (isOre(b.kind)) {
      let amount = remaining(g, b);
      for (const h of g.hits)
        if (h.body.id === b.id)
          amount += h.count * (1 - MathUtils.smoothstep(g.time - h.time, 0, 0.2));
      size = rockSize(amount / b.stock);
    }
    return b.radius * size * (1 - MathUtils.smoothstep(distance(g.position, b), 730, 930));
  }
  function point(b: Point, z = 0) {
    position.set(b.x - g.position.x, g.position.y - b.y, z).project(camera);

    return {
      x: ((position.x + 1) * width) / 2,
      y: ((1 - position.y) * height) / 2,
      visible: position.z >= -1 && position.z <= 1,
    };
  }
  function projectBody(b: Body) {
    worldPosition(b, position).project(camera);
    const p = {
      x: ((1 + position.x) * width) / 2,
      y: ((1 - position.y) * height) / 2,
      visible: position.z >= -1 && position.z <= 1,
    };
    const radius = bodyScale(b);
    const viewDistance = worldPosition(b, position).applyMatrix4(camera.matrixWorldInverse).z;
    return {
      ...p,
      r: (radius * camera.projectionMatrix.elements[5] * height) / (-2 * viewDistance),
    };
  }
  function hit(p: Point) {
    if (!g.trip && !roof && distance(p, screen(pod)) < Math.max(19, 26 * scale)) return 'pod';
    return targets(g)
      .filter((b) => {
        if (!objects.has(b.id)) return false;
        const u = projectBody(b);
        return u.visible && distance(p, u) < Math.max(20, u.r + 6);
      })
      .sort((a, b) => distance(projectBody(a), p) - distance(projectBody(b), p))[0];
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
    scale = Math.min(width / 830, height / 540) * g.zoom;
    const orbitDistance = 715;
    camera.fov = (2 * Math.atan(height / (2 * scale * orbitDistance)) * 180) / Math.PI;
    camera.aspect = width / height;
    camera.position
      .set(
        Math.sin(azimuth) * Math.cos(elevation),
        -Math.cos(azimuth) * Math.cos(elevation),
        Math.sin(elevation),
      )
      .multiplyScalar(orbitDistance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function animateShip() {
    const k = g.design + JSON.stringify(g.level);
    if (k !== signature) {
      signature = k;
      frame.remove(deck);
      release(deck);
      deck = buildShip(g);
      frame.add(deck);
    }
    frame.rotation.order = 'ZYX';
    frame.rotation.z = -g.angle;
    frame.rotation.x = -g.spin * 0.11;
    frame.rotation.y = -g.thrust * 0.035;
    frame.position.z = Math.sin(g.time * 0.8) * 1.4;
    scouts.forEach((scout, index) => {
      const mission = g.missions[index];
      scout.visible = !!mission;
      if (!mission) return;
      const t = Math.min(1, mission.left / 3, (mission.total - mission.left) / 3);
      worldPosition(mission.target, position);
      if (mission.target.kind === 'planet')
        position.addScaledVector(camera.position, mission.target.radius / 715);
      const { x, y, z } = position;
      scout.position.set(
        x * t + Math.cos(g.time * 3) * 15,
        y * t + Math.sin(g.time * 3) * 15,
        24 + (z + 6) * t,
      );
      scout.rotation.z = Math.atan2(y, x);
    });
    pilot.animate(g.time, Math.abs(Math.cos(g.time * 0.21)) * 0.5);
    child.animate(g.time, Math.abs(Math.cos(g.time * 0.26)) * 0.79);
    crew.position.set(131 + 5 * Math.sin(g.time * 0.24), Math.sin(g.time * 0.21) * 24, 1);
    crew.rotation.z = 1.25 + Math.sin(g.time * 0.23) * 0.4;
    ellie.position.set(28 + 20 * Math.sin(g.time * 0.26), 4, 1);
    ellie.rotation.z = Math.cos(g.time * 0.26);
    launchBay.update(g);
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
            : task.id === 'cannon' || isMiner(task.id)
              ? isMiner(task.id)
                ? (points[task.bay] ?? primary)
                : primary
              : task.id === 'solar' || task.id === 'cells'
                ? { x: -122, y: -119 }
                : { x: task.id === 'engine' ? -190 : -126, y: 0 };
      for (const [i, bot] of [podBot, helper].entries()) {
        const travel = Math.min(
          1,
          Math.max(0, (9 - task.left) / 2),
          Math.max(0, (task.left - 2) / 2),
        );
        bot.position.set(
          70 + (slot.x - 70) * travel + 22 * i - 11,
          service.position.y + (slot.y - service.position.y) * travel,
          (roof ? 60 : 32) + 3 * Math.sin(g.time * 5 + i),
        );
        bot.visible = approach === 0;
      }
    }
    const stock = { x: -99, y: 29 };
    for (let i = 0; i < g.bots.length; i++) {
      let bot = bots[i];
      if (!bot) {
        const worker = createCrew('Pip');
        workers.push(worker);
        bot = worker.model;
        frame.add(bot);
        bots.push(bot);
      }
      const job = g.bots[i];
      workers[i]?.animate(g.time + i, job ? 1 : 0);
      let pos = { x: -42 + 16 * (i % 5), y: 0 };
      if (job) {
        const from = job.from === 'stock' ? stock : bayPoint(g.slots.indexOf(job.from));
        const to =
          job.to === 'pod'
            ? { x: -42, y: -33 }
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
        bot.rotation.z = Math.PI / 2 + Math.atan2(b.y - a.y, b.x - a.x);
      }
      if (!job) bot.rotation.z = -0.48;
      bot.position.set(pos.x, pos.y, 1.1);
    }
    const skin = deck.getObjectByName('Outer skin');
    const covered = roof;
    if (skin) skin.visible = covered;
    const cabin = deck.getObjectByName('Cabin');
    if (cabin) cabin.visible = !covered;
    crew.visible = ellie.visible = !covered;
    for (const bot of bots) bot.visible = !covered;
    if (covered && !g.trip) pod.visible = false;
    for (const [i, id] of [null, ...g.mounts].entries()) {
      const slot = i - 1;
      if (slot >= 0 && !id) continue;
      let turret = turrets.get(slot);
      if (!turret) {
        turret = actor('miner', id ?? undefined);
        frame.add(turret);
        turrets.set(slot, turret);
      }
      const pt = points[slot] ?? primary;
      const mount = skin?.getObjectByName('Pad ' + slot);
      const h = mount?.position.z ?? 45;
      turret.position.set(
        covered ? (mount?.position.x ?? pt.x) : pt.x,
        covered ? (mount?.position.y ?? pt.y) : pt.y,
        covered ? h : 23,
      );
      const aim = g.hits.findLast((h) => h.slot === slot)?.body ?? g.aim;
      if (aim) {
        turret.getWorldPosition(position);
        turret.rotation.z =
          g.angle +
          Math.atan2(g.position.y - aim.y - position.y, aim.x - g.position.x - position.x);
      }
    }
  }
  function updateBodies(list: Body[]) {
    const active = new Set<string>();
    for (const b of list) {
      const xy = projectBody(b);
      if (
        !xy.visible ||
        xy.x < -xy.r - 40 ||
        xy.x > width + xy.r + 40 ||
        xy.y < -xy.r - 40 ||
        xy.y > height + xy.r + 40
      )
        continue;
      active.add(b.id);
      let group = objects.get(b.id);
      if (!group) {
        group = spaceModel(b);
        scene.add(group);
        objects.set(b.id, group);
      }
      worldPosition(b, group.position);
      group.scale.setScalar(bodyScale(b));
      group.rotation.z = g.time * 0.06 + b.x;
    }
    for (const [id, group] of objects)
      if (!active.has(id)) {
        scene.remove(group);
        group.traverse((o) => {
          if (o instanceof Mesh && !('isInstancedMesh' in o)) {
            o.geometry.dispose();
            if (o.material.isShaderMaterial) o.material.dispose();
          }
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
    const cameraX = position
      .copy(camera.position)
      .applyMatrix4(frame.matrixWorld.clone().invert()).x;
    const proj = (x: number, y: number, z: number) => {
      position.set(x, y, z).applyMatrix4(frame.matrixWorld).project(camera);
      return { x: ((1 + position.x) * width) / 2, y: ((1 - position.y) * height) / 2 };
    };
    if (!roof)
      for (const sign of [-1, 1]) {
        for (const x of [-42, 42]) {
          const l = proj(x, sign * 82, 19);
          glow(l.x, l.y, 29 * scale, '#ffaf5040');
          const d = proj(x, sign * 17, 4);
          glow(d.x, d.y, 24 * scale, '#ff9a2b33');
        }
      }
    for (const y of engineMounts(g.level.engine)) {
      const nozzle = proj(-218, y, -4);
      if (cameraX < -210) glow(nozzle.x, nozzle.y, scale * 19, '#ffc07fcb');
      if (g.thrust > 0 && cameraX < 100) {
        for (let i = 1; i < 8; i++) {
          const t = proj(-218 - i * (9 + Math.sin(g.time * 28)), y, -4);
          glow(t.x, t.y, (23 - i * 2) * scale, '#ffac615d');
        }
      }
    }
    const reactor = proj(-126, 0, 32);
    if (!roof) glow(reactor.x, reactor.y, 31 * scale, '#80dbff53');
    g.bots.forEach((job, i) => {
      const bot = bots[i];
      if (!bot || roof) return;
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
      const u = point(bit, -Math.min(104, distance(g.position, bit) * 0.36));
      if (!u.visible) continue;
      glow(u.x, u.y, 13, goods[bit.item].color);
      c.fillStyle = '#ffefd6';
      c.fillRect(u.x - 2, u.y - 2, 4, 4);
    }
    for (const h of g.hits) {
      const elapsed = g.time - h.time;
      if (elapsed > 0.33) continue;
      const turret = turrets.get(h.slot);
      if (!turret) continue;
      const t = screen(turret),
        p = projectBody(h.body);
      if (!p.visible) continue;
      const id = g.mounts[h.slot];
      const color = id ? miners[id].color : starter.color;
      c.save();
      c.globalAlpha = Math.min(1, (0.33 - elapsed) * 5);
      c.shadowColor = color;
      c.shadowBlur = 7;
      c.lineWidth = 1.7;
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(t.x, t.y);
      c.lineTo(p.x, p.y);
      c.stroke();
      glow(p.x, p.y, 27, color);
      c.restore();
    }
    c.save();
    c.textAlign = 'center';
    c.font = '600 17px system-ui';
    c.shadowColor = '#000';
    c.shadowBlur = 6;
    for (const [i, receipt] of g.receipts.entries()) {
      const age = g.time - receipt.time;
      c.globalAlpha = Math.min(1, (1.65 - age) * 3);
      c.fillStyle = goods[receipt.item].color;
      const label = '+' + receipt.count + ' ' + goods[receipt.item].name.split(' ')[0];
      const y = height * 0.5 - Math.min(height * 0.24, 94 * scale) - age * 17 - i * 22;
      c.strokeStyle = '#060a10';
      c.lineWidth = 3;
      c.strokeText(label, width / 2, y);
      c.fillText(label, width / 2, y);
    }
    c.restore();
    for (const b of list) {
      const selected = g.priority === b.id || g.aim?.id === b.id;
      if (!selected && isOre(b.kind)) continue;
      if (b.kind !== 'survey' && distance(b, g.position) < 115) continue;
      const p = projectBody(b),
        r = b.kind === 'planet' ? 18 : p.r + 10;
      if (
        !p.visible ||
        p.r < 5 ||
        p.x < -p.r ||
        p.x > width + p.r ||
        p.y < -p.r ||
        p.y > height + p.r
      )
        continue;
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
      c.fillText(
        [b.name, isOre(b.kind) ? remaining(g, b) : surveyStatus(g, b)].filter(Boolean).join(' · '),
        0,
        -r - 8,
      );
      c.restore();
    }
  }
  function render() {
    resize();
    const here = cell(g.position),
      id = here.x + ',' + here.y + ',' + g.design;
    if (id !== lastSector) {
      const palette = profile(here.x, here.y).palette;
      const moods = [
        '#142833',
        '#412517',
        '#2c311d',
        '#301927',
        '#103837',
        '#2e2459',
        '#362919',
        '#142339',
        '#481e22',
        '#252c38',
      ];
      const lights = [
        0xe3f3ff,
        0xffc386,
        0xdde9ab,
        0xffdfbb,
        0xb2e6eb,
        0xfff2ed,
        0xffd899,
        0xe9f6ff,
        0xffc6a4,
        0xeaf4ff,
      ];
      key.color.setHex(lights[g.design] ?? 0xffffff);
      key.intensity = [3.2, 2.7, 1.7, 3.1, 2.7, 2.05, 2.7, 3.6, 2.9, 3][g.design] ?? 2.5;
      scene.environmentIntensity = g.design === 9 ? 0.36 : 0.17;
      canvas.style.background =
        'radial-gradient(ellipse at 12% 15%, ' +
        palette.tint +
        '18, transparent 58%),radial-gradient(ellipse at 63% 27%, ' +
        moods[g.design] +
        '91,transparent 51%),' +
        '#010207';
      lastSector = id;
    }
    stars.position.copy(camera.position);
    stars.rotation.z = 0.035 * Math.sin(g.position.x * 0.0004);
    stars.rotation.x = 0.035 * Math.sin(g.position.y * 0.0004);
    const list = targets(g).filter(
      (b) => distance(g.position, b) < (b.kind === 'planet' ? 1490 : 930),
    );
    animateShip();
    debris.update(g);
    updateBodies(list);
    renderer.render(scene, camera);
    paint(list);
  }
  return {
    render,
    setRoof,
    orbit,
    bearing,
    resetCamera,
    hit,
    dispose() {
      debris.dispose();
      launchBay.dispose();
      reflections.dispose();
      stars.geometry.dispose();
      stars.material.dispose();
      key.shadow.dispose();
      renderer.dispose();
      release(frame);
      for (const group of objects.values()) release(group);
    },
  };
}
