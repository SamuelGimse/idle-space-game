// Templates use local floor coordinates; placement is independent of the template.
export const roomTemplates = {
    engine: {
        width: 5,
        height: 5,
        fixtures: [
            { id: 'reactor', x: 1, y: 1, width: 3, height: 3 },
        ],
        stations: [
            {
                id: 'reactor',
                name: 'Drive reactor',
                action: 'Check reactor',
                result: 'Reading the gauges',
                x: 2,
                y: 4,
                facing: 'north',
            },
        ],
    },
    smelter: {
        width: 5,
        height: 5,
        fixtures: [
            { id: 'furnace', x: 1, y: 1, width: 3, height: 3 },
        ],
        stations: [
            {
                id: 'furnace',
                name: 'Smelter',
                action: 'Check furnace',
                result: 'Inspecting the furnace',
                x: 2,
                y: 4,
                facing: 'north',
            },
        ],
    },
    storage: {
        width: 7,
        height: 5,
        fixtures: [
            { id: 'coffin', x: 1, y: 1, width: 5, height: 3 },
        ],
        stations: [
            {
                id: 'coffin',
                name: 'Black Hole Storage Coffin',
                action: 'Inspect storage',
                result: 'Checking the hold',
                x: 3,
                y: 4,
                facing: 'north',
            },
        ],
    },
    workshop: {
        width: 6,
        height: 5,
        fixtures: [
            { id: 'desk', x: 2, y: 1, width: 2, height: 2 },
            { id: 'constructionPc', x: 4, y: 1, width: 1, height: 2 },
            { id: 'tools', x: 1, y: 1, width: 1, height: 2 },
        ],
        stations: [
            {
                id: 'desk',
                name: 'Work PC',
                action: 'Use computer',
                result: 'Checking systems',
                x: 3,
                y: 3,
                facing: 'north',
            },
            {
                id: 'constructionPc',
                name: 'Construction PC',
                action: 'Inspect construction terminal',
                result: 'Checking blueprints',
                x: 4,
                y: 3,
                facing: 'north',
            },
            {
                id: 'tools',
                name: 'Tool rack',
                action: 'Sort tools',
                result: 'Sorting tools',
                x: 1,
                y: 3,
                facing: 'north',
            },
        ],
    },
    cockpit: {
        width: 7,
        height: 5,
        fixtures: [
            { id: 'console', x: 6, y: 1, width: 1, height: 3 },
            { id: 'pilotSeat', x: 3, y: 1, width: 2, height: 2 },
            { id: 'chest', x: 0, y: 1, width: 1, height: 1 },
            { id: 'locker', x: 6, y: 0, width: 1, height: 1 },
        ],
        stations: [
            {
                id: 'pilotSeat',
                name: 'Pilot seat',
                action: 'Take watch',
                result: 'On watch',
                x: 2,
                y: 2,
                facing: 'east',
            },
        ],
    },
    cabin: {
        width: 7,
        height: 7,
        fixtures: [
            { id: 'bed', x: 4, y: 2, width: 2, height: 3 },
            { id: 'bath', x: 0, y: 2, width: 2, height: 2 },
            { id: 'bunk', x: 0, y: 5, width: 2, height: 2 },
            { id: 'nightstand', x: 2, y: 2, width: 2, height: 2 },
            { id: 'bookshelf', x: 0, y: 0, width: 2, height: 1 },
            { id: 'television', x: 2, y: 0, width: 2, height: 1 },
            { id: 'stereo', x: 5, y: 0, width: 1, height: 1 },
            { id: 'armchair', x: 4, y: 0, width: 1, height: 1 },
        ],
        stations: [
            {
                id: 'bed',
                name: 'Bed',
                action: 'Rest',
                result: 'Resting',
                x: 3,
                y: 4,
                facing: 'east',
            },
            {
                id: 'bath',
                name: 'Washroom',
                action: 'Freshen up',
                result: 'Freshening up',
                x: 0,
                y: 4,
                facing: 'north',
            },
            {
                id: 'bunk',
                name: 'Ellie’s bunk',
                action: 'Tuck in blanket',
                result: 'Folding the blanket',
                x: 2,
                y: 6,
                facing: 'west',
            },
            {
                id: 'nightstand',
                name: 'Nightstand',
                action: 'Read',
                result: 'Reading',
                x: 2,
                y: 4,
                facing: 'north',
            },
            {
                id: 'television',
                name: 'Television',
                action: 'Watch TV',
                result: 'Watching television',
                x: 3,
                y: 1,
                facing: 'north',
            },
            {
                id: 'armchair',
                name: 'Armchair',
                action: 'Relax in the cabin',
                result: 'Relaxing by the chair',
                x: 4,
                y: 1,
                facing: 'north',
            },
            {
                id: 'bookshelf',
                name: 'Books and toys',
                action: 'Read a book',
                result: 'Browsing the books',
                x: 1,
                y: 1,
                facing: 'north',
            },
            {
                id: 'stereo',
                name: 'Stereo',
                action: 'Check the stereo',
                result: 'Checking the stereo',
                x: 6,
                y: 0,
                facing: 'west',
            },
        ],
    },
    kitchen: {
        width: 7,
        height: 6,
        fixtures: [
            { id: 'coffee', x: 4, y: 0, width: 2, height: 2 },
            { id: 'sink', x: 4, y: 2, width: 2, height: 2 },
            { id: 'garden', x: 1, y: 2, width: 1, height: 2 },
            { id: 'foodFridge', x: 6, y: 0, width: 1, height: 1 },
            { id: 'foodCultivator', x: 0, y: 5, width: 2, height: 1 },
            { id: 'diningTable', x: 4, y: 5, width: 2, height: 1 },
            { id: 'diningChair', x: 3, y: 5, width: 1, height: 1 },
            { id: 'childStool', x: 6, y: 5, width: 1, height: 1 },
        ],
        stations: [
            {
                id: 'ellie',
                name: 'Ellie',
                action: 'Join Ellie',
                result: 'With Ellie',
                x: 3,
                y: 2,
                facing: 'west',
            },
            {
                id: 'coffee',
                name: 'Coffee machine',
                action: 'Brew coffee',
                result: 'Coffee break',
                x: 3,
                y: 1,
                facing: 'east',
            },
            {
                id: 'sink',
                name: 'Galley counter',
                action: 'Wash up',
                result: 'Washing up',
                x: 3,
                y: 3,
                facing: 'east',
            },
            {
                id: 'garden',
                name: 'Herb garden',
                action: 'Harvest herbs',
                result: 'Harvesting the herbs',
                x: 1,
                y: 1,
                facing: 'south',
            },
            {
                id: 'foodFridge',
                name: 'Refrigerator',
                action: 'Inspect refrigerator',
                result: 'Checking the refrigerator',
                x: 6,
                y: 1,
                facing: 'north',
            },
            {
                id: 'foodCultivator',
                name: 'Cultured Food Machine',
                action: 'Inspect food cultivator',
                result: 'Checking the culture vessels',
                x: 1,
                y: 4,
                facing: 'south',
            },
            {
                id: 'diningTable',
                name: 'Dining table',
                action: 'Set the table',
                result: 'Setting the table',
                x: 5,
                y: 4,
                facing: 'south',
            },
            {
                id: 'diningChair',
                name: 'Dining chair',
                action: 'Take a break',
                result: 'Taking a break at the table',
                x: 3,
                y: 4,
                facing: 'south',
            },
            {
                id: 'childStool',
                name: 'Ellie’s stool',
                action: 'Check the child seat',
                result: 'Checking Ellie’s seat',
                x: 6,
                y: 4,
                facing: 'south',
            },
        ],
    },
};
export function instantiateRooms(placements) {
    const rooms = [];
    const furniture = [];
    const stations = [];
    for (const placement of placements) {
        const { id, x, y } = placement;
        const template = roomTemplates[id];
        rooms.push({ id, x, y, width: template.width, height: template.height });
        for (const fixture of template.fixtures) {
            furniture.push({ ...fixture, x: x + fixture.x, y: y + fixture.y });
        }
        for (const { x: localX, y: localY, ...station } of template.stations) {
            stations.push({ ...station, tiles: [{ x: x + localX, y: y + localY }] });
        }
    }
    return { rooms, furniture, stations };
}
