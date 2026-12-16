import {
  default as crewAtlasUrl,
} from '../../docs/characters/assets/walk-approved.png?inline';
import {
  default as manifest,
} from '../assets/sprites.json';
import {
  humanoidFrames,
} from '../content/humanoidAtlas.ts';
import {
  celAtlasCells,
} from './celArt.ts';
import {
  type CrewActor,
  drawActor,
} from './people.ts';
import {
  layer,
} from './pixels.ts';

const urls = import.meta.glob<string>('../assets/*/*.png', {
  eager: true,
  query: '?inline',
  import: 'default',
});
export type EquipmentArt = Record<string, HTMLCanvasElement>;
export type SpriteSet = {
  equipment: EquipmentArt;
  callum: string;
  ellie: string;
  humanoid: string;
  humanoidDamaged: string;
};

async function loadImage(file: string, url = urls['../assets/' + file]) {
  if (!url) throw new Error('Missing sprite ' + file);
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = layer(img.width, img.height);
  c.drawImage(img, 0, 0);
  return c.canvas;
}

function portrait(art: EquipmentArt, actor: CrewActor): string {
  const c = layer(24, 32);
  drawActor(c, art, actor, 12, 32, { direction: 'south', moving: false, frame: 0 });
  return c.canvas.toDataURL();
}

export async function loadSprites(illustrated = false): Promise<SpriteSet> {
  const entries = await Promise.all([
    ...manifest.files.map(async (f) => [f.id, await loadImage(f.file)] as const),
    loadImage('approved crew atlas', crewAtlasUrl).then(
      (image) => ['approvedCrew', image] as const,
    ),
    loadImage('industry/computers-relics-v2.png').then(
      (image) => ['industrySpecial', image] as const,
    ),
    loadImage('industry/machines-v2.png').then((image) => ['industryMachines', image] as const),
    loadImage('industry/original-robots-v1.png').then(
      (image) => ['industryOriginalRobots', image] as const,
    ),
    loadImage('industry/robots-v2.png').then((image) => ['industryRobots', image] as const),
    loadImage('industry/items-robots-v1.png').then((image) => ['industryItems', image] as const),
    loadImage('industry/rooms-home-v2.png').then((image) => ['industryRooms', image] as const),
  ]);
  const equipment = Object.fromEntries(entries);
  if (illustrated) {
    const sheets = await Promise.all(
      (
        [
          ['deck-v1.png', 'celDeck'],
          ['furniture-v1.png', 'celFurniture'],
          ['callum-v1.png', 'celCrew'],
          ['structure-v1.png', 'celStructure'],
        ] as const
      ).map(async ([file, prefix]) => celAtlasCells(await loadImage('cel/' + file), prefix)),
    );
    Object.assign(equipment, Object.fromEntries(sheets.flat()));
  }
  const humanoid = await loadImage('robots/humanoid-v1.png');
  for (const [direction, frames] of Object.entries(humanoidFrames)) {
    for (const [state, [x, y, width, height]] of Object.entries(frames)) {
      const c = layer(32, 36);
      const scale = 34 / 491;
      const w = Math.round(width * scale);
      const h = Math.round(height * scale);
      c.drawImage(humanoid, x, y, width, height, Math.round((32 - w) / 2), 36 - h, w, h);
      equipment[`humanoid:${direction}:${state}`] = c.canvas;
    }
  }
  return {
    equipment,
    callum: portrait(equipment, 'callum'),
    ellie: portrait(equipment, 'ellie'),
    humanoid: equipment['humanoid:south:idle']?.toDataURL() ?? '',
    humanoidDamaged: equipment['humanoid:south:damaged']?.toDataURL() ?? '',
  };
}
