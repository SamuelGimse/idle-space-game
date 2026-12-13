import {
  performance,
} from 'node:perf_hooks';

/** Reproducible model benchmark; does not measure browser rendering or touch. */
import {
  createStarterHome,
  expansionPorts,
} from '../../src/content/home.ts';
import {
  compactRoomCount,
  planConstruction,
} from '../../src/sim/constructionLayout.ts';
import {
  CrewSession,
} from '../../src/sim/session.ts';

const world = createStarterHome(false);
let nextId = 1;
let corridors = 0;
const started = performance.now();
function commit(kind, at) {
  const id = 'benchmark-' + nextId++;
  const plan = planConstruction(world, { ...at, kind, id });
  if (!plan) return null;
  Object.assign(world, plan.ship);
  return plan.room;
}
function trunk() {
  const ports = expansionPorts(world)
    .filter((port) => port.facing === 'south' && port.tile.x < 18)
    .sort((a, b) => b.tile.y - a.tile.y);
  for (const port of ports) {
    const room = commit('corridor-cross', { ...port.tile, rotation: 0, mirrored: false, lane: 0 });
    if (room) {
      corridors++;
      return room;
    }
  }
  throw new Error('No continuation for corridor backbone');
}
for (let index = 0; index < 3; index++) trunk();
while (compactRoomCount(world) < 48) {
  const junction = trunk();
  for (const side of ['east', 'west']) {
    const ports = expansionPorts(world).filter(
      (port) => port.roomId === junction.id && port.facing === side,
    );
    let added = false;
    for (const port of ports)
      for (let offset = 0; offset < 5 && !added; offset++) {
        const room = commit('industry-workshop', {
          x: side === 'east' ? port.tile.x + 1 : port.tile.x - 5,
          y: port.tile.y - offset,
          rotation: 0,
          mirrored: false,
        });
        if (room) added = true;
      }
    if (!added) throw new Error('No connected workshop ' + side);
  }
  if (compactRoomCount(world) < 48) trunk();
}
const placementMs = performance.now() - started;
const session = new CrewSession(world);
session.director.setClock(420);
const simulationStart = performance.now();
for (let step = 0; step < 600; step++) session.tick(0.1);
console.log(
  JSON.stringify(
    {
      rooms: compactRoomCount(world),
      corridors,
      floorTiles: world.floorTiles.length,
      placementMs: Math.round(placementMs),
      simulatedSeconds: 60,
      simulationMs: Math.round(performance.now() - simulationStart),
      scope: 'Node model only; no render or touch measurement',
    },
    null,
    2,
  ),
);
