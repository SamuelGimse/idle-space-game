import {
  block,
  type Surface,
} from './pixels.ts';

export function paintAlienBench(c: Surface): void {
  block(c, 1, 4, 46, 27, '#111923');
  block(c, 2, 5, 44, 24, '#3b4149');
  block(c, 3, 26, 42, 3, '#232a32');
  block(c, 4, 4, 40, 2, '#a48360');
  block(c, 4, 7, 20, 18, '#719c9e');
  block(c, 5, 8, 18, 16, '#1e3b43');
  block(c, 7, 10, 14, 12, '#2c5559');
  block(c, 8, 10, 2, 10, '#82a5a0');
  block(c, 13, 11, 5, 2, '#a3dbab');
  block(c, 11, 13, 9, 5, '#6dbda0');
  block(c, 13, 18, 4, 3, '#c0db9f');
  block(c, 15, 13, 2, 3, '#d1e0b3');
  block(c, 12, 16, 2, 2, '#375e68');
  block(c, 3, 7, 2, 18, '#bb8f66');
  block(c, 23, 7, 2, 18, '#8c6d55');
  block(c, 27, 7, 16, 10, '#101c29');
  block(c, 28, 8, 14, 8, '#254b57');
  block(c, 29, 10, 5, 1, '#8dcbc2');
  block(c, 29, 12, 10, 1, '#588d93');
  block(c, 36, 9, 4, 4, '#84b5a6');
  block(c, 27, 20, 17, 3, '#c4b6a1');
  block(c, 28, 23, 15, 3, '#6b5e58');
  block(c, 28, 18, 3, 2, '#77858a');
  block(c, 33, 16, 3, 5, '#252c34');
  block(c, 35, 16, 5, 2, '#8f9fa0');
  block(c, 38, 15, 3, 2, '#c5c0ac');
  block(c, 35, 19, 5, 1, '#303c44');
  for (const x of [7, 12, 17]) {
    block(c, x, 26, 3, 2, '#7fc8b2');
    block(c, x, 25, 3, 1, '#152c33');
  }
  block(c, 3, 30, 7, 2, '#171b24');
  block(c, 37, 30, 7, 2, '#171b24');
}

export function paintAlienConsole(c: Surface, progress: number, active: number): void {
  block(c, 0, 0, 256, 112, '#111b23');
  for (let x = 0; x < 256; x += 16) block(c, x, 0, 1, 112, '#22303a');
  for (let y = 0; y < 112; y += 16) block(c, 0, y, 256, 1, '#22303a');
  block(c, 4, 4, 248, 3, '#4d5157');
  block(c, 8, 6, 240, 1, '#ad835e');
  block(c, 7, 102, 242, 6, '#19222a');
  block(c, 9, 103, 238, 1, '#665849');
  c.save();
  c.translate(45, 10);
  c.scale(3, 3);
  paintAlienBench(c);
  c.restore();
  for (const x of [12, 219]) {
    block(c, x, 16, 24, 76, '#3c4148');
    block(c, x + 2, 18, 20, 72, '#182730');
    for (const y of [21, 44, 67]) {
      block(c, x + 5, y, 14, 19, '#5d838a');
      block(c, x + 7, y + 2, 10, 14, '#284f52');
      block(c, x + 9, y + 6, 6, 8, '#91bb99');
      block(c, x + 4, y - 1, 16, 3, '#b59068');
      block(c, x + 4, y + 18, 16, 2, '#77756b');
    }
  }
  block(c, 191, 20, 20, 2, '#b28665');
  block(c, 209, 20, 2, 65, '#826650');
  block(c, 194, 82, 17, 2, '#a18162');
  block(c, 130, 54, 43, 3, '#132831');
  block(c, 131, 55, Math.floor(41 * progress), 1, '#95d3bd');
  block(c, 195, 29, 8, 5, active > 0 ? '#9cca9e' : '#4b6567');
  block(c, 195, 38, 8, 5, progress > 0 ? '#9cc8d6' : '#4b6567');
}
