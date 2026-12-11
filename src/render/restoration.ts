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
