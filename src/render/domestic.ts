import type {
  Fixture,
} from '../sim/ship.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  paintIndustrySprite,
} from './industrySprites.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

const furnitureSprites: Partial<Record<Fixture['id'], string>> = {
  television: 'televisionL1',
  bookshelf: 'homeShelf',
  stereo: 'stereoL1',
  diningTable: 'homeTable',
  diningChair: 'homeChair',
  childStool: 'homeStool',
};

function paintArmchair(c: Surface): void {
  block(c, 2, -6, 12, 21, '#18121a');
  block(c, 3, -5, 10, 13, '#62382e');
  block(c, 4, -4, 8, 10, '#9b5a42');
  block(c, 4, -4, 8, 1, '#c88f67');
  block(c, 4, 1, 8, 1, '#71422e');
  block(c, 1, 4, 4, 10, '#35252a');
  block(c, 11, 4, 4, 10, '#35252a');
  block(c, 2, 4, 3, 7, '#b17a59');
  block(c, 11, 4, 3, 7, '#a66c4d');
  block(c, 5, 6, 6, 7, '#b67b56');
  block(c, 5, 12, 6, 1, '#7d4938');
  block(c, 3, 9, 3, 5, '#9c9f81');
  block(c, 4, 10, 1, 4, '#d7c6a1');
  block(c, 3, 14, 2, 2, '#332529');
  block(c, 11, 14, 2, 2, '#332529');
}

// Temporary original pixel props, pending the final art pack. Footprint remains one tile.
function paintFridge(c: Surface): void {
  block(c, 1, -12, 14, 28, '#17141b');
  block(c, 2, -11, 12, 26, '#696761');
  block(c, 2, -11, 12, 3, '#a49d86');
  block(c, 3, -7, 10, 13, '#b0ac92');
  block(c, 3, 7, 10, 6, '#898b79');
  block(c, 3, 6, 10, 1, '#383a37');
  block(c, 11, -5, 1, 5, '#333b3b');
  block(c, 4, -4, 3, 3, '#b3774b');
  block(c, 5, 10, 2, 1, '#476e61');
  block(c, 3, 13, 10, 1, '#3e4541');
}

function paintCultivator(c: Surface): void {
  block(c, 1, 1, 30, 15, '#1a171c');
  block(c, 2, 2, 28, 12, '#706352');
  block(c, 3, 3, 26, 2, '#9a8a6c');
  for (const x of [4, 18]) {
    block(c, x, -11, 10, 16, '#24272a');
    block(c, x + 1, -10, 8, 13, '#526e60');
    block(c, x + 2, -5, 6, 7, '#627f49');
    block(c, x + 2, -9, 1, 11, '#9cb19a');
    block(c, x + 1, -12, 8, 2, '#9b7549');
    block(c, x + 3, 4, 4, 3, '#a26b3a');
  }
  block(c, 14, -7, 4, 2, '#ad743f');
  block(c, 16, -5, 2, 8, '#785334');
  block(c, 5, 9, 8, 3, '#302b2e');
  block(c, 20, 8, 6, 4, '#423e39');
  block(c, 3, 13, 26, 1, '#493c33');
}

export function paintDomesticFixture(c: Surface, fixture: Fixture, art: EquipmentArt): boolean {
  if (fixture.machine) {
    if (
      paintIndustrySprite(
        c,
        art,
        fixture.machine.installed &&
          [
            'Hauler Bot',
            'Builder Bot',
            'Repair Bot',
            'Research Bot',
            'Universal Bot',
            'Restored Bot',
            'Mining Drone',
            'Salvage Drone',
            'Mining/Salvage Drone',
            'Survey Drone',
          ].includes(fixture.machine.name)
          ? 'Robot Home'
          : fixture.machine.name,
        0,
        -4,
        fixture.width * 16,
        fixture.height * 16 + 4,
        fixture.machine.level,
        fixture.machine.health,
        fixture.machine.installed && fixture.machine.enabled !== false,
      )
    ) {
      if (fixture.machine.exhibit)
        paintIndustrySprite(
          c,
          art,
          fixture.machine.exhibit.kind,
          3,
          -3,
          Math.max(12, fixture.width * 16 - 6),
          14,
          1,
          1,
          true,
          fixture.machine.exhibit.definitionId,
        );
      return true;
    }
    const colors = ['#728982', '#aa8d59', '#748b9c', '#8f738c'];
    const color = colors[fixture.machine.name.length % colors.length] ?? '#728982';
    block(c, 1, -4, fixture.width * 16 - 2, fixture.height * 16 + 2, '#241e28');
    block(c, 2, -3, fixture.width * 16 - 4, fixture.height * 16 - 1, color);
    block(c, 4, -1, 8, 5, fixture.machine.installed ? '#152e35' : '#624c35');
    block(c, 5, 0, 5, 1, fixture.machine.health > 0 ? '#9ac9a0' : '#d37e61');
    block(c, 3, 8, 10, 2, '#3d363e');
    return true;
  }
  if (fixture.id === 'armchair') paintArmchair(c);
  else if (fixture.id === 'foodFridge') paintFridge(c);
  else if (fixture.id === 'foodCultivator') paintCultivator(c);
  else {
    const id = furnitureSprites[fixture.id];
    if (!id) return false;
    const image = art[id];
    if (!image) throw new Error('Missing domestic sprite ' + id);
    c.drawImage(image, 0, fixture.height * 16 - image.height);
    if (fixture.id === 'bookshelf') {
      for (const [index, color] of ['#a57748', '#73564d', '#788e65', '#b58b68'].entries()) {
        block(c, 3 + index * 4, -2, 3, 8, color);
        block(c, 3 + index * 4, -2, 1, 8, '#d1b08b');
      }
      block(c, 23, 1, 5, 5, '#8a704d');
    }
    if (fixture.id === 'diningTable') {
      for (const x of [6, 22]) {
        block(c, x, -4, 5, 3, '#c8b599');
        block(c, x + 1, -3, 3, 1, '#e3cfb1');
      }
    }
  }
  return true;
}

export function paintTelevision(
  c: Surface,
  time: number,
  active: boolean,
  reducedEffects: boolean,
): void {
  if (!active) return;
  block(c, 5, 2, 15, 8, '#243447');
  block(c, 6, 3, 13, 6, '#304d5c');
  const shift = reducedEffects ? 0 : Math.floor(time * 2) % 9;
  block(c, 7 + shift, 5, 3, 2, '#d6b67d');
  block(c, 7, 4, 1, 1, '#9db9ae');
  block(c, 17, 7, 1, 1, '#a8c4b5');
}
