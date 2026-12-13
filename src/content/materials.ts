// Existing save keys are stable aliases of the original material catalogue.
export const materialNames = {
  ironOre: 'Iron ore',
  ironBar: 'Iron bar',
  scrap: 'Scrap',
  metalPlate: 'Metal plate',
  mechanicalPart: 'Mechanical part',
  metalRod: 'Metal rod',
  copperOre: 'Copper ore',
  copperBar: 'Copper bar',
  titaniumOre: 'Titanium ore',
  titaniumBar: 'Titanium bar',
  frozenSeeds: 'Frozen seeds',
  servoMotor: 'Servo motor',
  controlCore: 'Control core',
  silicates: 'Silicates',
  brokenBoard: 'Broken board',
  waterIce: 'Water ice',
  robotParts: 'Robot parts',
  cloudGas: 'Cloud gas',
  coreMineral: 'Core mineral',
  stellarPlasma: 'Stellar plasma',
  prismDust: 'Prism dust',
  glass: 'Glass',
  frame: 'Frame',
  circuit: 'Circuit',
  serviceKit: 'Service kit',
  driveUnit: 'Drive unit',
  solarCell: 'Solar cell',
  titaniumAlloy: 'Titanium alloy',
  heatCeramic: 'Heat ceramic',
  coolant: 'Coolant',
  driveFuel: 'Drive fuel',
  heatSink: 'Heat sink',
  reactorCell: 'Reactor cell',
  fusionFuel: 'Fusion fuel',
  fluxCoil: 'Flux coil',
  prismGlass: 'Prism glass',
  phaseLens: 'Phase lens',
} as const;

export type MaterialId = keyof typeof materialNames;
export type MaterialAmount = { readonly material: MaterialId; readonly quantity: number };
export const materialIds = Object.keys(materialNames) as MaterialId[];
export const fluidMaterials: readonly MaterialId[] = [
  'cloudGas',
  'stellarPlasma',
  'coolant',
  'driveFuel',
  'fusionFuel',
];

export function isMaterialId(id: string): id is MaterialId {
  return Object.hasOwn(materialNames, id);
}
