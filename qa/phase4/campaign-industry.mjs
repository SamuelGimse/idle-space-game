/** Continue the genuine compact browser checkpoint using public gameplay commands only. */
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
const input = process.argv[2] ?? 'qa-output/compact-progression-ledger.json';
session.restore(JSON.parse(readFileSync(input, 'utf8')));
let simulatedSeconds = 0;
const journal = [];
const stock = (material) => session.materialStock[material].available;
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
  writeFileSync(
    'qa-output/industry-campaign-report.json',
    JSON.stringify(
      {
        input,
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
};
function ensure(material, quantity) {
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
  ensure('ironBar', 3);
  if (session.snapshot().restoration.locked.includes('researchLab')) {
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
} catch (error) {
  checkpoint();
  throw error;
}
