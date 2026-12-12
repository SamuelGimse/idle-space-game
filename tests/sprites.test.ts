import {
  readFileSync,
} from 'node:fs';

import {
  expect,
  test,
} from 'vitest';

import {
  default as approvedWalk,
} from '../docs/characters/assets/sprites.json';
import {
  default as manifest,
} from '../src/assets/sprites.json';
import {
  createHome,
} from '../src/content/home.ts';
import {
  CrewMotion,
} from '../src/render/crewMotion.ts';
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

test('approved walk covers every direction and eight phases for both characters', () => {
  const png = readFileSync(new URL('../docs/characters/assets/walk-approved.png', import.meta.url));
  const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
  expect(approvedWalk.frames).toHaveLength(72);
  for (const character of ['callum', 'ellie'] as const) {
    const cycle = approvedWalk.walkCycleDistanceDisplayPx[character];
    for (const direction of ['south', 'west', 'east', 'north'] as const) {
      const frames = approvedWalk.frames.filter(
        (frame) => frame.character === character && frame.direction === direction,
      );
      expect(frames.filter(({ state }) => state === 'walk').map(({ frame }) => frame)).toEqual([
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
      ]);
      expect(frames.filter(({ state }) => state === 'idle')).toHaveLength(1);
      for (const { rect, anchor } of frames) {
        const [x, y, w, h] = rect as [number, number, number, number];
        expect(x + w).toBeLessThanOrEqual(width);
        expect(y + h).toBeLessThanOrEqual(height);
        expect(anchor).toEqual(approvedWalk.anchor);
      }
      const motion = new CrewMotion(2, approvedWalk.walkFrames, cycle);
      motion.update({ x: 0, y: 0 }, 0);
      const offset = (cycle[direction] / tile) * (6.5 / 8);
      const pose = motion.update(
        {
          x: direction === 'east' ? offset : direction === 'west' ? -offset : 0,
          y: direction === 'south' ? offset : direction === 'north' ? -offset : 0,
        },
        0,
      );
      expect(pose).toEqual({ direction, moving: true, frame: 6 });
    }
  }
});
