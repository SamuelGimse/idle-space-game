import {
  celSprite,
} from './celArt.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  block,
  generator,
  halo,
  layer,
  type Surface,
} from './pixels.ts';

const ink = '#0c090f';
const iron = ['#32272c', '#68524a', '#967760', '#4e3a35', '#291f25'] as const;
const copper = ['#58251f', '#ac502a', '#e2904b', '#8a3d24', '#401e1d'] as const;
const soot = ['#19151c', '#373037', '#695958', '#2b242b', '#141115'] as const;

function sleeve(
  c: Surface,
  x: number,
  y: number,
  width: number,
  height: number,
  metal: readonly [string, string, string, string, string],
) {
  const [shadow, face, edge, side, lower] = metal;
  block(c, x, y + 1, width, height - 2, ink);
  block(c, x + 1, y, width - 2, height, ink);
  block(c, x + 1, y + 1, width - 2, height - 2, shadow);
  block(c, x + 1, y + 2, width - 2, height - 5, side);
  block(c, x + 1, y + 3, width - 2, Math.ceil(height * 0.45), face);
  block(c, x + 1, y + 2, width - 2, 1, edge);
  block(c, x + 1, y + height - 3, width - 2, 2, lower);
}

function stud(c: Surface, x: number, y: number) {
  block(c, x, y, 1, 2, '#b68257');
  block(c, x, y, 1, 1, '#29191b');
}

function arm(c: Surface, x: number) {
  block(c, x - 8, 6, 16, 24, ink);
  block(c, x - 6, 8, 12, 19, '#45313a');
  block(c, x - 4, 8, 2, 20, '#89705c');
  block(c, x - 1, 9, 4, 21, '#211c24');
  block(c, x + 3, 8, 1, 22, '#ab602f');
  sleeve(c, x - 9, 5, 18, 9, iron);
  sleeve(c, x - 8, 14, 16, 8, soot);
  sleeve(c, x - 10, 20, 20, 10, copper);
  for (const dx of [-6, 5]) stud(c, x + dx, 8);
}

// Only the attachment hardware is mirrored. The solar cells always catch light from above.
function mount(c: Surface, lower: boolean) {
  c.save();
  c.translate(0, lower ? 88 : -8);
  c.scale(1, lower ? 1 : -1);
  for (const y of [12, 17]) {
    block(c, 35, y, 92, 5, ink);
    block(c, 35, y + 1, 92, 2, '#58322b');
    block(c, 35, y + 1, 92, 1, '#b16939');
  }
  arm(c, 35);
  arm(c, 127);
  for (const x of [54, 106]) {
    sleeve(c, x, 10, 5, 13, iron);
    block(c, x + 1, 14, 3, 4, '#31252b');
  }
  sleeve(c, 64, 8, 34, 16, soot);
  sleeve(c, 66, 9, 12, 13, iron);
  block(c, 69, 12, 6, 6, '#211a21');
  block(c, 70, 13, 4, 3, '#34685b');
  block(c, 71, 13, 2, 1, '#84d5a5');
  for (const x of [81, 84, 87]) {
    block(c, x, 13, 2, 6, ink);
    block(c, x, 13, 2, 1, '#8a6651');
  }
  block(c, 92, 14, 2, 2, '#cf652c');
  c.restore();
}

function collector(c: Surface, x: number, y: number, random: () => number) {
  block(c, x, y, 32, 32, '#593729');
  block(c, x + 1, y + 1, 30, 30, '#27334a');
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      const left = x + 2 + column * 7;
      const top = y + 2 + row * 7;
      const blue = random();
      const color = blue < 0.25 ? '#101628' : blue < 0.75 ? '#111b30' : '#162038';
      block(c, left, top, 6, 6, color);
      block(c, left, top + 1, 6, 1, '#1b264050');
      block(c, left - 1, top - 1, 1, 1, '#695340');
      if (row + column === 2 && x % 96 === 0) {
        for (let i = 0; i < 6; i++) block(c, left + i, top + 5 - i, 1, 2, '#819ab417');
      }
    }
  }
  block(c, x + 1, y + 1, 30, 1, '#11111d');
  block(c, x + 1, y + 1, 1, 30, '#13111a');
  block(c, x, y, 32, 1, '#b16837');
  block(c, x, y, 1, 32, '#8b4929');
  for (const i of [0, 29]) {
    for (const j of [0, 29]) {
      block(c, x + i, y + j, 3, 3, '#79432c');
      block(c, x + i, y + j, 3, 1, '#c58243');
      block(c, x + i + 1, y + j + 1, 1, 1, ink);
    }
  }
}

function arrayWing(c: Surface, lower: boolean) {
  const y = lower ? 114 : -68;
  const random = generator(lower ? 239 : 829);
  mount(c, lower);
  block(c, -2, y - 1, 164, 36, ink);
  block(c, 0, y, 161, 34, '#402829');
  for (let x = 0; x < 160; x += 32) collector(c, x, y, random);
  block(c, 160, y, 1, 32, '#aa693c');
  block(c, 0, y + 32, 161, 1, '#7e4329');
  for (const x of [12, 73, 138]) {
    block(c, x, y, 9, 1, '#da9857');
    block(c, x, y + 32, 9, 1, '#b26639');
  }
  // Two scorched cells and a small field repair break the repeating pattern.
  const patch = lower ? 106 : 16;
  block(c, patch, y + 16, 6, 6, '#0d0e1a');
  block(c, patch + 1, y + 18, 2, 1, '#333044');
  block(c, patch + 3, y + 17, 1, 1, '#3f3544');
  const clip = lower ? 29 : 125;
  sleeve(c, clip, y + 27, 7, 7, iron);
  stud(c, clip + 3, y + 29);
}

function nacelle(c: Surface, y: number, patched: boolean) {
  sleeve(c, -27, y - 10, 20, 21, soot);
  for (const x of [-21, -18]) sleeve(c, x, y - 9, 4, 19, iron);
  sleeve(c, -44, y - 9, 24, 19, soot);
  sleeve(c, -40, y - 10, 6, 21, iron);
  block(c, -39, y - 7, 1, 9, '#d59255');
  block(c, -37, y, 2, 2, '#322626');
  sleeve(c, -36, y - 12, 16, 25, copper);
  sleeve(c, -31, y - 13, 10, 27, soot);
  block(c, -35, y - 8, 2, 6, '#d76a2b');
  block(c, -34, y - 10, 3, 1, '#fac078');
  for (let k = 0; k < 3; k++) {
    block(c, -29, y - 7 + k * 3, 6, 1, ink);
    block(c, -29, y - 6 + k * 3, 6, 1, '#483942');
  }
  const top = patched ? y - 5 : y - 9;
  sleeve(c, -33, top, 11, 10, iron);
  stud(c, -31, top + 2);
  stud(c, -25, top + 6);
  block(c, -28, top + 3, 3, 1, '#c3976d');
  block(c, -31, top + 5, 2, 2, '#66413a');
  block(c, -32, top + 5, 2, 1, '#b97040');
  block(c, -35, y + 4, 2, 2, '#4d2121');
  block(c, -34, y + 3, 1, 1, '#f2ac61');
  block(c, -29, y + 8, 5, 1, '#764729');
  block(c, -29, y + 8, 2, 1, '#ffaf4e');
  sleeve(c, -46, y - 8, 7, 17, soot);
  block(c, -45, y - 6, 3, 13, '#a23a1d');
  block(c, -45, y - 5, 2, 11, '#ff9c30');
  for (const offset of [-4, 0, 4]) block(c, -46, y + offset, 6, 1, '#592822');
}

export function createSternHardware(withWings = true) {
  const art = layer(253, 234);
  art.translate(82, 77);
  if (withWings) {
    arrayWing(art, false);
    arrayWing(art, true);
  }
  block(art, -33, 20, 10, 40, ink);
  for (const x of [-32, -28]) {
    block(art, x, 20, 3, 40, '#632e20');
    block(art, x + 1, 20, 1, 40, '#b86132');
  }
  sleeve(art, -35, 36, 13, 8, soot);
  sleeve(art, -24, 35, 16, 10, iron);
  nacelle(art, 20, true);
  nacelle(art, 60, false);
  return art.canvas;
}

function plume(c: Surface, y: number, time: number) {
  const frame = Math.floor(time * 12);
  const wave = Math.sin(frame * 1.72) + Math.sin(frame * 0.64);
  const length = 20 + Math.round(wave * 2);
  halo(c, -46, y, 21, '#fe540d', 0.28 + wave * 0.026);
  for (let row = -5; row <= 5; row++) {
    const d = Math.abs(row);
    const jitter = Math.round(Math.sin(frame * 0.89 + row * 8) * 1.6);
    const width = Math.max(1, length - 4 * d + jitter);
    block(c, -45 - width, y + row, width + 1, 1, '#c3391438');
    block(c, -43 - width, y + row, width, 1, '#ff711957');
    if (d < 5)
      block(c, -44 - Math.ceil(width * 0.65), y + row, Math.ceil(width * 0.65), 1, '#ff932b');
    if (d < 4)
      block(c, -44 - Math.ceil(width * 0.4), y + row, Math.ceil(width * 0.4), 1, '#ffe175');
    if (d < 3) block(c, -48, y + row, 4, 1, '#ffface');
  }
  for (let i = 0; i < 4; i++) {
    const age = (time * 1.9 + i * 0.47) % 1;
    const spread = Math.sin(i * 9 + Math.floor(time * 1.9 + i * 0.47));
    block(
      c,
      -50 - age * 29,
      y + spread * (age * 7 + 2),
      age < 0.7 ? 2 : 1,
      1,
      age < 0.56 ? '#ffc6688a' : '#f174402d',
    );
  }
}

let stern: HTMLCanvasElement | undefined;
let modularStern: HTMLCanvasElement | undefined;
let solarWing: HTMLCanvasElement | undefined;

export function drawStern(
  c: Surface,
  time: number,
  solarEnabled = true,
  thrust: { x: number; y: number } = { x: 0, y: 0 },
  modular = false,
  compact = false,
  art?: EquipmentArt,
): void {
  if (art && celSprite(c, art, 'celStructure:6', -47, 6, 40, 68)) {
    // Keep the same nozzle and thrust origins as the original physical hull.
  } else if (modular) {
    modularStern ??= createSternHardware(false);
    c.drawImage(modularStern, -82, -77);
  } else {
    stern ??= createSternHardware();
    c.drawImage(stern, -82, -77);
    if (!solarEnabled) {
      for (const y of [-68, 114]) block(c, 1, y + 1, 158, 31, '#09091288');
    }
    for (const y of [-22, 100]) block(c, 71, y, 2, 2, solarEnabled ? '#84d5a5' : '#b85e46');
  }
  if (thrust.x > 0.01) {
    plume(c, 20, time);
    plume(c, 60, time + 2.27);
  } else {
    // Dark nozzle when coasting, stationary or using maneuvering thrusters.
    for (const y of [20, 60]) block(c, -45, y - 5, 2, 11, '#372221');
  }
  if (!compact && thrust.x < -0.01) {
    c.save();
    c.translate(0, 40);
    c.rotate(Math.PI);
    plume(c, 0, time);
    c.restore();
  }
  if (Math.abs(thrust.y) > 0.01) {
    c.save();
    c.translate(12, 40);
    c.rotate(thrust.y > 0 ? Math.PI / 2 : -Math.PI / 2);
    plume(c, 0, time + 1.5);
    c.restore();
  }
}

export function drawReverseThruster(
  c: Surface,
  x: number,
  y: number,
  thrust: number,
  time: number,
  reducedEffects: boolean,
): void {
  const firing = thrust > 0.01;
  const strength = Math.min(1, thrust / 32);
  sleeve(c, x, y - 3, 13, 8, soot);
  sleeve(c, x + 4, y - 1, 10, 6, iron);
  block(c, x + 12, y, 3, 4, firing ? '#8cd8d9' : '#363749');
  if (!firing) return;
  const width = 9 + strength * 9;
  for (let row = -2; row <= 2; row++) {
    const length = width - Math.abs(row) * 3;
    block(c, x + 15, y + 2 + row, length, 1, '#5facc37b');
    block(c, x + 15, y + 2 + row, length * 0.55, 1, '#a5e2dd');
  }
  if (reducedEffects) return;
  for (let index = 0; index < 4; index++) {
    const age = (time * 2.5 + index / 4) % 1;
    block(c, x + 16 + width * age * 1.8, y + 2 + Math.sin(index * 19) * age * 5, 2, 1, '#8ecbe8a1');
  }
}

export function drawSingleSolar(
  c: Surface,
  x: number,
  y: number,
  enabled: boolean,
  art?: EquipmentArt,
): void {
  if (art && celSprite(c, art, 'celStructure:7', x, y + 24, 160, 38)) {
    if (!enabled) block(c, x, y + 24, 160, 38, '#09091288');
    return;
  }
  if (!solarWing) {
    const canvas = layer(164, 64);
    canvas.translate(2, -88);
    arrayWing(canvas, true);
    solarWing = canvas.canvas;
  }
  c.drawImage(solarWing, x - 2, y);
  if (!enabled) block(c, x + 1, y + 27, 158, 31, '#09091288');
}
