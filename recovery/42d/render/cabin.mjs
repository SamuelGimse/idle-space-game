import { block, } from '@game/render/pixels.ts';
const ink = '#130f17';
const wood = ['#44221f', '#783b28', '#ac6036', '#da9553'];
const steel = ['#282430', '#44424d', '#757073', '#baa688'];
const enamel = ['#5f514c', '#a28c77', '#d5bfa1', '#ffe3b3'];
const clay = ['#512026', '#8c3429', '#bb5132', '#eb8e49'];
function slab(c, x, y, w, h, colors) {
    block(c, x + 1, y, w - 2, h, ink);
    block(c, x, y + 1, w, h - 2, ink);
    block(c, x + 1, y + 1, w - 2, h - 2, colors[0]);
    block(c, x + 1, y + 1, w - 3, h - 3, colors[1]);
    block(c, x + 1, y + 1, w - 3, h - 4, colors[2]);
    block(c, x + 2, y + 1, w - 5, 1, colors[3]);
}
function book(c, x, y, cover) {
    block(c, x, y, 10, 4, ink);
    block(c, x + 1, y + 1, 9, 2, cover);
    block(c, x + 2, y + 2, 7, 1, '#cfac7d');
}
function keepsake(c) {
    slab(c, 3, 0, 11, 12, wood);
    block(c, 5, 2, 7, 7, '#6c7779');
    block(c, 5, 6, 7, 3, '#b89a69');
    block(c, 9, 3, 2, 2, '#ffe4a5');
    block(c, 6, 4, 2, 2, wood[1]);
    block(c, 6, 6, 2, 3, '#382533');
    block(c, 8, 6, 2, 1, '#f6da91');
    block(c, 8, 7, 2, 2, '#ce6a28');
    block(c, 5, 9, 7, 1, '#e7ba7f');
}
function nightstand(c) {
    for (const x of [3, 25]) {
        block(c, x, 27, 4, 5, ink);
        block(c, x + 1, 28, 2, 3, wood[1]);
    }
    slab(c, 2, 12, 28, 18, wood);
    for (const row of [16, 22]) {
        slab(c, 4, row, 24, 7, wood);
        block(c, 13, row + 2, 6, 3, wood[0]);
        block(c, 14, row + 2, 4, 2, '#ba6930');
        block(c, 14, row + 2, 4, 1, '#ffca72');
    }
    slab(c, 1, 5, 30, 12, wood);
    block(c, 6, 13, 5, 1, wood[1]);
    block(c, 23, 12, 6, 1, wood[3]);
    keepsake(c);
    book(c, 19, 7, '#3d8272');
    book(c, 18, 4, '#b34429');
    block(c, 19, 9, 5, 4, ink);
    block(c, 20, 10, 3, 2, enamel[2]);
    block(c, 21, 10, 1, 2, wood[1]);
    slab(c, 14, 7, 7, 8, enamel);
    block(c, 15, 8, 5, 2, '#572e26');
    block(c, 16, 8, 3, 1, ink);
}
const teal = ['#173038', '#255058', '#418784', '#91c2a0'];
const brass = ['#4a2b28', '#945632', '#bd8047', '#f4c575'];
const parsley = ['#193125', '#3c6532', '#73973e', '#c4cd66'];
const basil = ['#13262a', '#24593b', '#51874a', '#92b458'];
function leaf(c, x, y, side, shade) {
    for (let i = 0; i < 6; i++) {
        const height = Math.min(i + 1, 3, 6 - i);
        const top = y - Math.floor(i / 2);
        const column = x + side * i;
        block(c, column, top - height, 1, height + 1, shade[0]);
        block(c, column, top - height, 1, height, shade[1]);
        block(c, column, top - 1, 1, 1, shade[2]);
        if (i > 1 && i < 5)
            block(c, column, top - height, 1, 1, shade[3]);
    }
}
function garden(c) {
    slab(c, 2, 19, 12, 13, clay);
    block(c, 4, 22, 1, 6, clay[3]);
    block(c, 9, 21, 3, 8, clay[1]);
    block(c, 6, 25, 5, 3, enamel[2]);
    block(c, 7, 26, 2, 1, clay[0]);
    slab(c, 1, 17, 14, 6, clay);
    block(c, 3, 18, 9, 2, '#442627');
    for (const [x, y, side, tone] of [
        [8, 7, -1, parsley],
        [9, 5, 1, basil],
        [8, 12, 1, parsley],
        [6, 13, -1, basil],
        [7, 10, -1, parsley],
        [9, 17, 1, basil],
        [7, 19, -1, parsley],
        [9, 21, 1, parsley],
    ]) {
        if (y < 19) {
            block(c, x, y - 2, 2, 21 - y, tone[0]);
            block(c, x, y - 1, 1, 20 - y, tone[2]);
        }
        leaf(c, x, y, side, tone);
    }
    block(c, 13, 17, 1, 7, basil[2]);
    block(c, 12, 22, 3, 2, parsley[2]);
    block(c, 13, 22, 1, 3, parsley[3]);
    block(c, 0, 17, 3, 2, basil[2]);
    block(c, 1, 16, 1, 4, basil[3]);
    for (const [x, y] of [
        [3, 12],
        [12, 5],
        [10, 13],
    ]) {
        block(c, x, y, 3, 3, clay[0]);
        block(c, x, y, 2, 2, '#dd5433');
        block(c, x, y, 1, 1, '#ffb551');
    }
}
function faucet(c, x, y) {
    block(c, x - 1, y + 2, 4, 5, ink);
    block(c, x, y, 4, 4, ink);
    block(c, x, y + 1, 2, 5, steel[2]);
    block(c, x, y + 1, 3, 1, '#efe5c8');
    block(c, x, y + 2, 1, 4, steel[3]);
    block(c, x + 2, y + 2, 1, 2, steel[3]);
}
function bath(c) {
    block(c, 0, 0, 32, 32, '#2d2930');
    for (let x = 0; x < 32; x += 8) {
        for (let y = 0; y < 32; y += 8) {
            const color = (x + y) % 16 ? '#555054' : '#4a474e';
            block(c, x, y, 7, 7, color);
            block(c, x, y, 7, 1, '#69615e');
        }
    }
    slab(c, 0, 0, 32, 5, steel);
    slab(c, 1, 2, 11, 13, steel);
    block(c, 3, 4, 7, 8, '#305056');
    for (let i = 0; i < 5; i++) {
        block(c, 3 + i, 9 - i, 2, 1, '#72a3a1');
        block(c, 5 + i, 11 - i, 1, 1, '#4f767a');
    }
    slab(c, 1, 20, 11, 10, wood);
    slab(c, 0, 14, 13, 9, enamel);
    block(c, 2, 16, 9, 4, enamel[0]);
    block(c, 3, 17, 7, 3, enamel[1]);
    block(c, 6, 18, 1, 1, steel[0]);
    faucet(c, 5, 12);
    block(c, 2, 22, 9, 2, steel[0]);
    block(c, 3, 22, 7, 1, steel[3]);
    block(c, 3, 22, 6, 8, teal[0]);
    block(c, 3, 22, 5, 7, teal[2]);
    block(c, 4, 22, 1, 6, teal[1]);
    block(c, 3, 27, 5, 1, teal[3]);
}
function teddy(c, x, y) {
    for (const ear of [x, x + 5]) {
        block(c, ear, y, 3, 3, wood[0]);
        block(c, ear + 1, y + 1, 1, 1, wood[3]);
    }
    block(c, x, y + 2, 8, 5, wood[0]);
    block(c, x + 1, y + 1, 6, 6, wood[2]);
    block(c, x + 1, y + 2, 6, 1, wood[3]);
    for (const eye of [x + 2, x + 5]) {
        block(c, eye, y + 3, 1, 1, ink);
    }
    block(c, x + 2, y + 4, 4, 2, enamel[2]);
    block(c, x + 3, y + 4, 2, 1, ink);
    block(c, x + 1, y + 7, 6, 2, clay[1]);
    block(c, x + 2, y + 7, 3, 1, '#fa7e4b');
}
function bunk(c) {
    slab(c, 2, 3, 28, 27, wood);
    slab(c, 3, 6, 26, 20, enamel);
    slab(c, 5, 4, 14, 9, enamel);
    block(c, 6, 6, 2, 3, enamel[1]);
    block(c, 8, 7, 1, 1, enamel[1]);
    block(c, 15, 7, 2, 1, enamel[3]);
    block(c, 8, 10, 8, 1, enamel[1]);
    teddy(c, 19, 4);
    block(c, 4, 13, 24, 13, teal[0]);
    for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 4; col++) {
            const x = 4 + col * 6;
            const y = 14 + row * 6;
            const patch = (row + col) % 2 === 0 ? teal : clay;
            block(c, x, y, 6, 6, patch[1]);
            block(c, x, y, 5, 5, patch[2]);
            block(c, x + 2, y + 1, 1, 3, patch[3]);
            block(c, x + 1, y + 2, 3, 1, patch[3]);
            block(c, x + 2, y + 2, 1, 1, patch[2]);
            block(c, x + 3, y + 5, 1, 1, enamel[1]);
        }
    }
    block(c, 4, 12, 24, 3, teal[1]);
    block(c, 4, 12, 24, 1, teal[3]);
    block(c, 4, 13, 24, 1, teal[2]);
    block(c, 8, 14, 1, 6, '#4c3939');
    block(c, 7, 14, 1, 4, teal[1]);
    block(c, 6, 13, 1, 5, teal[3]);
    block(c, 19, 22, 1, 4, teal[1]);
    block(c, 18, 24, 1, 2, teal[3]);
    block(c, 23, 19, 4, 4, '#daa652');
    block(c, 24, 22, 1, 1, wood[0]);
    block(c, 26, 20, 1, 1, wood[0]);
    for (const x of [1, 27]) {
        slab(c, x, 1, 4, 31, wood);
        block(c, x + 1, 5, 1, 19, wood[3]);
        block(c, x + 1, 8, 1, 2, wood[2]);
        block(c, x + 2, 16, 1, 1, wood[1]);
        block(c, x + 1, 27, 2, 2, brass[3]);
    }
    block(c, 5, 27, 22, 1, wood[3]);
    block(c, 9, 28, 4, 1, wood[1]);
    block(c, 18, 28, 5, 1, wood[1]);
}
function desk(c, width) {
    if (width === 32) {
        slab(c, 0, 0, 32, 31, steel);
        slab(c, 1, 15, 30, 8, wood);
        slab(c, 1, 23, 8, 9, steel);
        slab(c, 23, 23, 8, 9, steel);
        return;
    }
    slab(c, 0, 0, 48, 31, steel);
    block(c, 2, 2, 44, 23, '#35292a');
    block(c, 3, 3, 42, 17, '#503b34');
    for (const x of [4, 38]) {
        for (const y of [3, 7]) {
            block(c, x, y, 6, 6, '#967059');
            block(c, x, y, 5, 5, '#dfbc85');
            block(c, x + 2, y, 1, 1, clay[1]);
            block(c, x + 1, y + 2, 3, 1, '#745141');
        }
    }
    slab(c, 0, 14, 48, 9, wood);
    for (const x of [1, 37]) {
        slab(c, x, 22, 10, 10, steel);
        block(c, x + 2, 24, 6, 5, steel[0]);
        block(c, x + 3, 25, 4, 1, steel[3]);
        block(c, x + 3, 29, 4, 1, steel[2]);
    }
    book(c, 1, 15, '#70332d');
    book(c, 2, 12, '#33756e');
    slab(c, 37, 11, 10, 8, clay);
    block(c, 38, 14, 8, 1, clay[0]);
    block(c, 41, 13, 2, 3, brass[3]);
    block(c, 40, 10, 4, 1, steel[3]);
}
function tools(c) {
    slab(c, 0, 0, 16, 31, wood);
    block(c, 2, 2, 12, 24, '#382326');
    for (let y = 3; y < 24; y += 3) {
        for (let x = 3; x < 14; x += 3)
            block(c, x, y, 1, 1, '#775040');
    }
    for (const x of [3, 10]) {
        block(c, x + 1, 4, 2, 12, steel[2]);
        block(c, x + 1, 5, 1, 9, enamel[2]);
    }
    block(c, 3, 5, 4, 2, steel[3]);
    for (const x of [3, 6])
        block(c, x, 3, 1, 3, enamel[2]);
    block(c, 3, 14, 4, 3, steel[2]);
    block(c, 4, 15, 2, 1, steel[0]);
    block(c, 9, 4, 5, 3, steel[2]);
    block(c, 9, 4, 5, 1, steel[3]);
    block(c, 11, 8, 2, 7, wood[3]);
    block(c, 11, 12, 2, 4, clay[2]);
    slab(c, 0, 19, 16, 5, wood);
    slab(c, 2, 17, 6, 5, steel);
    block(c, 10, 17, 3, 4, brass[2]);
    block(c, 10, 17, 3, 1, brass[3]);
    slab(c, 2, 24, 12, 6, wood);
    block(c, 6, 26, 4, 1, brass[3]);
}
function hotplate(c) {
    block(c, 19, 3, 10, 10, steel[0]);
    block(c, 20, 4, 8, 8, ink);
    for (const y of [4, 10])
        block(c, 22, y, 4, 1, clay[2]);
    for (const x of [21, 26])
        block(c, x, 5, 1, 5, clay[2]);
    block(c, 23, 6, 2, 3, clay[1]);
    block(c, 27, 11, 1, 1, clay[3]);
}
function choppingBoard(c) {
    slab(c, 15, 12, 16, 10, wood);
    block(c, 17, 14, 11, 5, wood[3]);
    block(c, 17, 14, 4, 4, '#a83720');
    block(c, 18, 13, 2, 2, parsley[2]);
    block(c, 18, 15, 2, 1, '#ffab57');
    for (const x of [21, 23]) {
        block(c, x, 16, 1, 3, clay[2]);
        block(c, x, 17, 1, 1, enamel[3]);
    }
    block(c, 25, 14, 2, 4, steel[1]);
    block(c, 26, 14, 1, 4, '#efe1c7');
    block(c, 25, 18, 1, 3, wood[0]);
}
function sink(c) {
    slab(c, 1, 17, 30, 15, steel);
    for (const x of [2, 16]) {
        slab(c, x, 21, 14, 10, steel);
        block(c, x + 3, 23, 7, 1, steel[0]);
        block(c, x + 3, 22, 7, 1, steel[3]);
    }
    slab(c, 0, 0, 32, 22, enamel);
    slab(c, 2, 5, 14, 11, steel);
    block(c, 4, 7, 10, 6, '#47514f');
    block(c, 5, 8, 8, 5, '#747e72');
    block(c, 8, 10, 2, 2, steel[0]);
    block(c, 11, 9, 1, 3, '#a6b9a8');
    faucet(c, 7, 2);
    block(c, 5, 18, 7, 10, teal[1]);
    block(c, 5, 18, 6, 9, teal[2]);
    block(c, 8, 18, 1, 8, teal[1]);
    block(c, 5, 18, 6, 1, teal[3]);
    block(c, 5, 25, 6, 1, enamel[2]);
    hotplate(c);
    choppingBoard(c);
}
export function paintCabin(c, id, width = 48) {
    switch (id) {
        case 'garden':
            garden(c);
            break;
        case 'bath':
            bath(c);
            break;
        case 'nightstand':
            nightstand(c);
            break;
        case 'desk':
            desk(c, width);
            break;
        case 'constructionPc':
            slab(c, 0, 4, 16, 28, steel);
            slab(c, 1, 1, 14, 18, brass);
            block(c, 3, 3, 10, 12, '#271d1c');
            block(c, 4, 5, 8, 1, '#e4b46d');
            block(c, 4, 6, 1, 7, '#e4b46d');
            block(c, 11, 6, 1, 7, '#e4b46d');
            block(c, 4, 12, 8, 1, '#e4b46d');
            block(c, 7, 8, 2, 4, '#9a7954');
            slab(c, 2, 20, 12, 6, wood);
            block(c, 3, 29, 10, 1, '#c9a56b');
            break;
        case 'tools':
            tools(c);
            break;
        case 'bunk':
            bunk(c);
            break;
        case 'sink':
            sink(c);
            break;
    }
}
