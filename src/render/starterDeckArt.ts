import {
  type Fixture,
  type Room,
  roundedBowFloorWidth,
} from '../sim/ship.ts';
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

function paintBatteryMeter(
  c: Surface,
  label: readonly (keyof typeof batteryGlyphs)[],
  y: number,
  value: number,
  color: string,
): void {
  label.forEach((letter, index) => {
    batteryGlyphs[letter].forEach((row, offset) => {
      for (let col = 0; col < 3; col++) {
        if (row & (4 >> col)) block(c, 4 + index * 4 + col, y + offset, 1, 1, '#d8e8da');
      }
    });
  });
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

function wash(c: Surface, toilet: boolean): void {
  const height = toilet ? 16 : 32;
  plate(c, 1, 0, 14, height, '#355054', '#89aaa3');
  for (let y = 5; y < height - 3; y += 6) block(c, 3, y, 10, 1, '#486d70');
  if (toilet) {
    plate(c, 4, 2, 8, 5, '#95a9a1', '#cbc9ad');
    block(c, 4, 7, 8, 5, '#a6b6ad');
    block(c, 5, 8, 6, 3, '#52767c');
    block(c, 6, 12, 4, 2, '#889a99');
    return;
  }
  block(c, 3, 3, 10, 1, '#adc6bb');
  block(c, 9, 7, 3, 3, '#9fcbbd');
  for (const x of [5, 7, 9]) block(c, x, 11 + (x % 5), 1, 3, '#b3cfc68a');
  block(c, 6, 24, 4, 3, '#242d32');
  block(c, 7, 24, 2, 1, '#b1c7b7');
  block(c, 2, 13, 2, 8, '#9aaead');
  block(c, 2, 17, 3, 1, '#e5d4b4');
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
  const width = child ? 32 : 16;
  const height = child ? 16 : 48;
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
  block(c, 4, 4, 8, 8, '#f1dcc0');
  block(c, 3, 14, 10, 29, '#9b6554');
  block(c, 3, 14, 10, 2, '#d19d72');
  for (const y of [21, 31, 40]) block(c, 4, y, 8, 1, '#b88265');
  block(c, 4, 43, 8, 2, '#69483f');
}

function sofa(c: Surface): void {
  plate(c, 1, 1, 30, 15, '#6e4d4b', '#b28b79');
  block(c, 4, 3, 24, 4, '#8c665a');
  for (const x of [4, 17]) {
    block(c, x, 9, 11, 4, '#ba8d70');
    block(c, x, 9, 11, 1, '#deab84');
  }
  block(c, 2, 7, 3, 7, '#a07865');
  block(c, 27, 7, 3, 7, '#a07865');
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
    plant(c, 6, y - 1);
    plant(c, 17, y - 1);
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

function coffin(c: Surface, fixture: Fixture): void {
  const width = fixture.width * tile;
  const height = fixture.height * tile;
  plate(c, 1, 1, width - 2, height - 1, '#413b4f', '#9d8699');
  block(c, 7, 5, width - 15, height - 12, '#5c5268');
  block(c, 10, 9, width - 20, height - 20, '#292939');
  block(c, 12, 13, width - 24, 3, '#544b66');
  for (const y of [20, height - 22]) {
    block(c, 4, y, width - 8, 6, '#847765');
    block(c, 4, y, width - 8, 1, '#bda589');
  }
  plate(c, width / 2 - 6, height / 2 - 5, 12, 10, '#4d3150', '#a88baf');
  block(c, width / 2 - 2, height / 2 - 2, 4, 3, '#b084ad');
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

function probeFloor(c: Surface, fixture: Fixture): void {
  const width = fixture.width * tile;
  const height = fixture.height * tile;
  plate(c, 1, 1, width - 2, height - 1, '#474656', '#a499a9');
  plate(c, 5, 6, width - 10, height - 12, '#303747', '#6d7888');
  block(c, width / 2 - 1, 7, 2, height - 14, '#1c202c');
  for (const x of [5, width - 8]) {
    block(c, x, 8, 3, height - 16, '#74818e');
    block(c, x + 1, 8, 1, height - 16, '#a5a7ad');
    for (const y of [10, height - 15]) block(c, x, y, 3, 3, '#c19564');
  }
  block(c, width / 2 - 4, height / 2 - 2, 8, 4, '#544c64');
  block(c, width / 2 - 2, height / 2 - 1, 4, 1, '#a08ca8');
}

/** Compact furnishings are painted within their own tile footprints. */
export function paintStarterFixture(c: Surface, fixture: Fixture): boolean {
  switch (fixture.id) {
    case 'bath':
    case 'toilet':
      wash(c, fixture.id === 'toilet');
      break;
    case 'bed':
    case 'bunk':
      bed(c, fixture.id === 'bunk');
      break;
    case 'armchair':
      sofa(c);
      break;
    case 'nightstand':
      nightstand(c);
      break;
    case 'diningTable':
      plate(c, 2, 5, 12, 10, '#785c51', '#bd9a79');
      block(c, 5, 8, 3, 3, '#9b7c66');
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
      coffin(c, fixture);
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

export function paintStarterFloor(c: Surface, room: Room): void {
  const width = room.width * tile;
  const height = room.height * tile;
  switch (room.id) {
    case 'main-corridor':
      corridor(c, width, height);
      break;
    case 'kitchen':
      block(c, 0, 0, width, height, '#245f533d');
      for (let y = 21; y < height - 6; y += 19) plant(c, 1, y);
      break;
    case 'airlock':
      block(c, 0, 0, 2 * tile, height, '#27505b68');
      for (let y = 8; y < height - 4; y += 14) {
        block(c, tile + 5, y, 6, 1, '#719d9a');
        block(c, tile + 6, y + 1, 4, 1, '#719d9a');
        block(c, tile + 7, y + 2, 2, 1, '#719d9a');
      }
      block(c, 2 * tile - 1, 0, 1, height, '#6f537c');
      break;
  }
}

export function paintGreenhouseGlass(c: Surface, room: Room): void {
  const width = room.width * tile;
  for (let x = 0; x < width; x += tile) {
    c.clearRect(x + 2, -12, 12, 8);
    block(c, x + 2, -12, 12, 8, '#468982a0');
    block(c, x + 2, -13, 12, 1, '#9acdc0');
    block(c, x + 2, -4, 12, 1, '#6ea49d');
    block(c, x + 3, -11, 2, 1, '#c0e4d1');
    block(c, x + 4, -10, 2, 1, '#aad9ca');
    block(c, x + 5, -9, 2, 1, '#82bdb2');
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
  if (ceiling && room.id === 'kitchen') {
    for (let x = 5; x < width - 5; x += tile) {
      block(c, x - 2, -2, 10, 4, '#7becce3c');
      block(c, x, -1, 6, 1, '#d6f2c2');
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
  power: { bed: boolean; bridge: boolean; terminal: boolean; coffin: boolean; ceiling: boolean },
  time: number,
  available: boolean,
  planted: boolean,
  reducedEffects: boolean,
): void {
  const height = fixture.height * tile;
  if (fixture.id === 'garden' && planted) {
    for (const y of [5, 20, 34]) plant(c, 7, y, true);
  }
  if (fixture.id === 'bed' && power.bed) {
    block(c, 2, 3, 5, 3, '#dda373');
    block(c, 3, 3, 3, 1, '#f5deab');
  }
  if (fixture.id === 'coffin' && power.coffin) {
    block(c, (fixture.width * tile) / 2 - 3, height / 2 - 2, 6, 3, '#bc90b2');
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

export function paintStarterSleeping(c: Surface, art: EquipmentArt, child: boolean): void {
  const image = child ? art.ellieIdle : art.callumIdle;
  if (!image) return;
  c.drawImage(image, 24, child ? 12 : 0, 24, 12, 1, child ? 1 : 2, child ? 13 : 14, 8);
}

export function paintStarterSeated(c: Surface, art: EquipmentArt): void {
  const image = art.callumIdle;
  if (!image) return;
  c.drawImage(image, 0, directionRow('east') * 32, 24, 22, 0, -1, 15, 15);
  block(c, 7, 12, 6, 4, '#39383e');
  block(c, 11, 14, 4, 2, '#8c6751');
}

export function paintStarterProbeHatch(c: Surface, fixture: Fixture): void {
  const width = fixture.width * tile;
  const height = fixture.height * tile;
  block(c, 8, 9, width - 16, height - 18, '#121b29');
  block(c, 9, 10, width - 18, 1, '#776687');
  block(c, width - 10, 11, 1, height - 21, '#48445d');
  for (const y of [12, height - 14]) {
    block(c, 6, y, 3, 2, brass);
    block(c, width - 9, y, 3, 2, brass);
  }
}

export function paintStarterProbe(c: Surface, time: number, reducedEffects: boolean): void {
  block(c, -8, -4, 16, 9, '#272938');
  block(c, -5, -6, 10, 13, '#857281');
  block(c, -4, -5, 8, 11, '#ad9c92');
  block(c, -7, -2, 3, 5, '#66566b');
  block(c, 4, -2, 3, 5, '#66566b');
  block(c, -3, -3, 6, 5, '#3e5363');
  block(c, -2, -2, 4, 2, '#91c9c5');
  block(c, -1, 4, 2, 1, reducedEffects || Math.floor(time * 4) % 2 === 0 ? mint : brass);
}
