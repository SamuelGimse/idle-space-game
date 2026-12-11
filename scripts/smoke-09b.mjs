import {
  strict as assert,
} from 'node:assert';

import {
  createHome,
} from '../src/content/home.ts';
import {
  CrewDirector,
  crewPhase,
  elliePhase,
  queueCapacity,
} from '../src/sim/crewDirector.ts';
import {
  EllieRoutine,
} from '../src/sim/ellieRoutine.ts';
import {
  Journey,
} from '../src/sim/journey.ts';

function setup() {
  const world = createHome();
  const travel = new Journey(world);
  return { world, travel, director: new CrewDirector(travel) };
}

for (const [minute, expected] of [
  [0, 'sleep'],
  [419, 'sleep'],
  [420, 'work'],
  [749, 'work'],
  [750, 'play-break'],
  [780, 'work'],
  [1050, 'help-ellie'],
  [1080, 'ellie-bedtime'],
  [1095, 'work'],
  [1439, 'work'],
]) {
  assert.equal(crewPhase(minute), expected);
}

assert.equal(elliePhase(18 * 60), 'sleep');
assert.equal(elliePhase(12 * 60 + 30), 'with-dad');
assert.equal(queueCapacity(1), 3);
assert.equal(queueCapacity(2), 5);
assert.equal(queueCapacity(3), 7);

{
  const { director, travel } = setup();
  director.setClock(17 * 60 + 30);
  assert.equal(travel.active?.id, 'sink');
  director.setClock(18 * 60);
  assert.equal(travel.active?.id, 'nightstand');
  director.setClock(18 * 60 + 15);
  assert.equal(director.phase, 'work');
  director.setClock(0);
  assert.equal(travel.active?.id, 'bed');
  director.setClock(7 * 60);
  assert.notEqual(travel.active?.id, 'bed');
}

{
  const { director, travel } = setup();
  assert.equal(director.enqueue('garden'), true);
  assert.equal(director.enqueue('furnace'), true);
  assert.equal(director.enqueue('tools'), true);
  assert.equal(director.enqueue('coffee'), false);
  assert.equal(director.upgradeComputer(), 5);
  assert.equal(director.enqueue('coffee'), true);
  director.setClock(17 * 60 + 30);
  assert.equal(travel.active?.id, 'sink');
  director.setClock(18 * 60 + 15);
  assert.equal(travel.active?.id, 'garden');
}

{
  const { director } = setup();
  director.setClock(9 * 60);
  assert.equal(director.enqueue('garden'), true);
  for (let step = 0; step < 200; step++) director.tick(0.2);
  assert.equal(director.herbCount, 1);
  assert.equal(director.plantsReady, false);
  assert.equal(director.queue.length, 0);
}

{
  const { world } = setup();
  const ellie = new EllieRoutine(world);
  ellie.setActivity('bunk');
  for (let step = 0; step < 90; step++) ellie.tick(0.25);
  assert.deepEqual(ellie.feet, { x: 14, y: 4 });
  ellie.setActivity('desk');
  for (let step = 0; step < 90; step++) ellie.tick(0.25);
  assert.deepEqual(ellie.feet, { x: 24, y: 9 });
}

console.log('Step 09b: schedule, work queue, garden and Ellie route checks passed.');
