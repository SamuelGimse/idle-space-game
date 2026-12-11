// Prototype balance: Cargo cleanup yields exactly enough scrap for the first two machines.
export const restorationRecipes = {
    storage: {
        name: 'Cargo hold', material: 'scrap', quantity: 0, seconds: 10,
        prerequisites: [], service: 'Storage and scrap recovery',
    },
    smelter: {
        name: 'Smelter', material: 'scrap', quantity: 3, seconds: 15,
        prerequisites: ['storage'], service: 'Iron smelting',
    },
    collection: {
        name: 'Collection room', material: 'scrap', quantity: 2, seconds: 20,
        prerequisites: ['storage'], service: 'Prototype extraction enabled; cannon and physical magnetic collection are planned.',
    },
    makerLab: {
        name: 'Workshop', material: 'ironBar', quantity: 2, seconds: 24,
        prerequisites: ['smelter'], service: 'Construction PC online; fabrication recipes are planned.',
    },
    airlock: {
        name: 'Airlock', material: 'ironBar', quantity: 1, seconds: 22,
        prerequisites: ['smelter'], service: 'Airlock structure restored; pressure cycles and physical EVA are planned.',
    },
    robotBay: {
        name: 'Robot bay', material: 'ironBar', quantity: 2, seconds: 28,
        prerequisites: ['makerLab'], service: 'One docking position; commission Pip separately. Charging and battery simulation are planned.',
    },
    greenhouse: {
        name: 'Greenhouse', material: 'ironBar', quantity: 2, seconds: 25,
        prerequisites: ['smelter'], service: 'Growing equipment restored; expanded crop production is planned.',
    },
    researchLab: {
        name: 'Research lab', material: 'ironBar', quantity: 3, seconds: 30,
        prerequisites: ['makerLab'], service: 'Laboratory infrastructure restored; research progression is planned.',
    },
    probeBay: {
        name: 'Mining probe bay', material: 'ironBar', quantity: 4, seconds: 40,
        prerequisites: ['researchLab'], service: 'Launch bay infrastructure restored; crewed probe missions are planned.',
    },
    pip: {
        name: 'Pip', material: 'ironBar', quantity: 1, seconds: 18,
        prerequisites: ['robotBay'], service: 'Commission the existing prototype transport robot.',
    },
};
export function restorationRecipe(id) {
    return Object.hasOwn(restorationRecipes, id) ? restorationRecipes[id] : undefined;
}
