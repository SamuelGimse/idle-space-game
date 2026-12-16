import {
  equipmentBatch,
} from '../content/equipmentProgression.ts';
import {
  type Fixture,
  type Room,
  roundedBowFloorWidth,
} from '../sim/ship.ts';
import {
  paintAlienBench,
} from './alienLabArt.ts';
import {
  celEnabled,
} from './celArt.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  directionRow,
} from './crewMotion.ts';
import {
  tile,
} from './deck.ts';
import {
  railCenters,
} from './hull.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

const ink = '#15121a';
const brass = '#ad825b';
const mint = '#97d9be';
const blue = '#40646d';
const copper = '#bf754d';
const red = '#cb7661';

export type BatteryGauges = {
  readonly generation: number;
  readonly usage: number;
  readonly stored: number;
};

const batteryGlyphs = {
  A: [2, 5, 7, 5, 5],
  C: [3, 4, 4, 4, 3],
  E: [7, 4, 6, 4, 7],
  G: [3, 4, 5, 5, 3],
  H: [5, 5, 7, 5, 5],
  P: [6, 5, 6, 4, 4],
  S: [3, 4, 2, 1, 6],
  U: [5, 5, 5, 5, 7],
} as const;

const storageDigits = [
  [7, 5, 5, 5, 7],
  [2, 6, 2, 2, 7],
  [7, 1, 7, 4, 7],
  [7, 1, 7, 1, 7],
  [5, 5, 7, 1, 1],
  [7, 4, 7, 1, 7],
  [7, 4, 7, 5, 7],
  [7, 1, 2, 2, 2],
  [7, 5, 7, 5, 7],
  [7, 5, 7, 1, 7],
] as const;

function paintGlyph(
  c: Surface,
  x: number,
  y: number,
  rows: readonly number[],
  color: string,
): void {
  rows.forEach((row, offset) => {
    for (let column = 0; column < 3; column++) {
      if (row & (4 >> column)) block(c, x + column, y + offset, 1, 1, color);
    }
  });
}

function paintBatteryMeter(
  c: Surface,
  label: readonly (keyof typeof batteryGlyphs)[],
  y: number,
  value: number,
  color: string,
): void {
  label.forEach((letter, index) =>
    paintGlyph(c, 4 + index * 4, y, batteryGlyphs[letter], '#d8e8da'));
  block(c, 17, y, 11, 5, '#526c70');
  block(c, 18, y + 1, 9, 3, '#18252d');
  const fill = Math.ceil(Math.max(0, Math.min(1, value)) * 9);
  if (fill) block(c, 18, y + 1, fill, 3, color);
}

export function paintStarterBattery(c: Surface, battery: BatteryGauges): void {
  paintBatteryMeter(c, ['C', 'A', 'P'], 5, battery.generation, '#b1ced5');
  paintBatteryMeter(c, ['U', 'S', 'E'], 13, battery.usage, '#f1ab67');
  const charge = battery.stored < 1 ? Math.min(8 / 9, battery.stored) : 1;
  paintBatteryMeter(c, ['C', 'H', 'G'], 21, charge, '#9ae7a7');
}

function plate(
  c: Surface,
  x: number,
  y: number,
  width: number,
  height: number,
  body: string,
  edge: string,
): void {
  block(c, x, y, width, height, ink);
  block(c, x + 1, y + 1, width - 2, height - 3, body);
  block(c, x + 2, y + 1, width - 4, 1, edge);
  if (height > 6) block(c, x + 2, y + 3, 1, height - 6, edge);
  if (height > 7) block(c, x + 3, y + height - 5, width - 6, 1, '#222029');
}

function bear(c: Surface, x: number, y: number): void {
  block(c, x + 1, y + 4, 6, 5, '#704032');
  block(c, x, y, 3, 3, '#75412f');
  block(c, x + 5, y, 3, 3, '#75412f');
  block(c, x + 1, y + 1, 6, 5, '#bc875f');
  block(c, x + 2, y + 2, 1, 1, ink);
  block(c, x + 5, y + 2, 1, 1, ink);
  block(c, x + 3, y + 3, 2, 2, '#e0b386');
  block(c, x + 3, y + 4, 2, 1, '#744638');
  block(c, x + 1, y + 6, 6, 1, '#a45c49');
  block(c, x + 3, y + 7, 2, 2, '#d38d60');
}

function bed(c: Surface, child: boolean): void {
  const width = 32;
  const height = child ? 16 : 32;
  plate(c, 1, 1, width - 2, height - 1, '#724a3e', '#b98768');
  block(c, 3, 3, width - 6, height - 7, '#d2b89b');
  if (child) {
    block(c, 4, 3, 7, 9, '#f1d7ae');
    block(c, 11, 3, 16, 9, '#426966');
    for (const x of [13, 18, 23]) {
      block(c, x, 9, 3, 3, '#739383');
      block(c, x + 1, 8, 1, 3, '#d5ab88');
    }
    block(c, 28, 2, 2, 13, '#b28666');
    bear(c, 17, 3);
    return;
  }
  block(c, 6, 4, 20, 8, '#ece0bd');
  block(c, 7, 10, 18, 2, '#c5af99');
  block(c, 3, 13, 26, 16, '#785f73');
  block(c, 3, 13, 26, 3, '#aa8491');
  block(c, 4, 26, 24, 2, '#584352');
  for (const x of [7, 15, 23]) block(c, x, 17, 1, 8, '#9f7888');
}

function sofa(c: Surface): void {
  plate(c, 1, 1, 14, 30, '#704b4c', '#c59a80');
  block(c, 11, 3, 3, 25, '#9a675b');
  block(c, 11, 4, 1, 23, '#d29776');
  for (const y of [6, 17]) {
    block(c, 3, y, 7, 9, '#c69273');
    block(c, 3, y, 2, 9, '#e4b48a');
    block(c, 4, y + 8, 6, 1, '#94675d');
  }
  block(c, 2, 3, 8, 3, '#9e7469');
  block(c, 2, 26, 8, 3, '#9e7469');
  block(c, 7, 22, 4, 4, '#557476');
  block(c, 7, 22, 3, 1, '#94b3a2');
}

export function paintStarterTelevision(
  c: Surface,
  time: number,
  active: boolean,
  reducedEffects: boolean,
): void {
  block(c, 5, 12, 8, 2, '#55444a');
  block(c, 3, 13, 12, 2, '#2f2933');
  plate(c, 0, 1, 16, 10, '#4c4c5a', '#a39c9e');
  block(c, 2, 3, 12, 6, active ? '#316c78' : '#212f43');
  block(c, 3, 4, 4, 1, active ? mint : '#36465c');
  if (active) {
    const row = reducedEffects ? 6 : 5 + (Math.floor(time * 4) % 3);
    block(c, 5, row, 8, 1, '#85b8a9');
  }
  block(c, 12, 10, 2, 1, active ? mint : '#b5735e');
}

function nightstand(c: Surface): void {
  plate(c, 2, 3, 12, 12, '#79574b', '#b99374');
  block(c, 5, 11, 6, 1, '#c19b7a');
  block(c, 6, 12, 4, 1, '#553f3c');
  block(c, 9, 4, 1, 5, '#b7a78e');
  block(c, 7, 3, 5, 3, '#dbc599');
  block(c, 4, 7, 4, 3, '#697b70');
  block(c, 4, 7, 4, 1, '#9cac8e');
}

function plant(c: Surface, x: number, y: number, ripe = false): void {
  block(c, x + 3, y + 5, 5, 4, '#75544d');
  block(c, x + 4, y + 9, 3, 2, '#97644b');
  block(c, x + 5, y + 1, 1, 5, '#9ebc71');
  block(c, x + 2, y + 2, 3, 2, '#6c9b64');
  block(c, x + 6, y, 3, 2, '#a2bf7a');
  block(c, x + 3, y + 1, 2, 1, '#bdd58e');
  if (ripe) {
    block(c, x + 4, y + 3, 3, 3, '#b75443');
    block(c, x + 4, y + 3, 2, 1, '#ef946c');
  }
}

function growBed(c: Surface): void {
  plate(c, 1, 2, 30, 45, '#3b524c', '#829a74');
  for (const y of [6, 21, 35]) {
    block(c, 4, y, 24, 9, '#2e3938');
    block(c, 4, y + 8, 24, 1, '#68735e');
  }
  block(c, 27, 5, 2, 36, '#637b73');
  block(c, 27, 10, 1, 23, '#9fb7a1');
}

function radio(c: Surface, x: number, y: number): void {
  block(c, x - 1, y + 11, 16, 2, '#6f8d83');
  plate(c, x, y + 3, 14, 8, '#76583f', '#d4ab7e');
  block(c, x + 3, y + 6, 4, 3, '#312c30');
  block(c, x + 9, y + 5, 3, 2, '#7b9171');
  block(c, x + 10, y + 8, 2, 1, '#d5a970');
  for (let i = 0; i < 5; i++) block(c, x + 10 + i, y + 3 - Math.floor(i / 2), 1, 1, '#ccbfa9');
}

function galley(c: Surface, fixture: Fixture): void {
  const height = fixture.height * tile;
  plate(c, 1, 1, 14, height - 1, '#52716d', '#a2baac');
  switch (fixture.id) {
    case 'foodFridge':
      block(c, 3, 4, 10, 9, '#a3ada2');
      block(c, 3, 8, 10, 1, '#556e6d');
      block(c, 5, 5, 1, 2, '#284a50');
      block(c, 5, 10, 1, 2, '#34545b');
      break;
    case 'foodCultivator':
      for (const x of [3, 9]) {
        block(c, x, 5, 4, 14, '#2c474b');
        block(c, x + 1, 7, 2, 10, '#74a584');
        block(c, x + 1, 10, 2, 6, '#97b76c');
        block(c, x, 5, 4, 1, '#ccaf84');
      }
      block(c, 4, 23, 8, 4, '#213a41');
      block(c, 5, 24, 6, 1, '#a4c78e');
      break;
    case 'sink':
      block(c, 4, 5, 6, 6, '#263d47');
      block(c, 5, 5, 4, 4, '#688888');
      block(c, 6, 3, 1, 3, '#ceccc1');
      block(c, 10, 3, 3, 7, '#393d44');
      block(c, 11, 6, 1, 2, '#bb986b');
      break;
  }
}

function coffin(c: Surface): void {
  plate(c, 1, 1, 30, 30, '#3f4647', '#89918a');
  block(c, 4, 3, 24, 18, '#50595a');
  block(c, 4, 4, 24, 10, '#202929');
  block(c, 5, 4, 22, 1, '#76877e');
  block(c, 5, 6, 22, 7, '#233530');
  block(c, 3, 21, 26, 1, '#68746e');
  block(c, 4, 22, 24, 5, '#303839');
  block(c, 10, 23, 12, 3, '#161c20');
  block(c, 11, 23, 10, 1, '#819083');
  for (const x of [5, 8, 11]) block(c, x, 17, 2, 1, '#252e32');
  for (const x of [4, 27]) {
    block(c, x, 3, 1, 1, '#ab9a78');
    block(c, x, 26, 1, 1, '#ab9a78');
  }
  block(c, 24, 16, 4, 4, '#25282d');
  block(c, 25, 17, 2, 2, '#596068');
}

export function paintStarterCoffinDisplay(c: Surface, units: number, powered: boolean): void {
  const overflow = units > 99_999;
  const count = String(Math.min(units, 99_999)).padStart(5, '0');
  const color = powered ? '#d4ebce' : '#93a398';
  for (const [index, digit] of Array.from(count).entries()) {
    const glyph = storageDigits[Number(digit)];
    if (glyph) paintGlyph(c, (overflow ? 5 : 6) + index * 4, 7, glyph, color);
  }
  if (overflow) {
    block(c, 25, 9, 3, 1, color);
    block(c, 26, 8, 1, 3, color);
  }
  if (powered) {
    block(c, 25, 17, 2, 2, '#b48bcc');
    block(c, 25, 17, 1, 1, '#e8c4fa');
  }
}

function cornerOffice(c: Surface, build: boolean): void {
  c.save();
  if (build) {
    c.translate(0, 32);
    c.scale(1, -1);
  }
  plate(c, 1, 1, 30, 12, '#685451', '#a38f76');
  plate(c, 1, 11, 9, 20, '#6e5a50', '#a08b73');
  plate(c, 11, 2, 17, 9, '#34505b', '#8aa5a7');
  block(c, 13, 4, 13, 4, '#232f3a');
  block(c, 12, 10, 14, 1, '#cbab80');
  block(c, 3, 15, 5, 6, '#625d57');
  block(c, 3, 24, 5, 3, build ? '#bf854f' : '#587a82');
  block(c, 20, 12, 6, 3, '#777066');
  block(c, 26, 14, 2, 1, '#c19563');
  c.restore();
}

function controls(c: Surface, height: number): void {
  plate(c, 0, 0, 16, height, '#4b515a', '#929c96');
  for (let y = 2; y + 14 < height; y += 18) {
    plate(c, 1, y, 14, 12, '#253742', '#657d80');
    block(c, 2, y + 3, 12, 9, '#253e47');
    block(c, 4, y + 12, 2, 1, '#a6986c');
    block(c, 7, y + 12, 2, 1, '#658e89');
    block(c, 10, y + 12, 2, 1, '#a97269');
    block(c, 4, y + 14, 6, 1, '#7c8190');
    block(c, 12, y + 14, 1, 1, '#b1966e');
  }
}

function seat(c: Surface, height: number): void {
  plate(c, 1, 1, 14, height - 1, '#46525b', '#a4aba0');
  plate(c, 3, 4, 8, height - 8, '#637b7d', '#a2b5a7');
  block(c, 2, 5, 3, height - 9, '#8e9f94');
  block(c, 12, 6, 1, height - 12, '#c3af8c');
}

function machine(c: Surface, fixture: Fixture): void {
  const width = fixture.width * tile;
  const height = fixture.height * tile;
  plate(c, 1, 1, width - 2, height - 1, '#5b5053', '#a18b83');
  block(c, 5, 5, width - 10, height - 11, '#34313d');
  if (fixture.id === 'sheetPress') {
    for (const x of [7, width - 9]) block(c, x, 6, 2, 13, '#b3a29d');
    block(c, 7, 7, width - 14, 4, '#8f83a3');
    block(c, 8, 14, width - 16, 3, '#b4a2bf');
    block(c, 7, 20, width - 14, 3, '#9e90ab');
  } else if (fixture.id === 'rodMachine') {
    for (const y of [8, 13, 18]) {
      block(c, 7, y, width - 13, 2, '#a19ab3');
      block(c, 7, y - 1, 4, 4, '#68778b');
      block(c, 8, y, 2, 1, '#b9b7c3');
    }
  } else {
    for (let y = 8; y < height - 4; y += 6) block(c, 5, y, width - 10, 2, '#8a7667');
    block(c, 7, 5, 4, 7, '#aaa69b');
  }
  block(c, width - 7, height - 5, 2, 1, '#b28364');
}

function utility(c: Surface, fixture: Fixture): void {
  const width = fixture.width * tile;
  const height = fixture.height * tile;
  const warp = fixture.id === 'warpFuelTank';
  if (warp) {
    plate(c, 1, 1, width - 2, height - 1, '#44364e', '#a289a2');
    block(c, 4, height / 2 - 4, width - 8, 8, '#675a70');
    block(c, 5, height / 2 - 4, width - 10, 1, '#a896b1');
    for (const x of [7, width - 9]) block(c, x, height / 2 - 6, 2, 12, '#b49c94');
    return;
  }
  plate(c, 1, 1, width - 2, height - 1, '#354d52', '#84aeaa');
  block(c, 3, 4, width - 6, height - 8, '#233b40');
  block(c, 5, height - 4, width - 10, 1, '#709992');
}

function suitLocker(c: Surface): void {
  plate(c, 0, 0, 15, 16, '#596b77', '#a5b8bd');
  block(c, 2, 2, 9, 11, '#293b48');
  block(c, 4, 3, 5, 4, '#bec9bb');
  block(c, 5, 4, 3, 2, '#77a9ab');
  block(c, 3, 8, 7, 2, '#b8a17d');
  block(c, 4, 10, 5, 2, '#768a84');
  block(c, 12, 4, 2, 2, mint);
  block(c, 12, 8, 1, 4, '#b9c3bd');
}

function probeFloor(c: Surface, fixture: Fixture): void {
  const width = fixture.width * tile;
  const height = fixture.height * tile;
  const center = width / 2;
  plate(c, 1, 1, width - 2, height - 2, '#596074', '#a9adbc');
  block(c, 5, 7, width - 10, height - 14, '#1b2635');
  block(c, 7, 9, width - 14, height - 18, '#303d4f');
  for (const x of [5, width - 8]) {
    block(c, x, 8, 3, height - 16, '#738a97');
    block(c, x + 1, 8, 1, height - 16, '#a3b6ba');
    for (const y of [11, height - 14]) {
      block(c, x - 2, y, 7, 3, '#9f734f');
      block(c, x - 1, y, 4, 1, '#e6b473');
    }
  }
  c.save();
  c.translate(center, height / 2);
  paintProbeBody(c);
  c.restore();
  block(c, center - 5, 4, 10, 2, '#22343d');
  block(c, center - 4, 4, 8, 1, mint);
  block(c, center - 3, height - 5, 6, 2, '#ac8fa9');
}

/** Compact furnishings are painted within their own tile footprints. */
export function paintStarterFixture(c: Surface, fixture: Fixture): boolean {
  switch (fixture.id) {
    case 'bed':
    case 'bunk':
      bed(c, fixture.id === 'bunk');
      break;
    case 'armchair':
      sofa(c);
      break;
    case 'television':
      paintStarterTelevision(c, 0, false, true);
      break;
    case 'nightstand':
      nightstand(c);
      break;
    case 'diningTable':
      plate(c, 1, 3, 14, 12, '#825f53', '#c8a180');
      block(c, 5, 6, 6, 5, '#5a6874');
      block(c, 6, 6, 4, 1, '#c1b99e');
      block(c, 11, 8, 2, 3, '#d9bf9a');
      break;
    case 'stereo':
      radio(c, 1, 0);
      break;
    case 'garden':
      growBed(c);
      break;
    case 'foodFridge':
    case 'foodCultivator':
    case 'sink':
      galley(c, fixture);
      break;
    case 'coffin':
      coffin(c);
      break;
    case 'console':
      controls(c, fixture.height * tile);
      break;
    case 'desk':
    case 'constructionPc':
      cornerOffice(c, fixture.id === 'constructionPc');
      break;
    case 'pilotSeat':
    case 'childPilotSeat':
      seat(c, fixture.height * tile);
      break;
    case 'robotDock':
    case 'robotDockTwo':
    case 'bayRobotDock':
    case 'droneDock':
    case 'batteryBank':
    case 'warpFuelTank':
      utility(c, fixture);
      break;
    case 'sheetPress':
    case 'rodMachine':
    case 'craftBench':
    case 'advancedWorkbench':
      machine(c, fixture);
      break;
    case 'alienResearchBench':
      paintAlienBench(c);
      break;
    case 'evaLocker':
      suitLocker(c);
      break;
    case 'probeCradle':
    case 'advancedProbeCradle':
      probeFloor(c, fixture);
      break;
    default:
      return false;
  }
  return true;
}

function corridor(c: Surface, width: number, height: number): void {
  for (const y of [4, height - 5]) {
    block(c, 0, y, width, 2, '#171b24');
    block(c, 1, y, width - 2, 1, '#54464b');
    for (let x = 12; x < width - 8; x += 40) {
      block(c, x, y - 1, 4, 4, '#262631');
      block(c, x + 1, y, 2, 2, '#8d7e72');
    }
  }
  for (let x = 25, n = 0; x < width - 36; x += 66, n++) {
    const y = n % 2 === 0 ? 6 : height - 10;
    block(c, x, y, 18, 1, '#492d30');
    block(c, x + 2, y, 11, 1, copper);
    block(c, x + 11, y + 1, 7, 1, '#9c6253');
    block(c, x + 18, y + 2, 4, 2, '#363136');
    block(c, x + 19, y + 2, 1, 1, brass);
    if (n % 3 === 1) plant(c, x + 25, y - 2);
    else {
      block(c, x + 25, y + 3, 4, 2, '#4d4347');
      block(c, x + 26, y + 3, 2, 1, '#b2a288');
      block(c, x + 30, y + 1, 2, 1, '#8c6660');
      block(c, x + 32, y + 5, 1, 2, '#6a6565');
    }
  }
}

function paintEngineConnections(c: Surface): void {
  // Fuel runs along the protected bay floor from the stern tank to the reactor.
  for (const x of [26, 37]) {
    block(c, x, 122, 5, 43, '#241f2a');
    block(c, x + 1, 124, 3, 39, '#8e604b');
    block(c, x + 1, 126, 1, 34, '#bd9067');
    for (const y of [132, 156]) {
      block(c, x - 1, y, 7, 4, '#474b55');
      block(c, x, y, 5, 1, '#a8aaa0');
    }
  }

  // Battery trunk bends toward the starboard side of the central aisle.
  block(c, 44, 34, 18, 7, '#292731');
  block(c, 57, 37, 6, 68, '#292731');
  block(c, 58, 101, 22, 6, '#292731');
  for (const [index, color] of ['#b58065', '#768fa0', '#c1a570'].entries()) {
    block(c, 46, 35 + index * 2, 13 + index, 1, color);
    block(c, 58 + index * 2, 35 + index * 2, 1, 68 + index, color);
    block(c, 58 + index * 2, 102 + index, 22 - index * 2, 1, color);
  }
  for (const y of [52, 84]) block(c, 56, y, 8, 3, '#756f6c');
}

export function paintStarterFloor(c: Surface, room: Room): void {
  const width = room.width * tile;
  const height = room.height * tile;
  if (room.id.startsWith('cross-')) {
    block(c, 0, 0, width, height, '#30323d');
    for (const x of [2, width - 4]) {
      block(c, x, 0, 2, height, '#1f242e');
      block(c, x, 0, 1, height, '#837665');
      for (let y = 8; y < height; y += 16) block(c, x, y, 2, 3, '#b7a083');
    }
    for (let y = 14; y < height; y += 16) block(c, 5, y, width - 10, 1, '#4c4850');
    const threshold = room.id.startsWith('cross-n') ? 2 : height - 6;
    for (let x = 6; x < width - 5; x += 6) {
      block(c, x, threshold, 4, 4, '#bd965e');
      block(c, x + 2, threshold, 2, 2, '#3c3540');
    }
  }
  if (room.moduleKind === 'alienResearchLab') {
    block(c, 0, 0, width, height, '#22475045');
    for (const x of [4, width - 6]) {
      block(c, x, 8, 2, height - 18, '#284349');
      block(c, x, 10, 1, height - 22, '#8a7459');
    }
    block(c, 12, height - 17, width - 24, 1, '#7b9b9638');
    block(c, 12, height - 16, width - 24, 3, '#1c3037');
    block(c, 13, height - 16, width - 26, 1, '#7a9e91');
  }
  switch (room.id) {
    case 'main-corridor':
      corridor(c, width, height);
      for (const [index, color] of ['#b58065', '#768fa0', '#c1a570'].entries())
        block(c, -tile, 6 + index, width - 8 + tile, 1, color);
      break;
    case 'engine':
      paintEngineConnections(c);
      break;
    case 'storage':
      paintCobweb(c, width - 2, 2, true);
      paintCobweb(c, 2, height - 2, false, true);
      break;
    case 'kitchen':
      block(c, 0, 0, width, height, '#245f533d');
      pottedPlant(c, 28, 4, false);
      break;
    case 'cabin':
      block(c, 32, 17, 46, 31, '#443648');
      block(c, 33, 18, 44, 29, '#5c4554');
      block(c, 34, 20, 42, 25, '#684f5d');
      for (let x = 35; x < 76; x += 5) block(c, x, 43, 2, 2, '#9b7880');
      pottedPlant(c, width - 15, 2, true);
      break;
    case 'makerLab':
      paintCobweb(c, width - 2, 2, true);
      break;
    case 'airlock':
      block(c, 0, 0, width, height, '#333a49');
      block(c, 2 * tile, 0, width - 2 * tile, height, '#454357');
      block(c, tile, 0, tile, height, '#394b58');
      block(c, tile + 2, 0, tile - 4, height, '#283b4a');
      block(c, tile + 2, 0, 1, height, '#597b85');
      block(c, 2 * tile - 3, 0, 1, height, '#597b85');
      for (let y = 10; y < height - tile; y += 13) {
        block(c, tile + 5, y, 6, 1, '#759b9d');
        block(c, tile + 6, y + 1, 4, 1, '#759b9d');
        block(c, tile + 7, y + 2, 2, 1, '#b5cdba');
      }
      block(c, tile + 1, height - 15, tile - 2, 14, '#516c78');
      block(c, tile + 3, height - 13, tile - 6, 10, '#334853');
      block(c, tile + 3, height - 3, tile - 6, 1, '#bdd5ca');
      for (const x of [1, 12, 34, 63, 74]) {
        block(c, x, 3, 4, 1, x < tile ? mint : brass);
        block(c, x, height - 4, 4, 1, x < tile ? mint : brass);
      }
      break;
  }
}

function pottedPlant(c: Surface, x: number, y: number, broad: boolean): void {
  const leaf = broad ? '#65956b' : '#7e9d62';
  block(c, x + 1, y + 12, 12, 2, '#151c28a0');
  block(c, x + 3, y + 8, 8, 5, '#765341');
  block(c, x + 4, y + 9, 6, 1, '#b88e6c');
  block(c, x + 5, y + 7, 4, 2, '#3f322e');
  block(c, x + 6, y + 2, 1, 7, '#7eac72');
  block(c, x + 2, y + 3, 4, 2, leaf);
  block(c, x + 3, y + 5, 3, 1, '#9bbf82');
  block(c, x + 7, y + 4, broad ? 6 : 4, 2, '#477762');
  block(c, x + 9, y + 3, 3, 1, '#8ab584');
  block(c, x + 5, y, 3, 3, '#9abb83');
  if (broad) block(c, x, y + 4, 2, 2, '#648e6a');
}

function paintCobweb(c: Surface, x: number, y: number, flipX: boolean, flipY = false): void {
  c.save();
  c.translate(x, y);
  c.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  const ends = [
    [16, 1],
    [13, 7],
    [7, 13],
    [1, 16],
  ] as const;
  for (const [endX, endY] of ends) {
    const length = Math.max(endX, endY);
    for (let index = 0; index <= length; index++)
      block(
        c,
        Math.round((index * endX) / length),
        Math.round((index * endY) / length),
        1,
        1,
        '#bac8cb69',
      );
  }
  for (const scale of [0.42, 0.72]) {
    for (const [index, end] of ends.slice(1).entries()) {
      const start = ends[index];
      if (!start) continue;
      for (let step = 0; step <= 6; step++) {
        const x = (start[0] + ((end[0] - start[0]) * step) / 6) * scale;
        const y = (start[1] + ((end[1] - start[1]) * step) / 6) * scale;
        block(c, Math.round(x), Math.round(y), 1, 1, '#b0bfc354');
      }
    }
  }
  c.restore();
}

export function paintCockpitPlants(c: Surface, room: Room): void {
  pottedPlant(c, 39, 8, true);
  pottedPlant(c, 62, room.height * tile - 21, false);
}

function paintGreenhouseCanopy(c: Surface, left: number, width: number, emissive: boolean): void {
  if (width <= 0) return;
  if (!emissive) c.clearRect(left, -tile, width, tile);
  const panes = Math.max(1, Math.round(width / 21));
  for (let pane = 0; pane < panes; pane++) {
    const start = Math.round((pane * width) / panes);
    const end = Math.round(((pane + 1) * width) / panes);
    for (let column = start; column < end; column++) {
      const x = left + column;
      const inset = column - start;
      const shoulder = Math.abs((2 * column + 1) / width - 1);
      const crown = -tile + Math.round(8 * shoulder ** 4);
      const sill = -2 + Math.round(3 * shoulder ** 3);
      const paneHeight = sill - crown - 3;
      const first = column === start;
      const last = column === end - 1;

      // The crown and sill curve across the room, independently of the floor tiles.
      if (!emissive) {
        block(c, x, crown, 1, 1, '#263740');
        block(c, x, crown + 2, 1, 1, '#43635e');
        block(c, x, sill + 1, 1, 2, '#455e59');
        block(c, x, sill + 3, 1, 1, '#293738');
      }
      block(c, x, crown + 1, 1, 1, emissive ? '#89dbc6b0' : '#8baea0');
      block(c, x, sill, 1, 1, emissive ? '#73cfa79c' : '#91b9a6');
      if (first || last) {
        block(c, x, crown + 2, 1, paneHeight + 1, first ? '#6e8d85' : '#344c4d');
        if (first && !emissive) block(c, x, sill + 1, 1, 1, '#b9b18b');
        continue;
      }

      block(c, x, crown + 3, 1, paneHeight, emissive ? '#51cfa79c' : '#386d657c');
      block(c, x, crown + 3, 1, 2, emissive ? '#95ebcd4d' : '#75a69b55');
      block(c, x, sill - 2, 1, 2, emissive ? '#a4e8bd47' : '#77aa8540');
      const reflection = inset - (pane % 2 === 0 ? 3 : 5);
      if (reflection >= 0 && reflection < 9) {
        const y = crown + 4 + Math.floor(reflection / 2);
        if (y < sill) block(c, x, y, 1, 1, '#c2e6d3a5');
        if (y + 3 < sill) block(c, x, y + 3, 1, 1, '#8dbfb275');
      }
      if (inset === end - start - 4 && paneHeight >= 8) block(c, x, sill - 4, 1, 2, '#9ec9b67a');
    }
  }
}

export function paintGreenhouseGlass(
  c: Surface,
  room: Room,
  hatchColumn?: number,
  emissive = false,
): void {
  const width = room.width * tile;
  if (hatchColumn === undefined) {
    paintGreenhouseCanopy(c, 0, width, emissive);
  } else {
    const hatch = hatchColumn * tile;
    paintGreenhouseCanopy(c, 0, hatch, emissive);
    paintGreenhouseCanopy(c, hatch + tile, width - hatch - tile, emissive);
  }
  if (emissive) return;
  for (const x of railCenters(room)) {
    block(c, x - 6, -2, 12, 3, '#283d3a');
    block(c, x - 5, -2, 10, 1, '#637b66');
  }
}

export function paintStarterRoomLights(
  c: Surface,
  room: Room,
  ceiling: boolean,
  bridge: boolean,
  time: number,
  reducedEffects: boolean,
): void {
  const width = room.width * tile;
  if (ceiling && room.id === 'main-corridor') {
    for (let x = 16; x < width - 8; x += 34) {
      const y = x % 4 === 0 ? 2 : room.height * tile - 5;
      block(c, x - 1, y - 1, 10, 4, '#d7a46d35');
      block(c, x, y, 8, 2, '#c4a578');
      block(c, x + 1, y, 6, 1, '#f2d9a7');
    }
  }
  if (ceiling && room.id === 'engine') {
    const cycle = time % 180;
    const fade = reducedEffects || cycle > 2 || time < 180 ? 1 : 0.55 + 0.45 * Math.abs(cycle - 1);
    for (const y of [52, 84, 154]) {
      block(c, 64, y - 2, 6, 5, '#252731');
      c.save();
      c.globalAlpha *= fade;
      block(c, 65, y - 1, 4, 2, '#c8ca98');
      block(c, 66, y - 1, 2, 1, '#f0dfb2');
      c.restore();
    }
  }
  if (ceiling && room.id === 'kitchen') {
    for (const x of railCenters(room)) {
      block(c, x - 7, -1, 14, 4, '#7becce35');
      block(c, x - 5, -1, 10, 1, '#78b490');
      block(c, x - 4, -1, 8, 1, '#d6f2c2');
    }
  }
  if (bridge && room.id === 'cockpit') {
    for (let row = 1; row < room.height - 1; row++) {
      const x = roundedBowFloorWidth(room, row) * tile - 5;
      const y = row * tile + 3;
      const phase = reducedEffects ? 0 : Math.floor(time * 2);
      block(c, x - 1, y - 1, 5, 4, '#8bb8c436');
      block(c, x, y, 3, 2, (row + phase) % 7 === 0 ? brass : mint);
      block(c, x + 1, y, 1, 1, '#eef2ce');
    }
  }
}

export function paintStarterFixtureLights(
  c: Surface,
  fixture: Fixture,
  power: { bed: boolean; bridge: boolean; terminal: boolean; ceiling: boolean },
  time: number,
  available: boolean,
  planted: boolean,
  reducedEffects: boolean,
  greenhouseLevel = 1,
): void {
  const height = fixture.height * tile;
  if (fixture.id === 'garden') {
    const count = Math.min(6, equipmentBatch(greenhouseLevel));
    for (let index = 0; index < count; index++) {
      plant(c, index % 2 === 0 ? 6 : 17, [5, 20, 34][Math.floor(index / 2)] ?? 5, planted);
    }
  }
  if (fixture.id === 'bed' && power.bed) {
    block(c, 2, 3, 5, 3, '#dda373');
    block(c, 3, 3, 3, 1, '#f5deab');
  }
  if (fixture.id === 'foodCultivator' && power.ceiling) {
    block(c, 4, 5, 2, 1, mint);
    block(c, 10, 5, 2, 1, mint);
  }
  if ((fixture.id === 'desk' || fixture.id === 'constructionPc') && available && power.terminal) {
    const y = fixture.id === 'constructionPc' ? 24 : 4;
    block(c, 13, y, 13, 4, '#327378');
    block(c, 14, y + 1, 7, 1, mint);
    block(c, 14, y + 3, 4, 1, '#6aa9a0');
  }
  if (fixture.id !== 'console' || !power.bridge) return;
  const phase = reducedEffects ? 0 : Math.floor(time * 3);
  for (let y = 2, screen = 0; y + 14 < height; y += 18, screen++) {
    block(c, 2, y + 3, 12, 9, screen % 2 === 0 ? '#306361' : '#2c535f');
    for (let i = 0; i < 10; i++) {
      block(c, 3 + i, y + 8 - ((i * 2 + phase + screen) % 4), 1, 1, mint);
    }
    block(c, 3, y + 10, 3, 1, '#6aa9a0');
    block(c, 4, y + 12, 2, 1, (screen + phase) % 3 === 0 ? red : brass);
    block(c, 7, y + 12, 2, 1, mint);
    block(c, 10, y + 12, 2, 1, blue);
  }
}

export function paintStarterSleeping(c: Surface, art: EquipmentArt): void {
  const cel = art['celCrew:8'];
  if (celEnabled(art) && cel) {
    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(cel, 0, 0, cel.width, cel.height * 0.34, 9, 1, 13, 12);
    c.restore();
    return;
  }
  const image = art.callumIdle;
  if (image) c.drawImage(image, 24, 0, 24, 12, 9, 4, 14, 8);
}

export function paintSleepingEllie(c: Surface, art: EquipmentArt): void {
  const image = art.ellieIdle;
  if (!image) return;
  // Her bunk runs left to right, with the pillow at the left end.
  c.save();
  c.translate(8, 8);
  c.rotate(-Math.PI / 2);
  c.drawImage(image, 29, 12, 14, 17, -4, -5, 8, 10);
  c.restore();
}

export function paintEllieSleepMarks(c: Surface, time: number, reduced: boolean): void {
  c.save();
  const opacity = c.globalAlpha;
  for (const offset of [0.12, 0.46, 0.8]) {
    const rise = reduced ? offset : (time * 0.48 + offset) % 1;
    const size = rise < 0.53 ? 3 : 5;
    const x = 9 + Math.floor(rise * 8);
    const y = 1 - Math.floor(rise * 18);
    c.globalAlpha = opacity * (reduced ? 0.75 : Math.min(0.78, (1 - rise) * 3));
    block(c, x, y, size, 1, '#d8f0eb');
    block(c, x, y + size - 1, size, 1, '#d8f0eb');
    for (let step = 1; step < size - 1; step++)
      block(c, x + size - step - 1, y + step, 1, 1, '#d8f0eb');
  }
  c.restore();
}

export function paintStarterSeated(c: Surface, art: EquipmentArt): void {
  const cel = art['celCrew:4'];
  if (celEnabled(art) && cel) {
    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(cel, 0, 0, cel.width, cel.height * 0.76, -1, -5, 15, 25);
    c.strokeStyle = '#17171d';
    c.lineWidth = 6;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(8, 17);
    c.lineTo(15, 18);
    c.lineTo(17, 25);
    c.stroke();
    c.strokeStyle = '#42414a';
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = '#79553d';
    c.fillRect(14, 23, 6, 3);
    c.restore();
    return;
  }
  const image = art.callumIdle;
  if (!image) return;
  // Rest the hips on the cushion and bend the legs toward the console.
  c.drawImage(image, 5, directionRow('east') * 32 + 3, 14, 19, 1, 3, 13, 17);
  block(c, 7, 18, 7, 5, '#39383e');
  block(c, 12, 20, 4, 3, '#8c6751');
  const seat = art.pilotSeat;
  if (seat) {
    // The near edge of the compact chair covers the bottom of the legs.
    c.drawImage(seat, 10, 23, 20, 11, 5, 22, 13, 10);
  }
}

export function paintStarterProbeHatch(c: Surface, fixture: Fixture): void {
  const width = fixture.width * tile;
  const height = fixture.height * tile;
  block(c, 8, 9, width - 16, height - 18, '#111925');
  block(c, 9, 9, width - 18, 1, '#546176');
  block(c, width - 9, 10, 1, height - 20, '#48526c');
  block(c, width / 2 - 5, 4, 10, 2, '#564235');
  block(c, width / 2 - 4, 4, 8, 1, '#e6b473');
}

function paintProbeBody(c: Surface): void {
  block(c, -4, -8, 8, 16, '#182231');
  block(c, -3, -7, 6, 14, '#a9ada9');
  block(c, -5, -5, 10, 10, '#87969c');
  block(c, -7, -1, 3, 7, '#686781');
  block(c, 4, -1, 3, 7, '#686781');
  block(c, -4, -4, 8, 6, '#32636f');
  block(c, -3, -3, 6, 1, '#b5d5c6');
  block(c, -3, 5, 6, 1, '#ded0a9');
}

export function paintStarterProbe(c: Surface, time: number, reducedEffects: boolean): void {
  paintProbeBody(c);
  block(c, -1, 4, 2, 1, reducedEffects || Math.floor(time * 4) % 2 === 0 ? mint : brass);
}
