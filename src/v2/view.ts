import {
  AmbientLight,
  BufferGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Frustum,
  Group,
  HemisphereLight,
  MathUtils,
  Matrix4,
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
  designAt,
  outline,
} from './designs.ts';
import {
  machine,
  plantingRate,
  room,
} from './equipment.ts';
import {
  exhaust,
} from './exhaust.ts';
import {
  dayTime,
  turnToward,
} from './family.ts';
import {
  familyProps,
} from './familyProps.ts';
import {
  fracture,
} from './fracture.ts';
import {
  type Game,
  remaining,
  surveyStatus,
  targets,
  watch,
  workingOrders,
} from './game.ts';
import {
  rockSize,
} from './game.ts';
import {
  drawGear,
  podArt,
} from './gearArt.ts';
import {
  botRoute,
  gardenStop,
  goods,
  lineKey,
  patrolPoint,
  recipes,
  unit as salePrice,
} from './industry.ts';
import {
  aftLength,
  deckLabel,
  shown,
} from './layout.ts';
import {
  goldCredits,
  mineralById,
} from './minerals.ts';
import {
  botsPerTower,
  flies,
  isMiner,
  miners,
  mountPoint,
  points,
  primary,
  starter,
} from './miners.ts';
import {
  dockPoint,
  type MiningFlight,
} from './mining.ts';
import {
  actor,
  bayPoint,
  buildShip,
  release,
  spaceModel,
} from './models.ts';
import {
  botTower,
  extractor,
  flyingModel,
  lightCannon,
  panelCenter,
  Prospector,
  setShutters,
} from './odyssey.ts';
import {
  paintSprite,
  spritesReady,
} from './pixelCrew.ts';
import {
  pixelRatio,
  pixelView,
} from './pixelView.ts';
import {
  dock,
  podPort,
} from './pod.ts';
import {
  orbitRadius,
} from './prospectors.ts';
import {
  displayRatios,
  mobileDisplay,
} from './renderBudget.ts';
import {
  renderLifetime,
} from './renderLifetime.ts';
import {
  repairCrew,
} from './repair.ts';
import {
  type Body,
  bodySpin,
  cell,
  distance,
  isOre,
  type Point,
  profile,
  span,
} from './space.ts';
import {
  magnetRadius,
  profile as toolProfile,
} from './toolStats.ts';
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
      opacity: 0.39,
    }),
  );
}

import {
  type ItemId,
  items as relics,
  type WeaponId,
  weaponMounts,
} from './survivalGear.ts';
import {
  enemyView,
  entryDistance,
  paintBattle,
} from './survivalView.ts';
export function createView(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement, g: Game) {
  const lifetime = renderLifetime();
  const mobile = mobileDisplay();
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !mobile,
    alpha: true,
    powerPreference: mobile ? 'low-power' : 'default',
  });
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = PCFShadowMap;
  const ctx = overlay.getContext('2d');
  if (!ctx) throw new Error('Missing overlay context');
  const c = ctx;
  const scene = new Scene(),
    camera = new PerspectiveCamera(42, 1, 3, 7000);
  const hostiles = enemyView(scene);
  const environment = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const reflections = generator.fromScene(environment, 0.03, 0.1, 100, { size: 64 });
  environment.dispose();
  generator.dispose();
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.16;
  // Turn around the same focal point. Only opening the deck tilts the camera.
  let azimuth = 0,
    pitch = 0,
    changedAt = 0,
    previousPitch = 0;
  const cabinPitch = MathUtils.degToRad(27);
  function orbit(horizontal: number) {
    azimuth += horizontal;
  }
  function resetCamera() {
    azimuth = 0;
  }
  function bearing(dx: number, dy: number) {
    return Math.atan2(dy / Math.cos(pitch), dx) - azimuth;
  }
  const key = new DirectionalLight(0xf1f3ff, 2.5);
  key.position.set(200, 360, 205);
  key.castShadow = !mobile;
  Object.assign(key.shadow.camera, { left: -335, right: 335, top: 335, bottom: -335, far: 1100 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.normalBias = 0.52;
  key.shadow.bias = -0.00025;
  const rim = new DirectionalLight(0x92b1ce, 0.37);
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
    pod = launchBay.pod;
  const fleet: ReturnType<typeof repairCrew>[] = [];
  const turrets = new Map<number, Group>();
  const drive = exhaust();
  frame.add(drive.group);
  const defense = g.survival ? lightCannon() : undefined;
  const battery = new Map<number | WeaponId, Group>();
  const models = {
    rockets: ['seeker', -41, 24],
    bots: ['drone', 0, -25],
    mortar: ['bomb', -41, -24],
    tesla: ['arc', 42, 23],
    lance: ['lance', 42, -23],
    saw: ['saw', 0, 25],
  } as const;
  if (defense) {
    frame.add(defense);
    defense.position.z = 70;
  }
  const airborne = new Map<MiningFlight, Group>();
  const trails = new WeakMap<MiningFlight, (Point & { z: number; time: number })[]>();
  function updateFlights() {
    for (const [flight, obj] of airborne) {
      if (g.flights.includes(flight)) continue;
      lifetime.rememberTree(obj);
      scene.remove(obj);
      airborne.delete(flight);
    }
    for (const f of g.flights) {
      let obj = airborne.get(f);
      if (!obj) {
        obj = f.drill ? new Prospector(true) : flyingModel(f.kind);
        airborne.set(f, obj);
        scene.add(obj);
      }
      const r = bodyScale(f.body);
      const approach =
        f.phase === 'home'
          ? Math.min(1, distance(f, dockPoint(g, f.slot)) / 250)
          : f.phase === 'work' || (f.visited.length && f.kind === 'bounce')
            ? 1
            : Math.min(1, f.elapsed / f.duration);
      // Prospectors hover beside the rock. Keep their work ring near its
      // depth so perspective doesn't stack the near side over the surface.
      const overRock =
        f.kind === 'drone' ? 1 - MathUtils.smoothstep(distance(f, f.body), r * 0.75, r + 30) : 1;
      const clearance = 14 + r * Math.max(overRock, Math.sin(Math.PI * approach));
      const dock = g.survival && f.kind === 'drone' ? turrets.get(f.slot) : undefined;
      const emerge =
        f.launching !== undefined
          ? MathUtils.smoothstep(f.launching, 0.23, 0.44)
          : 1 - MathUtils.smoothstep(f.landing ?? 0, 0, 0.25);
      const height = dock ? dock.position.z + 8 + 27 * emerge : 50;
      obj.visible = emerge > 0;
      const z = height + (-104 + clearance - height) * approach + (f.lift ?? 0);
      if (f.kind === 'seeker') {
        const trail = trails.get(f) ?? [];
        if (g.time - (trail[0]?.time ?? -1) >= 0.013) {
          trail.unshift({ x: f.x, y: f.y, z, time: g.time });
          while (trail.length && g.time - (trail.at(-1)?.time ?? 0) > 0.23) trail.pop();
          trails.set(f, trail);
        }
      }
      obj.position.set(f.x - g.position.x, g.position.y - f.y, z);
      obj.rotation.z = -f.heading;
      if (obj instanceof Prospector) {
        if (f.phase === 'out') {
          const facing = Math.atan2(f.y - f.body.y, f.body.x - f.x);
          const angle = facing - obj.rotation.z;
          obj.rotation.z +=
            Math.atan2(Math.sin(angle), Math.cos(angle)) * MathUtils.smoothstep(approach, 0.79, 1);
        }
        if (f.drill && f.phase === 'work') {
          // Follow the interpolated surface as chips break off.
          obj.position.set(
            f.body.x - g.position.x - (r + 19) * Math.cos(f.heading),
            g.position.y - f.body.y + (r + 19) * Math.sin(f.heading),
            -104 + Math.min(10, r * 0.3),
          );
        }
        obj.animate(f.phase, f.elapsed, f.cargo, g.time + f.slot * 1.7);
      }
      if (f.kind === 'saw' || f.kind === 'vortex') obj.rotation.z += g.time * 10;
      if (f.kind === 'bomb' || f.kind === 'bounce') obj.rotation.y = g.time * 5;
    }
  }
  const debris = fracture();
  scene.add(debris.mesh);
  let roof = true;
  const setRoof = (visible: boolean) => {
    if (roof === visible) return;
    changedAt = g.time;
    previousPitch = pitch;
    roof = visible;
  };
  frame.scale.setScalar(0.72);
  const fittings = g.survival ? podArt() : undefined;
  if (fittings) frame.add(fittings.mesh);
  const workers: ReturnType<typeof createCrew>[] = [];
  let previousBotTime = 0;
  const bots: Group[] = [];
  const scouts = [actor('mechanic'), actor('mechanic'), actor('mechanic')];
  scene.add(...scouts);
  let deck = buildShip(g);
  const props = familyProps();
  frame.add(deck, crew, ellie, props.group);
  scene.add(frame);
  const objects = new Map<string, Group>();
  let cameraRetreat = 1;
  let drawRange = 930,
    planetRange = 1490;
  let visibleBodies: Body[] = [];
  let width = 0,
    height = 0,
    scale = 1,
    signature = g.design + JSON.stringify([g.level, g.slots, g.bays, g.solarSides]),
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
    return out.set(u, v, -1660 * cameraRetreat).applyMatrix4(camera.matrixWorld);
  }
  function bodyScale(b: Body) {
    if (b.kind === 'planet')
      return (
        b.radius *
        (1 - MathUtils.smoothstep(distance(g.position, b), planetRange - 360, planetRange))
      );
    let size = 1;
    if (isOre(b.kind)) {
      let amount = remaining(g, b);
      for (const h of g.hits)
        if (h.body.id === b.id)
          amount += h.count * (1 - MathUtils.smoothstep(g.time - h.time, 0, 0.2));
      size = rockSize(amount / b.stock);
    }
    return (
      b.radius *
      size *
      (1 - MathUtils.smoothstep(distance(g.position, b), drawRange - 200, drawRange))
    );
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
    if (
      pod.visible &&
      !g.trip &&
      (!roof || !g.design) &&
      distance(p, screen(pod)) < Math.max(19, 26 * scale)
    )
      return 'pod';
    return visibleBodies
      .filter((b) => {
        if (!objects.has(b.id)) return false;
        const u = projectBody(b);
        return u.visible && distance(p, u) < Math.max(20, u.r + 6);
      })
      .sort((a, b) => distance(projectBody(a), p) - distance(projectBody(b), p))[0];
  }
  let pixelPass: ReturnType<typeof pixelView> | undefined;
  let overlayDpr = 0;
  type Inspection = {
    right: number;
    bottom: number;
    items: boolean;
    selected?: ItemId | undefined;
    open: boolean;
    extent: number;
  };
  let inspection: Inspection | undefined;
  const frustum = new Frustum();
  const projection = new Matrix4();
  let prepared = false,
    lastPixel = false;
  function spawnDistance(angle: number, radius: number) {
    if (!prepared) {
      // Flight can resume directly from a shop camera, zoom or window resize.
      inspection = undefined;
      resize(lastPixel);
      prepared = true;
    }
    return entryDistance(frustum, angle, radius);
  }
  function resize(pixel: boolean) {
    const { world, hud: dpr } = displayRatios(
      mobile,
      canvas.clientWidth,
      canvas.clientHeight,
      window.devicePixelRatio,
    );
    const ratio = pixel
      ? Math.min(world, pixelRatio(canvas.clientWidth, canvas.clientHeight))
      : world;
    if (
      width !== canvas.clientWidth ||
      height !== canvas.clientHeight ||
      overlayDpr !== dpr ||
      renderer.getPixelRatio() !== ratio
    ) {
      overlayDpr = dpr;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      overlay.width = width * dpr;
      overlay.height = height * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    scale = Math.min(width / 830, height / 540) * g.zoom;
    if (inspection) {
      const w = width - inspection.right - 38,
        h = height - inspection.bottom - 48;
      scale = inspection.items
        ? Math.min(w / 153, h / 133)
        : Math.min(w / (397 + aftLength(g.bays)), h / inspection.extent);
    }
    // Expand the visible sectors separately from extraction, radar and probe ranges.
    drawRange = MathUtils.clamp((Math.hypot(width, height) * 0.58) / scale + 200, 930, 3600);
    planetRange = Math.max(1490, drawRange + 160);
    cameraRetreat = inspection ? 1 : Math.max(1, 0.65 / g.zoom);
    const orbitDistance = 715 * cameraRetreat;
    stars.scale.setScalar(cameraRetreat);
    camera.far = 7000 * cameraRetreat;
    camera.fov = (2 * Math.atan(height / (2 * scale * orbitDistance)) * 180) / Math.PI;
    camera.aspect = width / height;
    pitch = MathUtils.lerp(
      previousPitch,
      roof ? 0 : cabinPitch,
      MathUtils.smoothstep(g.time - changedAt, 0, 0.42),
    );
    if (inspection) pitch = inspection.open ? cabinPitch : 0;
    camera.rotation.set(pitch, 0, inspection ? -g.angle : azimuth, 'ZXY');
    camera.position.set(0, 0, orbitDistance).applyQuaternion(camera.quaternion);
    const offset = inspection?.items
      ? -108
      : aftLength(g.bays) * 0.36 * (1 - MathUtils.smoothstep(g.zoom, 1.05, 2.1));
    if (inspection)
      camera.setViewOffset(
        width,
        height,
        inspection.right / 2,
        inspection.bottom / 2,
        width,
        height,
      );
    else if (camera.view?.enabled) camera.clearViewOffset();
    camera.position.x -= offset * Math.cos(g.angle);
    camera.position.y += offset * Math.sin(g.angle);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (g.survival)
      frustum.setFromProjectionMatrix(
        projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
  }
  let toolLayout = '';
  function animateShip() {
    const layout =
      (g.survival?.drillers.join(',') ?? '') +
      '|' +
      g.level[starter] +
      '/' +
      g.mounts.map((id) => (id ? id + g.level[id] : '')).join(',');
    if (toolLayout !== layout) {
      for (const gun of turrets.values()) {
        lifetime.rememberTree(gun);
        frame.remove(gun);
      }
      turrets.clear();
      toolLayout = layout;
    }
    const k = g.design + JSON.stringify([g.level, g.slots, g.bays, g.solarSides]);
    if (k !== signature) {
      signature = k;
      lifetime.rememberTree(deck);
      frame.remove(deck);
      release(deck);
      deck = buildShip(g);
      frame.add(deck);
    }
    if (g.survival) fittings?.sync(g.survival.fittings);
    frame.rotation.order = 'ZYX';
    frame.rotation.z = -g.angle;

    frame.position.z = Math.sin(g.time * 0.8) * 1.4;
    scouts.forEach((scout, index) => {
      const mission = g.missions[index];
      scout.visible = !!mission;
      if (!mission) return;
      const t = Math.min(1, mission.left / 3, (mission.total - mission.left) / 3);
      worldPosition(mission.target, position);
      if (mission.target.kind === 'planet')
        position.addScaledVector(camera.position, mission.target.radius / camera.position.length());
      const { x, y, z } = position;
      scout.position.set(
        x * t + Math.cos(g.time * 3) * 15,
        y * t + Math.sin(g.time * 3) * 15,
        24 + (z + 6) * t,
      );
      scout.rotation.z = Math.atan2(y, x) + (mission.left < 3 ? Math.PI : 0);
    });
    const father = watch(g, false),
      daughter = watch(g, true);
    for (const member of [pilot, child]) {
      const kid = member === child;
      const pose = kid ? daughter : father;
      const actor = member.model;
      const { x, y, z, rest, heading } = pose;
      member.animate(g.time, pose.act === 'fly' || pose.act === 'run-circle' ? 1 : pose.pace, pose);
      if (!roof) {
        const tucked = deck.getObjectByName(actor.name + ' asleep'),
          flat = deck.getObjectByName(actor.name + ' awake');
        if (tucked && flat) {
          tucked.visible = rest > 0.93;
          flat.visible = !tucked.visible;
        }
      }
      actor.position.set(x, y, z);
      actor.rotation.set((-rest * Math.PI) / 2 - pose.cradle * 0.51, 0, heading * (1 - rest));
    }
    props.group.visible = !roof;
    if (props.group.visible)
      props.update(father, daughter, g.time, crew, ellie, g.firstTrips.length);
    launchBay.update(g, !g.design, roof || g.deck >= 0);
    const jobs = workingOrders(g);
    for (const task of jobs) {
      const index = task.ship ?? 0;
      const repairs = (fleet[index] ??= repairCrew(frame, index));
      const tower = isMiner(task.id) ? g.bays.findIndex((b) => b.tower === task.bay) : -1;
      const slot =
        tower >= 0
          ? bayPoint(tower, g.design, g.bays)
          : room(task.id) || task.id === 'room'
            ? bayPoint(task.bay, g.design, g.bays, task.site)
            : task.id === 'pod'
              ? g.design
                ? podPort
                : { x: -42, y: -67 }
              : task.id === 'cannon' || isMiner(task.id)
                ? mountPoint(isMiner(task.id) ? task.bay : -1, g.design)
                : task.id === 'solar' || task.id === 'cells'
                  ? panelCenter(
                    task.id === 'solar' ? g.level.solar + 1 : 0,
                    g.level.cells,
                    g.bays,
                    [...g.solarSides, task.bay < 0 ? -1 : 1],
                  )
                  : {
                    x:
                      task.id === 'engine'
                        ? -190 - aftLength(g.bays)
                        : task.id === 'bridge'
                          ? 158
                          : task.id === 'quarters'
                            ? 50
                            : task.id === 'pip'
                              ? 0
                              : -126 - aftLength(g.bays),
                    y: 0,
                  };
      repairs.update(g, slot, roof, task, jobs.length);
    }
    fleet.forEach((crew, index) => {
      if (!jobs.some((job) => (job.ship ?? 0) === index)) crew.update(g);
    });
    let tending = false;
    const botTurn = 1 - Math.exp(-Math.max(0, g.time - previousBotTime) * 22);
    previousBotTime = g.time;
    for (let i = 0; i < g.bots.length; i++) {
      let bot = bots[i];
      if (!bot) {
        const worker = createCrew('Pip', i);
        workers.push(worker);
        bot = worker.model;
        bot.scale.setScalar(0.74);
        frame.add(bot);
        bots.push(bot);
      }
      const job = g.bots[i];
      const { home, phase: patrol } = patrolPoint(g, i);
      let direction = Math.cos(patrol) > 0 ? Math.PI / 2 : -Math.PI / 2;
      let pos = home;
      bot.userData.carrying = false;
      bot.userData.tending = false;
      if (job) {
        const { route, lengths, distance, pickup, drop } = botRoute(g, i, job);
        const stop = job.to === 'garden' ? Math.min(gardenStop, job.total * 0.5) : 0;
        const travel = job.total - stop;
        const elapsed = job.total - job.left;
        let moving = elapsed;
        if (stop && distance) {
          const arrive = (travel * lengths.slice(0, drop).reduce((a, b) => a + b, 0)) / distance;
          moving -= MathUtils.clamp(elapsed - arrive, 0, stop);
          if (elapsed >= arrive && elapsed < arrive + stop) {
            tending = true;
            bot.userData.tending = true;
          }
        }
        let remaining = (moving / travel) * distance;
        for (const [n, len] of lengths.entries()) {
          const a = route[n],
            b = route[n + 1];
          if (len > remaining && a && b) {
            bot.userData.carrying = n >= pickup && n < drop;
            pos = {
              x: a.x + ((b.x - a.x) * remaining) / len,
              y: a.y + ((b.y - a.y) * remaining) / len,
              z: a.z + ((b.z - a.z) * remaining) / len,
            };
            direction = Math.PI / 2 + Math.atan2(b.y - a.y, b.x - a.x);
            break;
          }
          remaining -= len;
        }
      }
      if (bot.userData.tending) {
        direction = pos.y > 0 ? Math.PI : 0;
        bot.userData.carrying = false;
      }
      bot.rotation.z = turnToward(bot.rotation.z, direction, botTurn);
      workers[i]?.animate(
        g.time + i,
        bot.userData.tending ? 0 : job ? 1 : 0.54 * Math.abs(Math.cos(patrol)),
      );
      bot.position.set(pos.x, pos.y, pos.z + 1.1);
    }
    const skin = deck.getObjectByName('Outer skin');
    const covered = roof;
    function onSection(part: Group, i: number) {
      const pt = bayPoint(i, g.design, g.bays);
      part.position.set(pt.x, pt.y, pt.z + (covered ? 32 : 7));
      part.visible = shown(g.bays, i, covered ? Infinity : g.deck);
    }
    if (defense && g.survival) {
      for (const { id, bay, timer } of weaponMounts(g.survival, g.bays)) {
        if (timer === 'coil') continue;
        const rank = g.survival.weapons[id];
        let part = battery.get(timer);
        if (!part) {
          if (id === 'coil') part = lightCannon();
          else {
            const [tool, x, y] = models[id];
            part = extractor(tool, 1);
            part.position.set(x, y, 61);
          }
          frame.add(part);
          battery.set(timer, part);
        }
        part.visible = covered;
        if (bay >= 0) onSection(part, bay);
        part.rotation.z = g.angle - g.survival.bearing;
        part.scale.setScalar(0.8 + 0.035 * rank);
      }
      defense.visible = covered || !!inspection?.open;
      defense.scale.setScalar(1 + 0.07 * Math.min(5, g.survival.weapons.coil - 1));
      defense.rotation.z = g.angle - g.survival.bearing;
    }
    const lower = !covered && g.deck < 0;
    if (skin) skin.visible = covered;
    const cabin = deck.getObjectByName('Cabin');
    for (const obj of deck.children) if (obj !== skin && obj !== cabin) obj.visible = !lower;
    if (cabin) cabin.visible = !covered;
    if (cabin && !covered) {
      for (const part of cabin.children) {
        part.visible = !lower || part.name === 'Bay interiors';
        if (part.name !== 'Bay interiors') continue;
        for (const obj of part.children) {
          if (typeof obj.userData.bay === 'number')
            obj.visible = shown(g.bays, Number(obj.userData.bay), g.deck);
          else if (!obj.name.endsWith(' asleep') && !obj.name.endsWith(' awake'))
            obj.visible = !lower;
          else if (lower) obj.visible = false;
        }
      }
    }
    if (lower) props.group.visible = false;
    if (cabin && !covered) {
      for (const plot of cabin.getObjectsByProperty('name', 'Machine garden')) {
        const water = plot.getObjectByName('Irrigation');
        if (water) {
          water.visible = tending && g.garden.phase === 'water';
          water.position.z = -6 * ((g.time * 2.5) % 1);
        }
        const fruit = plot.getObjectByName('Tomatoes');
        if (fruit) fruit.visible = g.garden.phase === 'harvest';
        const leaves = plot.getObjectByName('Crops');
        if (leaves) {
          const { phase, left } = g.garden;
          const size =
            phase === 'plant'
              ? 0.08
              : phase === 'water'
                ? 0.24
                : phase === 'harvest'
                  ? 1
                  : Math.max(0.24, 1 - (0.76 * left * plantingRate(g.level.garden)) / 72);
          leaves.scale.z = size;
          leaves.position.z = 9 * (1 - size);
        }
      }
      for (const [i, id] of g.slots.entries()) {
        if (!id) continue;
        const actuator = cabin
          .getObjectByName('Room ' + i)
          ?.parent?.children.find((o) => o.userData.bay === i && o.name === 'Machine ' + id)
          ?.getObjectByName('Drive ' + id);
        if (!actuator) continue;
        const batch = machine(id) ? g.batches[lineKey(g, id, i)] : undefined;
        const phase = batch ? batch.left * Math.PI * 4 : 0;
        if (id === 'assembly' || id === 'forge') actuator.rotation.z = phase;
        if (id === 'chamber') actuator.position.x = 13 * Math.sin(phase * 0.5);
        if (id === 'winder') actuator.rotation.x = phase;
        if (id === 'press') actuator.position.y = 5 * Math.sin(phase);
        if (id === 'smelter') actuator.position.x = 16 * Math.cos(phase);
      }
    }
    crew.visible = !lower && (!covered || (!g.design && crew.position.x > 112));
    ellie.visible = !lower && (!covered || (!g.design && ellie.position.x > 112));
    for (const bot of bots) bot.visible = !covered && bot.position.z < g.deck * 61 + 20;
    if (covered && g.design && !g.trip) pod.visible = false;
    for (const [i, id] of [starter, ...g.mounts].entries()) {
      const slot = i - 1;
      if (!id) continue;
      let turret = turrets.get(slot);
      if (!turret) {
        turret = g.survival
          ? botTower(g.survival.drillers.includes(slot), botsPerTower(g.level.drone))
          : extractor(id, g.level[id] - 1);
        if (g.survival && slot === -1) turret.scale.setScalar(0.76);
        frame.add(turret);
        turrets.set(slot, turret);
      }
      // Roof equipment disappears with the roof, but its world position still anchors effects.
      turret.visible = covered || !!inspection?.open;
      const pt = points[slot] ?? primary;
      const mount = skin?.getObjectByName('Pad ' + slot);
      const h = mount?.position.z ?? 45;
      turret.position.set(
        covered || !g.design ? (mount?.position.x ?? pt.x) : pt.x,
        covered || !g.design ? (mount?.position.y ?? pt.y) : pt.y,
        covered ? h : 14,
      );
      if (g.survival && slot >= 0) {
        const section = g.bays.findIndex((b) => b.tower === slot);
        if (section >= 0) onSection(turret, section);
      }
      if (g.survival) {
        if (g.survival.drillers.includes(slot)) {
          const dock = dockPoint(g, slot);
          let opening = 0;
          for (const f of g.flights) {
            if (f.slot !== slot) continue;
            if (f.launching !== undefined)
              opening = Math.max(opening, MathUtils.smoothstep(f.launching, 0, 0.28));
            else if (
              (f.phase === 'out' && f.elapsed < 0.14) ||
              (f.phase === 'home' && distance(f, dock) < 170)
            )
              opening = 1;
          }
          if (opening >= 1) turret.userData.openedAt = g.time;
          const age = g.time - Number(turret.userData.openedAt ?? -1);
          setShutters(turret, Math.max(opening, 1 - MathUtils.smoothstep(age, 0.07, 0.43)));
        }
        continue;
      }
      const aim =
        g.flights.find((f) => f.slot === slot)?.body ??
        g.hits.findLast((h) => h.slot === slot)?.body ??
        g.aim;
      if (aim) {
        turret.getWorldPosition(position);
        turret.rotation.z =
          g.angle +
          Math.atan2(g.position.y - aim.y - position.y, aim.x - g.position.x - position.x);
      }
    }
    return { father, daughter };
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
      group.rotation.z = g.time * bodySpin + b.x;
    }
    for (const [id, group] of objects)
      if (!active.has(id)) {
        scene.remove(group);
        group.traverse((o) => {
          if (!(o instanceof Mesh)) return;
          if (!('isInstancedMesh' in o)) o.geometry.dispose();
          if (o.material.isShaderMaterial) o.material.dispose();
          else lifetime.remember(o);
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
  function paintPickupField(list: Body[]) {
    const radius = magnetRadius(g.level);
    let nearest,
      best = 1550;
    for (const bit of g.fragments) {
      if (bit.caught) continue;
      const d = distance(bit, g.position);
      if (d < best) {
        nearest = bit;
        best = d;
      }
    }
    if (!nearest) return;
    c.save();
    c.beginPath();
    for (let i = 0; i <= 80; i++) {
      const a = (i * Math.PI) / 40;
      const p = point({
        x: g.position.x + radius * Math.cos(a),
        y: g.position.y + radius * Math.sin(a),
      });
      if (!i) c.moveTo(p.x, p.y);
      else c.lineTo(p.x, p.y);
    }
    c.lineWidth = 1;
    c.setLineDash([5, 8]);
    c.strokeStyle = '#90c5d561';
    c.stroke();
    const source = list.find((b) => b.id === nearest.source && remaining(g, b));
    const p = source
      ? projectBody(source)
      : { ...point(nearest, 25 - Math.min(112, best * 0.4)), r: 0 };
    const y = p.y + p.r + 22;
    const label =
      (nearest.count ?? 1) +
      ' ' +
      goods[nearest.item].name +
      ' · ' +
      Math.ceil((best - radius) / 10) +
      ' m to pickup';
    c.font = '600 11px Segoe UI';
    c.textAlign = 'center';
    const w = c.measureText(label).width + 14;
    c.fillStyle = '#080e15dd';
    c.fillRect(p.x - w / 2, y, w, 19);
    c.fillStyle = '#bbdce5';
    c.fillText(label, p.x, y + 13);
    c.restore();
  }
  function paint(
    list: Body[],
    family: ReturnType<typeof animateShip>,
    sprites: boolean,
    pixel: boolean,
  ) {
    c.clearRect(0, 0, width, height);
    const proj = (x: number, y: number, z: number) => {
      position.set(x, y, z).applyMatrix4(frame.matrixWorld).project(camera);
      return { x: ((1 + position.x) * width) / 2, y: ((1 - position.y) * height) / 2 };
    };
    if (roof) paintPickupField(list);
    if (!roof && g.deck < 0) {
      // Keep the outline of the main deck as a reference through the cutaway.
      c.save();
      const z = g.deck * 61;
      c.beginPath();
      for (const [i, [x, y]] of outline(designAt(g.design), aftLength(g.bays)).entries()) {
        const p = proj(x, y, z);
        if (i) c.lineTo(p.x, p.y);
        else c.moveTo(p.x, p.y);
      }
      c.closePath();
      c.fillStyle = '#32566738';
      c.strokeStyle = '#94cadd80';
      c.fill();
      c.setLineDash([6, 5]);
      c.stroke();
      for (const [i, b] of g.bays.entries()) {
        if (b.deck !== g.deck) continue;
        const pt = bayPoint(i, g.design, g.bays);
        const p = proj(pt.x, pt.y - Math.sign(pt.y) * 24, z);
        const q = proj(pt.x, 0, z);
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(q.x, q.y);
        c.stroke();
      }
      c.restore();
    }
    if (!roof && scale > 0.75) {
      c.save();
      c.textAlign = 'center';
      c.font = 'bold 10px Segoe UI';
      for (const [i, b] of g.bays.entries()) {
        if (!b.deck || !shown(g.bays, i, g.deck)) continue;
        const pt = bayPoint(i, g.design, g.bays);
        const p = proj(pt.x + 26, pt.y + Math.sign(pt.y) * 16, pt.z + 14);
        c.fillStyle = '#071118ee';
        c.fillRect(p.x - 10, p.y - 8, 20, 14);
        c.fillStyle = '#abd8e2';
        c.fillText(deckLabel(b.deck), p.x, p.y + 2);
      }
      c.restore();
    }
    if (!roof) {
      if (!g.design && g.deck >= 0)
        for (const [x, y] of [
          [-44, 40],
          [64, 41],
        ] as const) {
          const lamp = proj(x, y, 23);
          glow(lamp.x, lamp.y, 13 * scale, '#ffc27756');
        }
      if (g.deck >= 0)
        for (const sign of [-1, 1])
          for (const x of [-42, 42]) {
            if (g.design) {
              const l = proj(x, sign * 82, 19);
              glow(l.x, l.y, 29 * scale, '#ffaf5040');
            }
            const d = proj(x, sign * 15, 13);
            glow(d.x, d.y, 15 * scale, '#ff9a2b33');
          }
      for (const [i, id] of g.slots.entries()) {
        if (!id) continue;
        const batch = machine(id) ? g.batches[lineKey(g, id, i)] : undefined;
        if (!shown(g.bays, i, g.deck)) continue;
        const pt = bayPoint(i, g.design, g.bays),
          p = proj(pt.x, pt.y + Math.sign(pt.y) * 14, 15 + pt.z);
        glow(
          p.x,
          p.y,
          scale * (batch ? 25 + 3 * Math.sin(g.time * 6) : 14),
          batch ? '#ff9138a5' : '#ffbf6244',
        );
        if (batch) {
          c.fillStyle = '#121520';
          c.fillRect(p.x - 20, p.y - 2, 40, 4);
          c.fillStyle = goods[batch.output].color;
          c.fillRect(p.x - 19, p.y - 1, 38 * (1 - batch.left / 2.5), 2);
        }
      }
    }
    const reactor = proj(-126 - aftLength(g.bays), 0, 32);
    if (!roof && g.deck >= 0) glow(reactor.x, reactor.y, 31 * scale, '#80dbff53');
    const headingOffset = inspection ? 0 : g.angle + azimuth;
    const unit = scale * frame.scale.x;
    if (sprites) {
      for (const [person, pose] of [
        [crew, family.father],
        [ellie, family.daughter],
      ] as const) {
        if (person.visible) continue;
        paintSprite(
          c,
          person === crew ? 'Callum' : 'Ellie',
          screen(person),
          unit * (person === crew ? 1.08 : 1.36),
          pose.heading - headingOffset,
          g.time,
          pose.pace > 0.05 || pose.act === 'fly' || pose.act === 'run-circle',
          false,
          pose.sit,
        );
      }
    }
    g.bots.forEach((job, i) => {
      const bot = bots[i];
      if (!bot || !bot.visible) return;
      const p = screen(bot);
      if (sprites && i === 0)
        paintSprite(
          c,
          'Pip',
          p,
          unit * 1.28,
          bot.rotation.z - headingOffset,
          g.time,
          !bot.userData.tending,
          !!bot.userData.carrying,
        );
      if (job?.to === 'garden' && (bot.userData.carrying || bot.userData.tending)) {
        c.fillStyle = '#9ad389';
        c.fillText(g.garden.phase, p.x, p.y - 18 * scale);
        return;
      }
      if (job && bot.userData.carrying) {
        const items =
          job.to !== 'stock' && machine(job.to)
            ? (job.input ?? recipes.find((r) => r.output === job.item)?.input)
            : undefined;
        const load = items ?? [job.item];
        c.fillStyle = '#18191e';
        c.fillRect(p.x - load.length * 4 - 1, p.y - 14 * scale - 1, load.length * 8 + 1, 8);
        for (const [n, item] of load.entries()) {
          c.fillStyle = goods[item].color;
          c.fillRect(p.x - load.length * 4 + n * 8, p.y - 14 * scale, 7, 6);
        }
      }
    });
    for (const repairs of fleet) {
      if (!repairs?.ship.visible) continue;
      for (const [index, bot] of repairs.bots.entries()) {
        if (!bot.welding) continue;
        const tip = bot.arms[0]?.tip;
        if (!tip) continue;
        const p = screen(tip);
        glow(p.x, p.y, 10 + Math.sin(g.time * 41 + index) * 3, '#92e7ff');
        c.save();
        c.strokeStyle = '#ffd398';
        for (let j = 0; j < 6; j++) {
          const age = (g.time * 4 + j * 0.17) % 1,
            a = j * 2.4 + index + Math.floor(g.time * 4 + j * 0.17);
          const r = age * 16 * scale;
          c.globalAlpha = 1 - age;
          c.beginPath();
          c.moveTo(p.x + r * Math.cos(a), p.y + r * Math.sin(a));
          c.lineTo(p.x + (r + 3) * Math.cos(a), p.y + (r + 3) * Math.sin(a));
          c.stroke();
        }
        c.restore();
      }
    }
    for (const f of g.flights) {
      const obj = airborne.get(f);
      if (!obj) continue;
      const p = screen(obj),
        color = f.drill ? '#ffb253' : miners[f.kind].color;
      c.save();
      c.strokeStyle = color;
      c.fillStyle = color;
      c.lineWidth = 1.6;
      c.shadowBlur = 5;
      c.shadowColor = color;
      if (f.kind !== 'drone' && (f.phase === 'out' || f.phase === 'home')) {
        const tail = f.kind === 'seeker' ? 49 : f.kind === 'pellet' ? 31 : 20;
        const trail = trails.get(f);
        const end = trail && trail.length > 1 ? trail.at(-1) : undefined;
        const q = end
          ? point(end, end.z)
          : point(
            { x: f.x - Math.cos(f.heading) * tail, y: f.y - Math.sin(f.heading) * tail },
            obj.position.z,
          );
        const fade = c.createLinearGradient(p.x, p.y, q.x, q.y);
        fade.addColorStop(0, color);
        fade.addColorStop(1, color + '00');
        c.strokeStyle = fade;
        c.beginPath();
        c.moveTo(p.x, p.y);
        if (trail)
          for (const segment of trail) {
            const path = point(segment, segment.z);
            c.lineTo(path.x, path.y);
          }
        c.lineTo(q.x, q.y);
        c.stroke();
        glow(p.x, p.y, 14, color + '78');
      }
      if (f.kind === 'dart' && f.phase === 'work') {
        const left = Math.max(0, 3 - f.elapsed);
        const pulse = 0.5 + Math.sin(f.elapsed * 18) * 0.5;
        glow(p.x, p.y, 15 + pulse * 16, color + 'c0');
        c.beginPath();
        c.arc(p.x, p.y, 18, -Math.PI / 2, (2 * Math.PI * left) / 3 - Math.PI / 2);
        c.stroke();
        c.textAlign = 'center';
        c.font = 'bold 13px system-ui';
        c.fillStyle = '#fff2e3';
        c.shadowColor = '#09090c';
        c.fillText(left.toFixed(1) + ' s', p.x, p.y - 25);
      }
      if (obj instanceof Prospector) {
        if (f.phase === 'work') {
          const b = projectBody(f.body);
          const offset = (0.52 * b.r) / Math.max(1, distance(p, b));
          const { x, y } = obj.contact
            ? screen(obj.contact)
            : { x: b.x + (p.x - b.x) * offset, y: b.y + (p.y - b.y) * offset };
          c.lineWidth = 1.15;
          if (f.drill) {
            for (let i = 0; i < 8; i++) {
              const a = 2.4 * i + g.time * 4,
                d = (4 + 11 * ((g.time * 6 + 0.36 * i) % 1)) * scale;
              c.beginPath();
              c.moveTo(x, y);
              c.lineTo(x + d * Math.cos(a), y + d * Math.sin(a));
              c.stroke();
            }
          } else
            for (const tip of obj.tips) {
              const muzzle = screen(tip);
              c.beginPath();
              c.moveTo(muzzle.x, muzzle.y);
              c.lineTo(x, y);
              c.stroke();
            }
          glow(x, y, 8 + Math.sin(42 * g.time + f.slot * 2.4) * 3, color);
        } else if (f.phase === 'home' && f.cargo) {
          c.font = 'bold 12px system-ui';
          c.textAlign = 'center';
          c.fillStyle = '#ffcf86';
          c.shadowColor = '#09090c';
          c.fillText('◆ ' + f.cargo, p.x, p.y - Math.max(17, 23 * scale));
        }
      }
      if (f.kind === 'vortex' && f.phase === 'work') {
        const b = projectBody(f.body);
        for (let j = 0; j < 3; j++) {
          const arc = (j / 3 + f.elapsed / toolProfile(f.kind, f.tier ?? 0).interval) % 1;
          c.globalAlpha = arc;
          c.beginPath();
          c.arc(p.x, p.y, 8 + (1 - arc) * (b.r + 58), 0, 2 * Math.PI);
          c.stroke();
        }
      }
      c.restore();
    }
    for (const h of g.hits) {
      const elapsed = g.time - h.time;
      if (elapsed > 0.33) continue;
      if (h.tool && flies(h.tool)) {
        const p = projectBody(h.body),
          color = miners[h.tool].color;
        if (!p.visible) continue;
        const blast = h.tool === 'bomb' || h.tool === 'dart',
          t = elapsed / 0.33;
        c.save();
        c.globalAlpha = 1 - t;
        c.strokeStyle = color;
        c.lineWidth = blast ? 3 : 1.4;
        const radius = 8 + t * (blast ? 110 : 24) * scale;
        c.beginPath();
        c.arc(p.x, p.y, radius, 0, Math.PI * 2);
        c.stroke();
        glow(p.x, p.y, blast ? 55 * scale : Math.min(10, p.r * 0.36), color);
        c.restore();
        continue;
      }
      const turret = turrets.get(h.slot);
      if (!turret) continue;
      const t = screen(turret),
        p = projectBody(h.body);
      if (!p.visible) continue;
      const id = g.mounts[h.slot];
      const color = id ? miners[id].color : miners[starter].color;
      c.save();
      c.globalAlpha = Math.min(1, (0.33 - elapsed) * 5);
      c.shadowColor = color;
      c.shadowBlur = 7;
      c.lineWidth = Math.min(1.7, 0.6 + scale);
      c.strokeStyle = color;
      c.beginPath();
      if (pixel) {
        const step = 1 / renderer.getPixelRatio();
        const n = Math.ceil(Math.max(Math.abs(p.x - t.x), Math.abs(p.y - t.y)) / step);
        for (let i = 0; i < n; i++) {
          const x = Math.round((t.x + ((p.x - t.x) * i) / n) / step);
          const y = Math.round((t.y + ((p.y - t.y) * i) / n) / step);
          c.rect(x * step, y * step, step, step);
        }
        c.fillStyle = color;
        c.fill();
      } else {
        c.moveTo(t.x, t.y);
        c.lineTo(p.x, p.y);
        c.stroke();
      }
      glow(p.x, p.y, Math.min(11, p.r * 0.36), color);
      c.restore();
    }
    c.save();
    c.textAlign = 'center';
    c.font = '700 18px system-ui';
    c.shadowColor = '#000';
    c.shadowBlur = 6;
    for (const [i, receipt] of g.receipts.entries()) {
      const age = g.time - receipt.time;
      c.globalAlpha = Math.min(1, (1.65 - age) * 3);
      c.fillStyle = receipt.credits ? '#ffdb72' : '#eff9ff';
      const label =
        '+' +
        receipt.count +
        ' ' +
        mineralById[receipt.item].symbol +
        (receipt.credits ? '   ⬡ +' + receipt.credits + ' credits' : '');
      const y = height * 0.5 - Math.min(height * 0.32, 128 * scale) - age * 5 - i * 28;
      c.strokeStyle = '#060a10';
      c.lineWidth = 3;
      c.strokeText(label, width / 2, y);
      c.fillText(label, width / 2, y);
    }
    c.restore();
    for (const b of list) {
      const selected = g.priority === b.id || g.aim?.id === b.id;
      if (!selected && !b.gold && isOre(b.kind)) continue;
      if (b.kind !== 'survey' && !selected && distance(b, g.position) < 115) continue;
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
      c.strokeStyle = b.gold ? '#ffcd51' : selected ? '#ffc86f' : '#7de8eb';
      c.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(0, 0, r, 0.5 + (i * Math.PI) / 2, 1.05 + (i * Math.PI) / 2);
        c.stroke();
      }
      if (b.gold) {
        c.font = 'bold 12px system-ui';
        c.textAlign = 'center';
        c.fillStyle = '#161006ee';
        c.fillRect(-43, r + 3, 86, 20);
        c.fillStyle = '#ffda64';
        c.fillText('⬡ Au  +' + goldCredits + '/unit', 0, r + 17);
        if (!selected) {
          c.restore();
          continue;
        }
      }
      if (
        selected &&
        g.flights.some((f) => f.kind === 'drone' && f.body.id === b.id && f.phase !== 'home')
      ) {
        // Keep the ore label clear of the drones, even as the rock shrinks.
        const gap = ((orbitRadius(b) + 24) * p.r) / bodyScale(b);
        c.translate(0, p.y > gap + 50 ? r - gap : gap + r + 50);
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
      if (isOre(b.kind)) {
        const m = mineralById[b.kind];
        const progress = (g.work[b.id] ?? 0) / m.effort;
        c.fillStyle = '#06090cda';
        c.fillRect(-55, -r - 43, 110, 20);
        c.fillStyle = '#f2c07e';
        c.font = '11px system-ui';
        c.fillText(
          '⬡ ' + salePrice(g, b.kind) + '   ' + (m.effort - (g.work[b.id] ?? 0)) + ' HP',
          0,
          -r - 30,
        );
        c.fillStyle = '#40505b';
        c.fillRect(-55, -r - 25, 110, 3);
        c.fillStyle = '#82ded7';
        c.fillRect(-55, -r - 25, 110 * progress, 3);
      }
      c.restore();
    }
  }
  function markFittings() {
    const r = g.survival;
    if (!r || !inspection?.items || !inspection.selected) return;
    const id = inspection.selected;
    const part = fittings?.anchors[r.fittings.indexOf(id)];
    if (!part) return;
    const size = part.size * scale;
    position.copy(part.point).applyMatrix4(frame.matrixWorld).project(camera);
    const x = ((1 + position.x) * width) / 2,
      y = ((1 - position.y) * height) / 2;
    const radius = Math.max(13, 6.7 * size);
    c.save();
    c.font = 'bold 14px system-ui';
    const title = relics[id].name + '  ×' + r.levels[id],
      w = c.measureText(title).width + 66;
    const tx = Math.max(w / 2 + 12, Math.min(width - inspection.right - w / 2 - 15, x - 48)),
      ty = y > height / 2 ? y - radius - 46 : y + radius + 46;
    c.strokeStyle = '#9ef5ff';
    c.lineWidth = 2;
    c.shadowColor = '#000';
    c.shadowBlur = 4;
    c.beginPath();
    c.arc(x, y, radius, 0, 2 * Math.PI);
    c.stroke();
    c.beginPath();
    c.moveTo(x, y + Math.sign(ty - y) * radius);
    c.lineTo(tx, ty);
    c.stroke();
    c.fillStyle = '#071720';
    c.fillRect(tx - w / 2, ty - 23, w, 46);
    c.lineWidth = 1;
    c.strokeRect(tx - w / 2, ty - 23, w, 46);
    drawGear(c, fittings?.image, id, tx - w / 2 + 24, ty, 38);
    c.fillStyle = '#d4fbff';
    c.textAlign = 'center';
    c.fillText(title, tx + 18, ty + 5);
    c.restore();
  }
  function render(pixel: boolean, context?: Inspection) {
    if (inspection && !context) pitch = roof ? 0 : cabinPitch;
    inspection = context;
    lastPixel = pixel;
    prepared = false;
    resize(pixel);
    const here = cell(g.position),
      id = here.x + ',' + here.y + ',' + g.design;
    if (id !== lastSector) {
      const palette = profile(here.x, here.y).palette;
      const moods = [
        '#0e1924',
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
        0xffefda,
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
      scene.environmentIntensity = g.design === 9 ? 0.36 : g.design === 0 ? 0.14 : 0.17;
      canvas.style.background =
        'radial-gradient(ellipse at 12% 15%, ' +
        palette.tint +
        '07, transparent 58%),radial-gradient(ellipse at 63% 27%, ' +
        moods[g.design] +
        '50,transparent 51%),' +
        '#010105';
      lastSector = id;
    }
    {
      const t = dayTime(g.time).t;
      const day = MathUtils.smoothstep(t, 0, 185) * (1 - MathUtils.smoothstep(t, 1190, 1540));
      const twilight = Math.sin(day * Math.PI);
      if (!g.design) {
        key.intensity = 1.02 + day * 1.23;
        key.color.setRGB(
          0.44 + 0.56 * day + 0.26 * twilight,
          0.56 + 0.3 * day,
          0.9 - 0.2 * day - 0.31 * twilight,
        );
      } else
        key.intensity =
          ([0, 2.7, 1.7, 3.1, 2.7, 2.05, 2.7, 3.6, 2.9, 3][g.design] ?? 2.5) * (0.45 + day * 0.55);
      rim.intensity = 0.64 - 0.27 * day;
    }
    stars.position.copy(camera.position);
    stars.rotation.z = 0.035 * Math.sin(g.position.x * 0.0004);
    stars.rotation.x = 0.035 * Math.sin(g.position.y * 0.0004);
    visibleBodies = targets(g, Math.ceil(planetRange / span)).filter(
      (b) => distance(g.position, b) < (b.kind === 'planet' ? planetRange : drawRange),
    );
    const family = animateShip();
    const sprites = pixel && !roof && g.deck >= 0 && spritesReady();
    const pip = bots[0];
    const showPip = sprites && pip?.visible;
    if (sprites) {
      // Keep the articulated bed and carry poses for which V1 has no walk frames.
      crew.visible = family.father.rest > 0 || family.daughter.cradle > 0;
      ellie.visible = family.daughter.rest > 0 || family.daughter.cradle > 0;
      if (showPip) pip.visible = false;
    }
    drive.update(g);
    if (!roof && g.deck < 0) drive.group.visible = false;
    updateFlights();
    debris.update(g);
    updateBodies(visibleBodies);
    if (g.survival) hostiles.update(g.survival, g.position, g.bays, frustum);
    if (pixel) {
      pixelPass ??= pixelView(mobile);
      pixelPass.draw(renderer, scene, camera);
    } else renderer.render(scene, camera);
    if (showPip) pip.visible = true;
    paint(visibleBodies, family, sprites, pixel);
    markFittings();
    if (g.survival && !inspection)
      paintBattle(c, g.survival, g.position, point, scale, width, height, g.bays, fittings?.image);
  }
  return {
    render,
    spawnDistance,
    projectSite(pt: { x: number; y: number; z?: number }) {
      position
        .set(pt.x, pt.y, pt.z ?? 0)
        .applyMatrix4(frame.matrixWorld)
        .project(camera);
      return { x: ((1 + position.x) * width) / 2, y: ((1 - position.y) * height) / 2 };
    },
    onScreen(b: Body) {
      const p = projectBody(b);
      return p.visible && p.x >= -p.r && p.x <= width + p.r && p.y >= -p.r && p.y <= height + p.r;
    },
    setRoof,
    orbit,
    bearing,
    resetCamera,
    hit,
    dispose() {
      pixelPass?.dispose();
      lifetime.rememberTree(scene);
      hostiles.dispose();
      fittings?.dispose();
      props.dispose();
      drive.dispose();
      debris.dispose();
      launchBay.dispose();
      reflections.dispose();
      stars.geometry.dispose();
      stars.material.dispose();
      key.shadow.dispose();
      lifetime.finish(renderer);
      release(frame);
      for (const group of objects.values()) release(group);
    },
  };
}
