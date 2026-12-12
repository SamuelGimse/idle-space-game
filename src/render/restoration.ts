import {
  restoredEquipment,
} from '../content/restoredEquipment.ts';
import type {
  Fixture,
} from '../sim/ship.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

export function paintRestorationFixture(c: Surface, fixture: Fixture, art: EquipmentArt): boolean {
  const definition = restoredEquipment.find((entry) => entry.id === fixture.id);
  if (!definition) return false;
  if (fixture.id === 'craftBench') {
    block(c, 1, 0, 30, 16, '#211c22');
    block(c, 2, 1, 28, 8, '#80624c');
    block(c, 2, 1, 28, 2, '#b28a65');
    block(c, 3, 10, 4, 5, '#68594e');
    block(c, 25, 10, 4, 5, '#68594e');
    block(c, 5, 4, 9, 3, '#b2a89a');
    block(c, 21, 3, 6, 5, '#53565b');
    block(c, 22, 2, 4, 2, '#c0b9aa');
    return true;
  }
  if (fixture.id === 'probeCradle') {
    // The probe is not installed yet: the launch floor is a sealed plate.
    block(c, 1, 1, 46, 46, '#171c22');
    block(c, 3, 3, 42, 42, '#6a6155');
    block(c, 5, 5, 38, 38, '#302e33');
    block(c, 7, 7, 34, 34, '#434447');
    block(c, 23, 7, 2, 34, '#1e2227');
    for (const y of [9, 35]) {
      for (const x of [7, 35]) {
        block(c, x, y, 6, 4, '#282327');
        block(c, x, y, 6, 1, '#ba8950');
      }
    }
    return true;
  }
  const image = art[definition.sprite];
  if (!image) throw new Error('Missing restoration sprite: ' + definition.sprite);
  c.drawImage(
    image,
    Math.floor((fixture.width * 16 - image.width) / 2),
    fixture.height * 16 - image.height,
  );
  return true;
}
