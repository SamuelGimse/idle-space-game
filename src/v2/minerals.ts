// Idealised mineral formulas. One recoverable element per mineral keeps the
// automatic line unambiguous. Price, abundance and effort are game values.
// Keep the three original inventory keys for saves, probes and fleet deliveries.
export const metals = [
  {
    id: 'iron',
    symbol: 'Fe',
    value: 2,
    bar: 5,
    weight: 32,
    minerals: [
      ['iron', 'Hematite', 'Fe₂O₃', 0x915b4e],
      ['magnetite', 'Magnetite', 'Fe₃O₄', 0x676b70],
      ['goethite', 'Goethite', 'FeO(OH)', 0xb18c53],
    ],
  },
  {
    id: 'copper',
    symbol: 'Cu',
    value: 3,
    bar: 7,
    weight: 21,
    minerals: [
      ['copper', 'Chalcopyrite', 'CuFeS₂', 0xc6a252],
      ['malachite', 'Malachite', 'Cu₂CO₃(OH)₂', 0x47aa7e],
      ['azurite', 'Azurite', 'Cu₃(CO₃)₂(OH)₂', 0x446dd0],
    ],
  },
  {
    id: 'titanium',
    symbol: 'Ti',
    value: 5,
    bar: 10,
    weight: 13,
    minerals: [
      ['titanium', 'Rutile', 'TiO₂', 0xb3564c],
      ['ilmenite', 'Ilmenite', 'FeTiO₃', 0x857e9b],
      ['anatase', 'Anatase', 'TiO₂', 0x6386ac],
    ],
  },
  {
    id: 'aluminium',
    symbol: 'Al',
    value: 6,
    bar: 14,
    weight: 4.5,
    minerals: [
      ['gibbsite', 'Gibbsite', 'Al(OH)₃', 0xd4d9c5],
      ['boehmite', 'Boehmite', 'AlO(OH)', 0xb6ae9f],
      ['diaspore', 'Diaspore', 'AlO(OH)', 0xc9b29d],
    ],
  },
  {
    id: 'zinc',
    symbol: 'Zn',
    value: 7,
    bar: 16,
    weight: 4,
    minerals: [
      ['sphalerite', 'Sphalerite', 'ZnS', 0xa06e3e],
      ['smithsonite', 'Smithsonite', 'ZnCO₃', 0x72bdb3],
      ['zincite', 'Zincite', 'ZnO', 0xe77741],
    ],
  },
  {
    id: 'tin',
    symbol: 'Sn',
    value: 8,
    bar: 19,
    weight: 3.5,
    minerals: [
      ['cassiterite', 'Cassiterite', 'SnO₂', 0x967265],
      ['stannite', 'Stannite', 'Cu₂FeSnS₄', 0x968b5a],
      ['teallite', 'Teallite', 'PbSnS₂', 0x969ba4],
    ],
  },
  {
    id: 'lead',
    symbol: 'Pb',
    value: 9,
    bar: 22,
    weight: 3.1,
    minerals: [
      ['galena', 'Galena', 'PbS', 0x8593a4],
      ['cerussite', 'Cerussite', 'PbCO₃', 0xd5c8b3],
      ['anglesite', 'Anglesite', 'PbSO₄', 0x9eacc1],
    ],
  },
  {
    id: 'silicon',
    symbol: 'Si',
    value: 10,
    bar: 25,
    weight: 2.75,
    minerals: [
      ['quartz', 'Quartz', 'SiO₂', 0xd8cde8],
      ['tridymite', 'Tridymite', 'SiO₂', 0xb5bccd],
      ['cristobalite', 'Cristobalite', 'SiO₂', 0xd2cfc8],
    ],
  },
  {
    id: 'magnesium',
    symbol: 'Mg',
    value: 11,
    bar: 29,
    weight: 2.4,
    minerals: [
      ['magnesite', 'Magnesite', 'MgCO₃', 0xc5ba99],
      ['brucite', 'Brucite', 'Mg(OH)₂', 0x86b6ad],
      ['forsterite', 'Forsterite', 'Mg₂SiO₄', 0x9bb656],
    ],
  },
  {
    id: 'nickel',
    symbol: 'Ni',
    value: 12,
    bar: 33,
    weight: 2.1,
    minerals: [
      ['millerite', 'Millerite', 'NiS', 0xd1ae6c],
      ['nickeline', 'Nickeline', 'NiAs', 0xc3845f],
      ['bunsenite', 'Bunsenite', 'NiO', 0x799652],
    ],
  },
  {
    id: 'chromium',
    symbol: 'Cr',
    value: 14,
    bar: 39,
    weight: 1.9,
    minerals: [
      ['chromite', 'Chromite', 'FeCr₂O₄', 0x67686b],
      ['crocoite', 'Crocoite', 'PbCrO₄', 0xf16039],
      ['eskolaite', 'Eskolaite', 'Cr₂O₃', 0x4f9067],
    ],
  },
  {
    id: 'manganese',
    symbol: 'Mn',
    value: 16,
    bar: 45,
    weight: 1.68,
    minerals: [
      ['pyrolusite', 'Pyrolusite', 'MnO₂', 0x81848c],
      ['rhodochrosite', 'Rhodochrosite', 'MnCO₃', 0xde8b9b],
      ['hausmannite', 'Hausmannite', 'Mn₃O₄', 0x8a6b5d],
    ],
  },
  {
    id: 'cobalt',
    symbol: 'Co',
    value: 18,
    bar: 53,
    weight: 1.5,
    minerals: [
      ['cobaltite', 'Cobaltite', 'CoAsS', 0x9894ac],
      ['erythrite', 'Erythrite', 'Co₃(AsO₄)₂·8H₂O', 0xcb547d],
      ['spherocobaltite', 'Spherocobaltite', 'CoCO₃', 0xc06293],
    ],
  },
  {
    id: 'calcium',
    symbol: 'Ca',
    value: 20,
    bar: 62,
    weight: 1.32,
    minerals: [
      ['calcite', 'Calcite', 'CaCO₃', 0xdcc79f],
      ['fluorite', 'Fluorite', 'CaF₂', 0x986fc3],
      ['anhydrite', 'Anhydrite', 'CaSO₄', 0x9cb8cc],
    ],
  },
  {
    id: 'lithium',
    symbol: 'Li',
    value: 23,
    bar: 72,
    weight: 1.16,
    minerals: [
      ['spodumene', 'Spodumene', 'LiAlSi₂O₆', 0xbb9fd5],
      ['petalite', 'Petalite', 'LiAlSi₄O₁₀', 0xd3bbc6],
      ['amblygonite', 'Amblygonite', 'LiAlPO₄F', 0xbcd9a3],
    ],
  },
  {
    id: 'antimony',
    symbol: 'Sb',
    value: 26,
    bar: 83,
    weight: 1.02,
    minerals: [
      ['stibnite', 'Stibnite', 'Sb₂S₃', 0x7e8fa4],
      ['valentinite', 'Valentinite', 'Sb₂O₃', 0xdcc5ac],
      ['senarmontite', 'Sénarmontite', 'Sb₂O₃', 0xc7cad1],
    ],
  },
  {
    id: 'bismuth',
    symbol: 'Bi',
    value: 30,
    bar: 97,
    weight: 0.9,
    minerals: [
      ['bismuthinite', 'Bismuthinite', 'Bi₂S₃', 0xa396a6],
      ['bismite', 'Bismite', 'Bi₂O₃', 0xe6cb68],
      ['bismutite', 'Bismutite', 'Bi₂O₂CO₃', 0xb1c973],
    ],
  },
  {
    id: 'vanadium',
    symbol: 'V',
    value: 35,
    bar: 117,
    weight: 0.78,
    minerals: [
      ['vanadinite', 'Vanadinite', 'Pb₅(VO₄)₃Cl', 0xe4643a],
      ['descloizite', 'Descloizite', 'PbZn(VO₄)(OH)', 0xa9563e],
      ['mottramite', 'Mottramite', 'PbCu(VO₄)(OH)', 0x769944],
    ],
  },
  {
    id: 'niobium',
    symbol: 'Nb',
    value: 41,
    bar: 140,
    weight: 0.68,
    minerals: [
      ['columbitefe', 'Columbite-(Fe)', 'FeNb₂O₆', 0x726b7c],
      ['columbitemn', 'Columbite-(Mn)', 'MnNb₂O₆', 0x985f60],
      ['fersmite', 'Fersmite', 'CaNb₂O₆', 0x8f7e6a],
    ],
  },
  {
    id: 'molybdenum',
    symbol: 'Mo',
    value: 48,
    bar: 170,
    weight: 0.59,
    minerals: [
      ['molybdenite', 'Molybdenite', 'MoS₂', 0x8993a8],
      ['powellite', 'Powellite', 'CaMoO₄', 0xe9d485],
      ['wulfenite', 'Wulfenite', 'PbMoO₄', 0xe98d42],
    ],
  },
  {
    id: 'tungsten',
    symbol: 'W',
    value: 56,
    bar: 205,
    weight: 0.51,
    minerals: [
      ['scheelite', 'Scheelite', 'CaWO₄', 0xe3b57e],
      ['ferberite', 'Ferberite', 'FeWO₄', 0x756868],
      ['hubnerite', 'Hübnerite', 'MnWO₄', 0x9c5147],
    ],
  },
  {
    id: 'silver',
    symbol: 'Ag',
    value: 66,
    bar: 250,
    weight: 0.44,
    minerals: [
      ['acanthite', 'Acanthite', 'Ag₂S', 0x8d9cad],
      ['chlorargyrite', 'Chlorargyrite', 'AgCl', 0xb8cc8e],
      ['proustite', 'Proustite', 'Ag₃AsS₃', 0xc53d54],
    ],
  },
  {
    id: 'gold',
    symbol: 'Au',
    value: 78,
    bar: 310,
    weight: 0.38,
    minerals: [
      ['calaverite', 'Calaverite', 'AuTe₂', 0xd3b972],
      ['sylvanite', 'Sylvanite', 'AgAuTe₄', 0xbab5a9],
      ['krennerite', 'Krennerite', '(Au,Ag)Te₂', 0xd5bf87],
    ],
  },
  {
    id: 'palladium',
    symbol: 'Pd',
    value: 94,
    bar: 390,
    weight: 0.32,
    minerals: [
      ['vysotskite', 'Vysotskite', '(Pd,Ni)S', 0xb2c5cf],
      ['kotulskite', 'Kotulskite', 'PdTe', 0xb7a2bd],
      ['kravtsovite', 'Kravtsovite', 'PdAg₂S', 0x8baac2],
    ],
  },
  {
    id: 'platinum',
    symbol: 'Pt',
    value: 115,
    bar: 490,
    weight: 0.26,
    minerals: [
      ['sperrylite', 'Sperrylite', 'PtAs₂', 0xc0cadd],
      ['cooperite', 'Cooperite', '(Pt,Pd)S', 0xa29cb6],
      ['moncheite', 'Moncheite', 'PtTe₂', 0xb8ac99],
    ],
  },
] as const;
export type Metal = (typeof metals)[number]['id'];
export type Ore = (typeof metals)[number]['minerals'][number][0];
export type Bar = `${Metal}Bar`;
export function bar(metal: Metal): Bar {
  return `${metal}Bar`;
}
export const alloys = [
  [
    'aluminium',
    'zinc',
    'Al–Zn alloy',
    'Honeycomb panel',
    'Filament-wound shell',
    'Ion-hardened shell',
    'Micrometeoroid shield',
  ],
  [
    'tin',
    'lead',
    'Sn–Pb solder',
    'Soldered terminal',
    'Relay winding',
    'Sealed contactor',
    'Power distribution unit',
  ],
  [
    'silicon',
    'magnesium',
    'Mg–Si alloy',
    'Thermal fin',
    'Helical heat pipe',
    'Plasma-coated radiator',
    'Heat rejection array',
  ],
  [
    'nickel',
    'chromium',
    'Nichrome',
    'Resistance wire',
    'Heating coil',
    'Insulated heater',
    'Thermal control unit',
  ],
  [
    'manganese',
    'cobalt',
    'Co–Mn alloy',
    'Magnetic core',
    'Stator winding',
    'Magnetic bearing',
    'Reaction wheel',
  ],
  [
    'calcium',
    'lithium',
    'Ca–Li alloy',
    'Anode foil',
    'Wound electrode',
    'Ion cell',
    'Battery module',
  ],
  [
    'antimony',
    'bismuth',
    'Bi–Sb alloy',
    'Thermoelectric junction',
    'Thermopile',
    'Passivated sensor',
    'Infrared spectrometer',
  ],
  [
    'vanadium',
    'niobium',
    'Nb–V alloy',
    'Superconducting strand',
    'Solenoid',
    'Confinement magnet',
    'Plasma confinement ring',
  ],
  [
    'molybdenum',
    'tungsten',
    'Mo–W alloy',
    'Refractory filament',
    'Cathode coil',
    'Electron source',
    'Ion thruster',
  ],
  [
    'silver',
    'gold',
    'Electrum',
    'Signal contact',
    'Antenna helix',
    'RF resonator',
    'Deep-space transceiver',
  ],
  [
    'palladium',
    'platinum',
    'Pd–Pt alloy',
    'Catalyst mesh',
    'Spiral catalyst bed',
    'Catalytic reactor',
    'Fuel cell stack',
  ],
] as const satisfies readonly (readonly [Metal, Metal, string, string, string, string, string])[];
export const stages = ['assembly', 'winder', 'chamber', 'forge'] as const;
export function productName(id: (typeof stages)[number] | 'press', tier: number) {
  const row = alloys[tier - 2];
  return row?.[id === 'press' ? 2 : stages.indexOf(id) + 3];
}
export type Alloy = `${(typeof alloys)[number][0]}Alloy`;
export const baseOres: Ore[] = ['iron', 'copper', 'titanium'];
const total = metals.reduce((sum, m) => sum + m.weight, 0);
type Mineral = {
  id: Ore;
  name: string;
  formula: string;
  tint: number;
  metal: Metal;
  symbol: string;
  tier: number;
  value: number;
  effort: number;
  frequency: number;
};
function baseHP(value: number) {
  return 100 + Math.round((value - 2) ** 0.9 * 21);
}
// Upgrade penetration only counters the extra resistance of expensive deposits.
// Maximum-tier tools still face the original difference between minerals.
export function miningDamage(item: Ore, force: number, upgrades: number) {
  const m = mineralById[item];
  const bonus = m.effort / baseHP(m.value) - 1;
  return Math.round(force * 100 * (1 + bonus * (Math.min(30, upgrades) / 30) ** 2));
}
export const minerals: Mineral[] = metals.flatMap((m, index) =>
  m.minerals.map(([id, name, formula, tint]) => ({
    id,
    name,
    formula,
    tint,
    metal: m.id,
    symbol: m.symbol,
    tier: index + 1,
    value: m.value,
    effort: baseHP(m.value) + Math.round(2.5 * Math.max(0, m.value - 8) ** 2),
    frequency: m.weight / total / m.minerals.length,
  })));
export const mineralById = Object.fromEntries(minerals.map((m) => [m.id, m])) as Record<
  Ore,
  Mineral
>;
export function isOre(kind: string): kind is Ore {
  return Object.hasOwn(mineralById, kind);
}
export function mineralAt(roll: number): Ore {
  for (const m of minerals) {
    roll -= m.frequency;
    if (roll < 0) return m.id;
  }
  return 'moncheite';
}
export const goldCredits = 6;
export type Receipt = {
  item: Ore;
  count: number;
  time: number;
  started?: number;
  credits?: number;
};
export function recordOre(
  receipts: Receipt[],
  item: Ore,
  count: number,
  time: number,
  credits = 0,
) {
  const symbol = mineralById[item].symbol;
  const recent = receipts.findLast(
    (r) =>
      mineralById[r.item].symbol === symbol &&
      time - r.time < 1.2 &&
      time - (r.started ?? r.time) < 4,
  );
  if (recent) {
    recent.started ??= recent.time;
    recent.time = time;
    recent.count += count;
    if (credits) recent.credits = (recent.credits ?? 0) + credits;
  } else receipts.push({ item, count, time, ...(credits ? { credits } : {}) });
}
export function oreName(id: Ore) {
  const m = mineralById[id];
  return m.name + ' · ' + m.symbol;
}
export function metalName(id: Metal) {
  return id.charAt(0).toUpperCase() + id.slice(1);
}
export function colour(tint: number) {
  return '#' + tint.toString(16).padStart(6, '0');
}
export const survivalOres: Ore[] = ['iron', 'copper', 'titanium', 'gibbsite'];
export const survivalRarity: Partial<Record<Ore, string>> = {
  iron: 'Common',
  copper: 'Uncommon',
  titanium: 'Rare',
  gibbsite: 'Exotic',
};
export function survivalOre(roll: number): Ore {
  return roll < 0.56 ? 'iron' : roll < 0.84 ? 'copper' : roll < 0.96 ? 'titanium' : 'gibbsite';
}
export const survivalMinerals = minerals.filter((m) => survivalOres.includes(m.id));
