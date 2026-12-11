// Native art from Idle-Space-Art-v2.1. These are physical fixture footprints,
// not a claim that the later fabrication/EVA/probe subsystems are implemented.
export const restoredEquipment = [
    {
        roomId: 'collection', id: 'collectorIntake', name: 'Collection receiver',
        sprite: 'gasCollectorL1', x: 2, y: 4, width: 2, height: 2,
        approachX: 3, approachY: 3, facing: 'south',
    },
    {
        roomId: 'makerLab', id: 'makerBench', name: 'Fabricator',
        sprite: 'fabricatorL1', x: 2, y: 2, width: 2, height: 2,
        approachX: 3, approachY: 4, facing: 'north',
    },
    {
        roomId: 'airlock', id: 'evaLocker', name: 'EVA suit station',
        sprite: 'suitL1', x: 1, y: 4, width: 2, height: 1,
        approachX: 2, approachY: 3, facing: 'south',
    },
    {
        roomId: 'robotBay', id: 'robotDock', name: 'Charging dock',
        sprite: 'robotChargerL1', x: 3, y: 4, width: 1, height: 1,
        approachX: 3, approachY: 3, facing: 'south',
    },
    {
        roomId: 'greenhouse', id: 'greenhouseBed', name: 'Grow bed',
        sprite: 'gardenL1', x: 2, y: 4, width: 2, height: 1,
        approachX: 3, approachY: 3, facing: 'south',
    },
    {
        roomId: 'researchLab', id: 'labBench', name: 'Research station',
        sprite: 'researchLabL1', x: 2, y: 2, width: 2, height: 2,
        approachX: 3, approachY: 4, facing: 'north',
    },
    {
        roomId: 'probeBay', id: 'probeCradle', name: 'Probe launch cradle',
        sprite: '', x: 2, y: 2, width: 3, height: 3,
        approachX: 3, approachY: 1, facing: 'south',
    },
];
export function equipmentRoom(id) {
    return restoredEquipment.find((entry) => entry.id === id)?.roomId;
}
