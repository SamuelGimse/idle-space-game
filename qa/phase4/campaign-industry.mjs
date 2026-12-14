/** Continue the genuine compact browser checkpoint using public gameplay commands only. */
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
  CrewSession,
} from '../../src/sim/session.ts';

let session = new CrewSession(createStarterHome(true));
const input =
  process.argv.slice(2).find((argument) => !argument.startsWith('--')) ??
  'qa-output/compact-progression-ledger.json';
const inputText = readFileSync(input, 'utf8');
const inputSha256 = createHash('sha256').update(inputText).digest('hex');
session.restore(JSON.parse(inputText));
const phase = process.argv.includes('--fluids')
  ? 'fluids'
  : process.argv.includes('--deep')
    ? 'deep'
    : process.argv.includes('--mid')
      ? 'orbital'
      : 'early';
let simulatedSeconds = 0;
const journal = [];
const stock = (material) => session.materialStock[material].available;
function orbitPlanet(id) {
  if (session.systems.orbitTarget === id) return;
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
          'Continued fresh browser game; no injected stock, XP, technology or discoveries',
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
  if (Math.hypot(point.x - session.systems.position.x, point.y - session.systems.position.y) < 8)
    return;
  if (!session.setCruise({ heading: 90, speed: 96, obstacles: 'avoid', waypoint: point }))
    throw new Error('Waypoint unavailable');
  until(() => session.systems.stopped, 'waypoint');
}
function gather(material, quantity) {
  const surveyDirections = 16;
  for (let attempt = 0; stock(material) < quantity && attempt < 256; attempt++) {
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
      // Rich deposits now lie beyond the starting neighbourhood. Survey with the
      // normal receiver instead of assuming copper exists inside 10,000 world units.
      const radius = attempt === 0 ? 0 : Math.ceil(attempt / surveyDirections) * 2500;
      const angle = ((attempt % surveyDirections) * Math.PI * 2) / surveyDirections;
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
function produce(id) {
  const recipe = recipeFor(id);
  if (id === 'T06' || id === 'T09') ensure('waterIce', 1);
  for (const input of recipeInputs(recipe)) ensure(input.material, input.quantity);
  if (recipe.installs && !id.startsWith('T') && session.systems.orbitTarget) {
    session.brakeFlight();
    until(() => session.systems.stopped, 'leave orbit for installation');
  }
  const accepted = session.shipRooms.some((room) => session.requestIndustryRecipe(id, room.id));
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

try {
  log('Continue genuine browser checkpoint', { stock: session.snapshot().production.stock });
  session.tick(1);
  simulatedSeconds++;
  if (session.snapshot().restoration.locked.includes('researchLab')) {
    ensure('ironBar', 3);
    if (!session.requestRestoration('researchLab'))
      throw new Error('Research restoration unavailable');
    until(() => !session.snapshot().restoration.locked.includes('researchLab'), 'restore lab');
  }
  for (const technology of ['T01', 'T03', 'T04', 'T06']) {
    if (!session.industry.hasTechnology(technology)) produce(technology);
    checkpoint();
  }
  log('Fresh early industry complete');
  checkpoint();
  if (process.argv.includes('--mid')) {
    produce('R03');
    let planet;
    for (let attempt = 0; attempt < 64 && !planet; attempt++) {
      planet = session.systems.universe.knownIds
        .map((id) => session.systems.target(id))
        .find(
          (target) =>
            target?.kind === 'planet' &&
            !['ice', 'crystal'].includes(target.planetBiome) &&
            session.systems.universe.available(target.id) > 0,
        );
      if (!planet) {
        const angle = (attempt * Math.PI) / 4;
        const radius = 5000 * (1 + Math.floor(attempt / 8));
        fly({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
      }
    }
    if (!planet) throw new Error('No surveyed planet');
    function orbit() {
      if (session.systems.orbitTarget === planet.id) return;
      if (!session.setCourse(planet.id)) throw new Error('Cannot approach planet');
      until(() => session.systems.stopped, 'planet approach');
      if (!session.enterOrbit(planet.id)) throw new Error('Cannot enter planet orbit');
      session.tick(1);
      simulatedSeconds++;
    }
    orbit();
    for (const technology of ['T07', 'T09']) {
      if (!session.industry.hasTechnology(technology)) produce(technology);
      checkpoint();
    }
    produce('R28');
    const rig = session.industry.installed.find((unit) => unit.kind === 'Mining Rig');
    if (!rig || !session.industry.setTarget(rig.id, planet.id, 'titaniumOre'))
      throw new Error('No commissioned rig');
    orbit();
    until(() => stock('titaniumOre') >= 6, 'physical orbital titanium');
    session.industry.toggle(rig.id);
    if (!session.industry.hasTechnology('T08')) produce('T08');
    produce('R29');
    produce('R65');
    produce('R66');
    log('Fresh orbital industry complete', { stock: session.snapshot().production.stock });
    checkpoint();
  }
  if (process.argv.includes('--deep')) {
    if (!session.industry.hasTechnology('T08'))
      throw new Error('Continue the genuine --mid checkpoint for deep industry');
    if (!session.industry.hasTechnology('T15')) produce('T15');
    if (!session.industry.installed.some((unit) => unit.kind === 'Deep Rig')) produce('R42');
    const deep = session.industry.installed.find((unit) => unit.kind === 'Deep Rig');
    const source = deep?.targetId;
    if (!deep || !source) throw new Error('No surveyed planetary source');
    for (const input of recipeInputs(recipeFor('Z7'))) ensure(input.material, input.quantity);
    orbitPlanet(source);
    if (!session.surveyIndustryLayers()) throw new Error('Cannot survey planetary layers');
    until(() => session.industry.surveyed(source), 'physical geological analysis');
    session.industry.setTarget(deep.id, source, 'coreMineral');
    if (!deep.enabled) session.industry.toggle(deep.id);
    until(() => stock('coreMineral') >= 2, 'physical core minerals');
    session.industry.toggle(deep.id);
    produce('T16');
    log('Fresh deep industry complete', { stock: session.snapshot().production.stock });
    checkpoint();
  }
  if (process.argv.includes('--fluids')) {
    produce('R32');
    produce('R30');
    produce('R30');
    produce('R31');
    const refinery = session.industry.installed.find((unit) => unit.kind === 'Refinery');
    const tanks = session.industry.installed.filter((unit) => unit.kind === 'Fluid Tank');
    const [first, second] = tanks;
    if (!refinery || !first || !second) throw new Error('No physical refinery/tank installation');
    for (const tank of tanks)
      if (!session.industry.assignFluid(tank.id, 'coolant'))
        throw new Error('Cannot assign coolant tank');
    if (!session.industry.connect(refinery.id, first.id, 'coolant'))
      throw new Error('Cannot route first pipe');
    produce('R68');
    if (
      !session.industry.disconnect(refinery.id, first.id) ||
      !session.industry.connect(refinery.id, second.id, 'coolant')
    )
      throw new Error('Cannot reroute paid pipe');
    produce('R68');
    produce('R68');
    if (
      session.industry.tanks.readout(first.id).quantity !== 2 ||
      session.industry.tanks.readout(second.id).quantity !== 4 ||
      stock('coolant') !== 6
    )
      throw new Error('Separate tank mass balance failed');
    checkpoint();
    log('Fresh fluid industry complete', {
      tanks: tanks.map((tank) => ({
        id: tank.id,
        quantity: session.industry.tanks.readout(tank.id).quantity,
      })),
      stock: session.snapshot().production.stock,
    });
    checkpoint();
  }
} catch (error) {
  checkpoint();
  throw error;
}
