import {
  readFileSync,
} from 'node:fs';

import {
  expect,
  test,
} from 'vitest';

import {
  default as manifest,
} from '../src/assets/sprites.json';
import {
  createHome,
} from '../src/content/home.ts';
import {
  position,
  tile,
} from '../src/render/deck.ts';

test('Callum and Ellie and the deck use the same native pixel grid', () => {
  expect(tile).toBe(16);
  expect(manifest.tilePixels).toBe(tile);
  expect(manifest.people).toEqual(['Callum', 'Ellie']);
  expect(manifest.frame).toEqual([24, 32]);
  expect(manifest.feet).toEqual([12, 32]);
  const ship = createHome();
  expect(ship.rooms.map((room) => [room.width, room.height])).toEqual(manifest.roomTiles);
  const edges = ship.walls.map(position);
  expect([
    Math.max(...edges.map((point) => point.x)) + tile + 8,
    Math.max(...edges.map((point) => point.y)) + tile,
  ]).toEqual(manifest.viewportPixels);
});

test('PNG dimensions and light origins match the sprite metadata', () => {
  for (const sprite of manifest.files) {
    const png = readFileSync(new URL('../src/assets/' + sprite.file, import.meta.url));
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    expect(png.toString('ascii', 1, 4)).toBe('PNG');
    expect([width, height], sprite.id).toEqual(sprite.size);
    if (sprite.light) {
      const [x, y] = sprite.light;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(width);
      expect(y).toBeLessThan(height);
    }
  }
});
