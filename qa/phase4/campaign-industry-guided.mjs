/** Guided late progression. Continue the real fluid save with --stellar, then --warp, then --echo. */
import {
  createHash,
} from 'node:crypto';
import {
  readFileSync,
  writeFileSync,
} from 'node:fs';

import {
  createStarterHome,
} from '../../src/content/home.ts';
import {
  recipeFor,
  recipeInputs,
} from '../../src/content/recipes.ts';
import {
  hullRadius,
  planFlight,
} from '../../src/sim/exploration.ts';
import {
  CrewSession,
} from '../../src/sim/session.ts';
let session = new CrewSession(createStarterHome(true));
const input =
  process.argv.slice(2).find((argument) => !argument.startsWith('--')) ??
  'qa-output/industry-fluids-checkpoint.json';
const inputText = readFileSync(input, 'utf8');
const inputSha256 = createHash('sha256').update(inputText).digest('hex');
session.restore(JSON.parse(inputText));
let simulatedSeconds = 0;
const journal = [];
const stock = (material) => session.materialStock[material].available;
function orbitPlanet(id) {
  if (session.systems.orbitTarget === id) return;
  const destination = session.systems.target(id);
  if (
    destination &&
    Math.hypot(
      destination.position.x - session.systems.position.x,
      destination.position.y - session.systems.position.y,
    ) > 90000
  )
    fly({
      x: (destination.position.x + session.systems.position.x) / 2,
      y: (destination.position.y + session.systems.position.y) / 2,
    });
  if (!session.setCourse(id)) throw new Error('Cannot approach planet');
  until(() => session.systems.stopped, 'planet approach');
  if (!session.enterOrbit(id)) throw new Error('Cannot enter planet orbit');
  session.tick(1);
  simulatedSeconds++;
}
function log(action, detail = {}) {
  const entry = { action, simulatedSeconds, ...detail };
  journal.push(entry);
  console.log(JSON.stringify(entry));
}
function checkpoint() {
  const state = session.snapshot();
  writeFileSync('qa-output/industry-' + phase + '-unvalidated.json', JSON.stringify(state));
  const restored = new CrewSession(createStarterHome(true));
  restored.restore(state);
  session = restored;
  writeFileSync('qa-output/industry-campaign-checkpoint.json', JSON.stringify(state));
  writeFileSync('qa-output/industry-' + phase + '-checkpoint.json', JSON.stringify(state));
  writeFileSync(
    'qa-output/industry-campaign-report.json',
    JSON.stringify(
      {
        input,
        inputSha256,
        simulatedSeconds,
        journal,
        stock: state.production.stock,
        technologies: state.industry.technologies,
        provenance:
          'Guided continuation of a genuine fresh browser game. Routes and loot sources use the generated world map and deterministic source IDs; no injected stock, XP, technology or discoveries. This is not blind exploration or a balance study.',
      },
      null,
      2,
    ),
  );
  writeFileSync(
    'qa-output/industry-' + phase + '-report.json',
    readFileSync('qa-output/industry-campaign-report.json'),
  );
}
function until(predicate, label, limit = 3600) {
  for (let step = 0; step < limit * 2 && !predicate(); step++) {
    session.tick(0.5);
    simulatedSeconds += 0.5;
  }
  if (!predicate()) {
    checkpoint();
    throw new Error('Campaign stalled: ' + label + ' · ' + session.status);
  }
}
function fly(point) {
  const start = session.systems.position;
  const hull = session.systems.hull;
  const reach = hullRadius(hull);
  if (Math.hypot(start.x - point.x, start.y - point.y) < 8) return;
  const margin = reach + 4000;
  const targets = session.systems.universe.inBounds({
    x: Math.min(start.x, point.x) - margin,
    y: Math.min(start.y, point.y) - margin,
    width: Math.abs(start.x - point.x) + margin * 2,
    height: Math.abs(start.y - point.y) + margin * 2,
  });
  // The guide chooses broad planetary detours; native cruise still avoids every local body.
  const route = planFlight(
    start,
    '',
    hull,
    targets.filter((target) => target.kind === 'planet'),
    point,
  );
  if (!route.length) throw Error('No guided safe map route');
  for (const waypoint of route) {
    if (!session.setCruise({ heading: 90, speed: 96, obstacles: 'avoid', waypoint }))
      throw Error('Waypoint unavailable');
    until(() => session.systems.stopped, 'guided waypoint');
    if (
      Math.hypot(session.systems.position.x - waypoint.x, session.systems.position.y - waypoint.y) >
      8
    )
      throw Error('Guided course stopped early');
  }
}
function gatherKnown(material, quantity) {
  for (let attempt = 0; stock(material) < quantity && attempt < 30; attempt++) {
    // The public receiver exposes debris left after an exhausted source; collect it first.
    const fragments =
      session.snapshot().mining?.cannon.fragments.filter((fragment) => {
        const parent = session.systems.target(fragment.parentId);
        return (parent?.mineral ?? parent?.ore ?? 'ironOre') === material;
      }) ?? [];
    const fragment = fragments[0];
    if (fragment) {
      const before = stock(material);
      if (!session.setCourse(fragment.parentId)) throw new Error('Cannot return to debris');
      until(() => session.systems.stopped, 'debris approach');
      until(() => stock(material) > before, 'receiver delivery');
      continue;
    }
    const candidates = session.systems.universe.knownIds
      .map((id) => session.systems.target(id))
      .filter(
        (target) =>
          target?.kind === 'asteroid' &&
          (target.mineral ?? target.ore ?? 'ironOre') === material &&
          session.systems.universe.available(target.id) > 0,
      )
      .sort(
        (a, b) =>
          Math.hypot(
            a.position.x - session.systems.position.x,
            a.position.y - session.systems.position.y,
          ) -
          Math.hypot(
            b.position.x - session.systems.position.x,
            b.position.y - session.systems.position.y,
          ),
      );
    const target = candidates[0];
    if (!target) {
      const radius = attempt === 0 ? 0 : Math.ceil(attempt / 8) * 2500;
      const angle = ((attempt % 8) * Math.PI) / 4;
      fly({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
      continue;
    }
    log('Approach visible deposit', { material, target: target.id });
    fly({ x: target.position.x - 1000, y: target.position.y });
    if (!session.setCourse(target.id)) throw new Error('Cannot approach deposit');
    until(() => session.systems.stopped, 'approach');
    until(
      () => stock(material) >= quantity || session.systems.universe.available(target.id) === 0,
      'mine ' + material,
    );
  }
  if (stock(material) < quantity) throw new Error('Insufficient surveyed ' + material);
}
const components = {
  ironBar: 'R06',
  copperBar: 'R07',
  glass: 'R08',
  frame: 'R09',
  circuit: 'R10',
  serviceKit: 'R12',
  driveUnit: 'R11',
  solarCell: 'R13',
  titaniumAlloy: 'R65',
  heatCeramic: 'R66',
  heatSink: 'R67',
};
function ensure(material, quantity) {
  if (material === 'titaniumOre' && stock(material) < quantity) {
    const rig = session.industry.installed.find(
      (unit) => ['Mining Rig', 'Deep Rig'].includes(unit.kind) && unit.targetId,
    );
    if (rig) {
      orbitPlanet(rig.targetId);
      session.industry.setTarget(rig.id, rig.targetId, material);
      if (!rig.enabled) session.industry.toggle(rig.id);
      until(() => stock(material) >= quantity, 'physical orbital titanium');
      session.industry.toggle(rig.id);
      return;
    }
  }
  while (stock(material) < quantity) {
    const recipe = components[material];
    if (!recipe) {
      gather(material, quantity);
      return;
    }
    produce(recipe);
  }
}
function produceKnown(id) {
  const recipe = recipeFor(id);
  if (id === 'T06' || id === 'T09') ensure('waterIce', 1);
  for (const input of recipeInputs(recipe)) ensure(input.material, input.quantity);
  if (recipe.installs && !id.startsWith('T') && session.systems.orbitTarget) {
    session.brakeFlight();
    until(() => session.systems.stopped, 'leave orbit for installation');
  }
  const accepted =
    session.production.pending.some((order) => order.recipeId === id) ||
    session.shipRooms.some((room) => session.requestIndustryRecipe(id, room.id));
  if (!accepted) throw new Error('Unavailable ' + id + ': ' + session.industry.requirement(id));
  until(
    () =>
      !session
        .snapshot()
        .production.orders.some(
          (order) =>
            order.recipeId === id && order.status !== 'completed' && order.status !== 'cancelled',
        ),
    'complete ' + id,
  );
  log('Complete paid recipe', { id, label: recipe.label });
}

const phase = process.argv.includes('--echo')
  ? 'echo'
  : process.argv.includes('--warp')
    ? 'warp'
    : 'stellar';
import {
  buildInputs,
} from '../../src/sim/buildQueue.ts';
import {
  stellarObjectsInBounds,
} from '../../src/sim/spaceBiomes.ts';

const bounds = { x: -80000, y: -100000, width: 160000, height: 200000 };
const near = (a, b) =>
  Math.hypot(a.position.x - session.systems.position.x, a.position.y - session.systems.position.y) -
  Math.hypot(b.position.x - session.systems.position.x, b.position.y - session.systems.position.y);
function gather(material, quantity) {
  while (stock(material) < quantity) {
    const known = session.systems.universe.knownIds
      .map((id) => session.systems.target(id))
      .some(
        (t) =>
          t?.kind === 'asteroid' &&
          (t.mineral ?? t.ore ?? 'ironOre') === material &&
          session.systems.universe.available(t.id) > 0,
      );
    const visible = known
      ? undefined
      : session.systems.universe
        .inBounds(bounds)
        .filter(
          (t) =>
            t.kind === 'asteroid' &&
              (t.mineral ?? t.ore ?? 'ironOre') === material &&
              session.systems.universe.available(t.id) > 0,
        )
        .sort(near)[0];
    if (visible && !session.systems.universe.isKnown(visible.id)) {
      log('Map-assisted raw-material course', { material, target: visible.id });
      if (!session.setCourse(visible.id)) throw Error('Cannot chart raw-material course');
      until(() => session.systems.stopped, 'mapped raw-material approach');
    }
    gatherKnown(material, Math.min(quantity, stock(material) + 1));
  }
}
function buildRoom(kind) {
  for (const input of buildInputs(kind)) ensure(input.material, input.quantity);
  if (!session.requestBuild(kind)) throw Error('Cannot queue room ' + kind);
  const row = session.buildRows.findLast((row) => row.kind === kind);
  if (!row) throw Error('No room order');
  let placed = false;
  for (let attempt = 0; attempt < 10 && !placed; attempt++) {
    const placement = session.suggestBlueprint(row.id);
    if (placement) placed = session.placeBlueprint(row.id, placement);
    if (!placed) {
      if (kind.startsWith('corridor')) throw Error('No corridor placement');
      buildRoom('corridor-straight');
    }
  }
  if (!placed) throw Error('No connected room placement');
  until(() => !session.buildRows.some((order) => order.id === row.id), 'physical room ' + kind);
  log('Complete paid room', { kind });
  checkpoint();
}
function produce(id) {
  try {
    produceKnown(id);
  } catch (error) {
    if (
      String(error).includes('Unavailable') &&
      recipeFor(id).installs &&
      !session.industry.requirement(id)
    ) {
      buildRoom('industry-foundry');
      produceKnown(id);
    } else throw error;
  }
}
Object.assign(components, {
  reactorCell: 'R70',
  coolant: 'R68',
  fluxCoil: 'R71',
  prismGlass: 'R73',
  phaseLens: 'R74',
});
function install(kind, recipe) {
  let unit = session.industry.installed.find((unit) => unit.kind === kind);
  if (!unit) {
    produce(recipe);
    unit = session.industry.installed.find((unit) => unit.kind === kind);
  }
  if (!unit) throw Error('No commissioned ' + kind);
  return unit;
}
function tank(material) {
  const refinery = session.industry.installed.find((unit) => unit.kind === 'Refinery');
  const old = session.industry.installed
    .filter((unit) => unit.kind === 'Fluid Tank' && unit.fluid === material)
    .sort(
      (a, b) =>
        Number(refinery?.links.includes(b.id)) - Number(refinery?.links.includes(a.id)) ||
        (b.tankQuantity ?? 0) - (a.tankQuantity ?? 0),
    )[0];
  if (old) return old;
  produce('R30');
  const unit = session.industry.installed.findLast(
    (unit) => unit.kind === 'Fluid Tank' && unit.fluid === null,
  );
  if (!unit || !session.industry.assignFluid(unit.id, material))
    throw new Error('No assigned tank');
  return unit;
}
function pipe(unit, vessel, material) {
  if (session.industry.machine(unit.id).links.includes(vessel.id)) return;
  produce('R31');
  if (!session.industry.connect(unit.id, vessel.id, material))
    throw Error('No pipe route ' + material);
}
function extract(material, quantity, planet) {
  const rig = session.industry.installed.find((unit) => unit.kind === 'Deep Rig');
  if (!rig) throw Error('No deep rig');
  orbitPlanet(planet.id);
  if (!session.industry.surveyed(planet.id)) {
    for (const input of recipeInputs(recipeFor('Z7'))) ensure(input.material, input.quantity);
    orbitPlanet(planet.id);
    if (!session.surveyIndustryLayers()) throw Error('No geological survey');
    until(() => session.industry.surveyed(planet.id), 'geological survey');
  }
  session.industry.setTarget(rig.id, planet.id, material);
  if (!rig.enabled) session.industry.toggle(rig.id);
  until(() => stock(material) >= quantity, 'deep extraction ' + material, 7200);
  session.industry.toggle(rig.id);
  log('Physical deep material collected', {
    material,
    quantity: stock(material),
    planet: planet.id,
  });
  checkpoint();
}
try {
  log('Continue guided fresh checkpoint', { phase });
  if (phase === 'stellar') {
    if (!session.industry.hasTechnology('T16'))
      throw new Error('Continue the genuine deep/fluid campaign first');
    for (const [material, quantity] of [
      ['ironOre', 100],
      ['copperOre', 100],
      ['silicates', 100],
      ['waterIce', 30],
    ]) {
      ensure(material, quantity);
      log('Prepare actual raw stock', { material, quantity: stock(material) });
      checkpoint();
    }
    const rig = session.industry.installed.find((unit) => unit.kind === 'Deep Rig');
    const home = rig && session.systems.target(rig.targetId);
    if (!home) throw new Error('No commissioned deep source');
    extract('titaniumOre', 35, home);
    extract('coreMineral', 6, home);
    while (session.industry.installed.filter((unit) => unit.kind === 'Solar Panel').length < 4)
      produce('R03');
    if (!session.industry.hasTechnology('T13')) produce('T13');
    const gas = install('Gas Scoop', 'R33');
    pipe(gas, tank('cloudGas'), 'cloudGas');
    const giant = session.systems.universe
      .inBounds(bounds)
      .filter((t) => t.kind === 'planet' && t.radius >= 7200)
      .sort(near)[0];
    if (!giant) throw new Error('No mapped giant');
    orbitPlanet(giant.id);
    if (!gas.enabled) session.industry.toggle(gas.id);
    until(() => stock('cloudGas') >= 4, 'physical cloud gas');
    session.industry.toggle(gas.id);
    if (!session.industry.hasTechnology('T10')) produce('T10');
    const star = stellarObjectsInBounds(bounds)
      .filter((body) => body.kind === 'star')
      .sort(near)[0];
    if (!star) throw new Error('No mapped star');
    fly({ x: star.position.x - star.radius - 800, y: star.position.y });
    session.tick(1);
    simulatedSeconds++;
    if (!session.industry.hasTechnology('T17')) produce('T17');
    const plant = install('Fission Plant', 'R43');
    ensure('reactorCell', 3);
    until(() => session.industry.machine(plant.id).fuelSeconds > 0, 'physical reactor fueling');
    const collector = install('Star Collector', 'R44');
    install('Coolant Pump', 'F10');
    pipe(collector, tank('stellarPlasma'), 'stellarPlasma');
    pipe(collector, tank('coolant'), 'coolant');
    fly({ x: star.position.x - star.radius - 800, y: star.position.y });
    if (!collector.enabled) session.industry.toggle(collector.id);
    until(() => stock('stellarPlasma') >= 5, 'physical stellar plasma', 7200);
    session.industry.toggle(collector.id);
    checkpoint();
    const crystal = session.systems.universe
      .inBounds(bounds)
      .filter((t) => t.kind === 'planet' && t.planetBiome === 'crystal')
      .sort(near)[0];
    if (!crystal) throw new Error('No mapped crystal planet');
    extract('prismDust', 8, crystal);
    if (!session.industry.hasTechnology('T22')) produce('T22');
    if (!session.industry.installed.some((unit) => unit.kind === 'Furnace III')) produce('R49');
    log('GUIDED STELLAR COMPLETE');
    checkpoint();
  }
  if (phase === 'warp') {
    if (!session.industry.hasTechnology('T22'))
      throw new Error('Continue the guided stellar checkpoint');
    const fabricator = session.industry.installed.find((unit) => unit.kind === 'Fabricator');
    const coolant = tank('coolant');
    pipe(fabricator, tank('stellarPlasma'), 'stellarPlasma');
    pipe(fabricator, coolant, 'coolant');
    ensure('coolant', 10);
    const signals = session.deepSpace
      .contacts(bounds)
      .filter((contact) => contact.kind === 'encounter' && contact.type === 'transmission')
      .sort(near)
      .slice(0, 2);
    if (signals.length !== 2) throw new Error('No two mapped independent pulse origins');
    for (const signal of signals) {
      if (session.deepSpace.archive.entry(signal.id + ':decoded')) continue;
      fly({ x: signal.anchor.x - 400, y: signal.anchor.y });
      for (
        let fragment = 0;
        fragment < 20 &&
        !session.deepSpace.archive.readContact(signal.id, session.deepSpace.context)?.canDecode;
        fragment++
      ) {
        until(
          () =>
            session.deepSpace.archive.readContact(signal.id, session.deepSpace.context)?.canScan,
          'new signal scan',
        );
        if (!session.deepSpace.observeContact(signal.id, 'scan')) throw new Error('Scan rejected');
      }
      if (!session.deepSpace.observeContact(signal.id, 'decode'))
        throw new Error('Decode rejected');
      session.tick(1);
      simulatedSeconds++;
      log('Decode guided independent transmission', { id: signal.id });
      checkpoint();
    }
    if (!session.industry.hasTechnology('T23')) produce('T23');
    const warp = install('Warp Drive', 'R50');
    pipe(warp, coolant, 'coolant');
    until(() => session.industry.machine(warp.id).charge >= 7200, 'physical warp charge');
    const before = stock('coolant');
    if (!session.requestWarp('wreck')) throw new Error('Mapped warp rejected');
    if (stock('coolant') !== before - 2) throw new Error('Warp coolant not consumed exactly once');
    log('GUIDED WARP COMPLETE');
    checkpoint();
  }
  if (phase === 'echo') {
    if (!session.industry.hasTechnology('T23'))
      throw new Error('Continue the guided warp checkpoint');
    const hash = (value) => {
      let seed = 2166136261;
      for (const c of value) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0;
      return seed;
    };
    const wrecks = session.systems.universe
      .inBounds(bounds)
      .filter((t) => t.kind === 'wreck' && t.id !== 'wreck')
      .sort(near);
    const source = wrecks.find((t) => hash(t.id) % 10000 < 100 && hash(t.id) % 5 !== 0);
    const robot =
      wrecks.find(
        (t) => t.id === session.industry.snapshot().finds.find((f) => f.kind === 'robot')?.source,
      ) ?? wrecks.find((t) => hash(t.id) % 5 === 0);
    const target =
      wrecks.find(
        (t) =>
          t.id ===
          session.industry
            .snapshot()
            .finds.find((f) => f.kind !== 'robot' && f.source !== source?.id)?.source,
      ) ?? wrecks.find((t) => hash(t.id) % 5 !== 0 && t.id !== source?.id);
    if (!source || !robot || !target) throw new Error('No guided originals in mapped sectors');
    for (const wreck of [robot, target, source]) {
      if (session.industry.snapshot().finds.some((f) => f.source === wreck.id)) continue;
      fly({ x: wreck.position.x - 1000, y: wreck.position.y });
      if (!session.setCourse(wreck.id)) throw new Error('Cannot approach original wreck');
      until(() => session.systems.stopped, 'wreck approach');
      until(() => session.canStartEva, 'crew ready for physical salvage');
      if (!session.requestEvaSalvage(wreck.id)) throw new Error('Cannot dispatch salvage EVA');
      until(
        () => session.industry.snapshot().finds.some((f) => f.source === wreck.id),
        'physical original recovery',
      );
      until(() => !session.eva.active, 'salvager safely aboard');
      log('Recover guided original via physical EVA', { source: wreck.id });
      checkpoint();
    }
    for (const id of ['T02', 'T20', 'T24']) if (!session.industry.hasTechnology(id)) produce(id);
    install('Echo Cradle', 'R51');
    const donor = session.industry.snapshot().finds.find((f) => f.source === source.id);
    const receiver = session.industry.snapshot().finds.find((f) => f.source === target.id);
    for (const find of [donor, receiver]) {
      if (find.restored) continue;
      for (const input of recipeInputs(recipeFor('Z2'))) ensure(input.material, input.quantity);
      if (!session.industry.restoreFind(find.id))
        throw new Error('Original restoration unavailable');
      until(
        () => session.industry.snapshot().finds.find((f) => f.id === find.id)?.restored,
        'physical original restoration',
      );
      checkpoint();
    }
    if (!session.industry.bindEcho(donor.id, receiver.id)) throw new Error('Echo rejected');
    checkpoint();
    if (
      session.industry.snapshot().finds.find((f) => f.id === receiver.id).echoSourceId !== donor.id
    )
      throw new Error('Echo lost after reload');
    if (!session.industry.unbindEcho(receiver.id)) throw new Error('Echo cannot reverse');
    checkpoint();
    if (session.industry.snapshot().finds.find((f) => f.id === receiver.id).echoSourceId)
      throw new Error('Echo reversal lost after reload');
    log('GUIDED ECHO COMPLETE');
    checkpoint();
  }
} catch (error) {
  console.error(error);
  checkpoint();
  throw error;
}
