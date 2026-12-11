import {
  strict as assert,
} from 'node:assert';
import {
  readFileSync,
} from 'node:fs';

import {
  createHome,
  stations,
} from '../src/content/home.ts';
import {
  CrewMotion,
  directionRow,
} from '../src/render/crewMotion.ts';
import {
  composeHull,
} from '../src/render/hullLayout.ts';
import {
  shortestRoute,
} from '../src/sim/path.ts';
import {
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

const ship = createHome();
const hull = composeHull(ship);
const wallKeys = new Set(ship.walls.map(tileKey));
const rendered = [
  ...hull.pieces.map((piece) => piece.tile),
  ...hull.corners.flatMap((corner) => corner.covered),
].map(tileKey);
assert.equal(new Set(rendered).size, rendered.length);
assert.deepEqual(new Set(rendered), wallKeys);
for (const door of ship.doors) {
  for (const tile of door.tiles) assert.ok(!wallKeys.has(tileKey(tile)));
}
assert.ok(hull.corners.length > 0);
assert.ok(hull.pieces.some((piece) => piece.shared));
assert.ok(hull.pieces.some((piece) => piece.kind === 'joint'));
let routes = 0;
for (const from of stations) {
  for (const to of stations) {
    assert.ok(shortestRoute(ship, from.tiles[0], new Set(to.tiles.map(tileKey))));
    routes++;
  }
}
for (const door of ship.doors) {
  const point = door.tiles[0];
  assert.ok(isWalkable(ship, point));
  door.open = false;
  assert.ok(!isWalkable(ship, point));
  assert.deepEqual(composeHull(ship), hull);
  door.open = true;
}
for (const framesPerTile of [2, 4]) {
  const motion = new CrewMotion(framesPerTile);
  assert.equal(motion.update({ x: 0, y: 0 }, 0).moving, false);
  let last = { x: 0, y: 0 };
  for (const [dx, dy, row] of [
    [0, 1, 0],
    [-1, 0, 1],
    [1, 0, 2],
    [0, -1, 3],
  ]) {
    const frames = new Set();
    for (let i = 0; i < 40; i++) {
      last = { x: last.x + dx / 10, y: last.y + dy / 10 };
      const pose = motion.update(last, i / 60);
      assert.equal(directionRow(pose.direction), row);
      assert.ok(pose.moving);
      frames.add(pose.frame);
    }
    assert.equal(frames.size, 4);
  }
  assert.equal(motion.update(last, 12).moving, false);
}
const manifest = JSON.parse(
  readFileSync(new URL('../src/assets/sprites.json', import.meta.url), 'utf8'),
);
for (const asset of manifest.files) {
  const png = readFileSync(new URL('../src/assets/' + asset.file, import.meta.url));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], asset.size, asset.id);
}
console.log(
  `10b: ${rendered.length} unique wall cells, ${routes} routes, 6 doors, 8 walk directions, and ${manifest.files.length} PNG sizes passed.`,
);
