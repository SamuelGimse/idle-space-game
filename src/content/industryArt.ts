import {
  industryRooms,
} from './industryRooms.ts';
import {
  robotIdentities,
} from './robotIdentities.ts';

export const machineAtlasWidth = 1262;
export const machineAtlasHeight = 1246;
export const machineAtlasColumns = 8;
export const machineArtNames = [
  'Furnace II',
  'Furnace III',
  'Sheet Press',
  'Rod Machine',
  'Recycler',
  'Refinery',
  'Fluid Tank',
  'Pipe',
  'Solar Panel',
  'Twin Panel',
  'Solar Array',
  'Folding Array',
  'Prism Array',
  'Battery Bank',
  'Cell Rack',
  'Grid Bank',
  'Thermal Bank',
  'Crystal Bank',
  'Electric Engine',
  'Tuned Engine',
  'Boost Engine',
  'Vector Engine',
  'Ion Ring',
  'Drive Reactor',
  'Copper Coil',
  'Ring Reactor',
  'Field Reactor',
  'Suspended Core',
  'Ship Scanner',
  'Survey Radar',
  'Tracking Radar',
  'Deep Radar',
  'Prism Radar',
  'Fission Plant',
  'Fusion Plant',
  'Warp Drive',
  'Echo Cradle',
  'Mining Rig',
  'Deep Rig',
  'Gas Scoop',
  'Star Collector',
  'Salvage Cutter',
  'Light Mining Turret',
  'Heavy Mining Cannon',
  'Precision Mining Laser',
  'Pulse Mining Laser',
  'Magnetic Collector',
  'Precision Collector',
  'Processor',
  'Robot Bay',
  'Drone Dock',
  'Mining/Survey Probe',
  'Charger',
  'Precision Optics',
  'Xenobiology Lab',
  'Museum Case',
  'Fabricator',
  'Workbench',
  'Heat Sink',
  'Coolant Pump',
  'Tool Pack',
  'Home Light',
  'Growing Bed',
  'Dispatch Hub',
] as const;
const tracks: Record<string, readonly string[]> = {
  'Solar Panel': ['Solar Panel', 'Twin Panel', 'Solar Array', 'Folding Array', 'Prism Array'],
  'Battery Bank': ['Battery Bank', 'Cell Rack', 'Grid Bank', 'Thermal Bank', 'Crystal Bank'],
  'Electric Engine': [
    'Electric Engine',
    'Tuned Engine',
    'Boost Engine',
    'Vector Engine',
    'Ion Ring',
  ],
  'Drive Reactor': [
    'Drive Reactor',
    'Copper Coil',
    'Ring Reactor',
    'Field Reactor',
    'Suspended Core',
  ],
  'Ship Scanner': ['Ship Scanner', 'Survey Radar', 'Tracking Radar', 'Deep Radar', 'Prism Radar'],
};
tracks['Solar Array'] = tracks['Solar Panel'] ?? [];
tracks['Prism Array'] = tracks['Solar Panel'] ?? [];
tracks['Survey Radar'] = tracks['Ship Scanner'] ?? [];
tracks['Deep Radar'] = tracks['Ship Scanner'] ?? [];
tracks['Boost Engine'] = tracks['Electric Engine'] ?? [];
export function machineArtIndex(kind: string, level = 1): number | null {
  const aliases: Readonly<Record<string, string>> = {
    'Heat Plaque': 'Heat Sink',
    'Cargo Suit': 'Tool Pack',
    'Ship Computer': 'Processor',
    'Research Lab': 'Xenobiology Lab',
    'Photo Display': 'Family Picture',
    Bunk: 'Recovery Bed',
  };
  const name = tracks[kind]?.[Math.min(4, Math.max(0, level - 1))] ?? aliases[kind] ?? kind;
  const index = (machineArtNames as readonly string[]).indexOf(name);
  return index < 0 ? null : index;
}

export const itemAtlasSize = 1254;
export const itemAtlasColumns = 6;
export const materialArtNames = [
  'silicates',
  'brokenBoard',
  'waterIce',
  'robotParts',
  'cloudGas',
  'coreMineral',
  'stellarPlasma',
  'prismDust',
  'glass',
  'frame',
  'circuit',
  'serviceKit',
  'driveUnit',
  'solarCell',
  'titaniumAlloy',
  'heatCeramic',
  'coolant',
  'driveFuel',
  'heatSink',
  'reactorCell',
  'fusionFuel',
  'fluxCoil',
  'prismGlass',
  'phaseLens',
] as const;
export const robotArtNames = [
  'Hauler Bot',
  'Builder Bot',
  'Repair Bot',
  'Research Bot',
  'Universal Bot',
  'Restored Bot',
  'Mining Drone',
  'Salvage Drone',
  'Survey Drone',
  'Mining/Salvage Drone',
  'Courier Drone',
  'Maintenance Bot',
] as const;
export const homeArtNames = [
  'Sofa',
  'Dining Table',
  'Shower',
  'Telescope',
  'Recovery Bed',
  'Toy Shelf',
  'Family Picture',
] as const;
export function robotArtIndex(kind: string): number | null {
  const index = (robotArtNames as readonly string[]).indexOf(kind);
  return index < 0 ? null : 24 + index;
}

export type IndustryAtlas =
  | 'industrySpecial'
  | 'industryRobots'
  | 'industryRooms'
  | 'industryMachines'
  | 'industryOriginalRobots';
type Sprite = {
  atlas: IndustryAtlas;
  width: number;
  height: number;
  columns: number;
  rows: number;
  index: number;
};
const sprites = new Map<string, Sprite | null>();
export function industrySprite(kind: string, level = 1, identity?: string): Sprite | null {
  const key = kind + ':' + level + ':' + (identity ?? '');
  const cached = sprites.get(key);
  if (cached !== undefined) return cached;
  const original = identity ? robotIdentities.findIndex((robot) => robot.serial === identity) : -1;
  const result: Sprite | null =
    original > 0 || kind === 'Robot Home'
      ? {
        atlas: 'industryOriginalRobots',
        width: 1161,
        height: 1354,
        columns: 6,
        rows: 7,
        index: kind === 'Robot Home' ? 0 : original,
      }
      : resolveIndustrySprite(kind, level);
  sprites.set(key, result);
  return result;
}
function resolveIndustrySprite(kind: string, level: number): Sprite | null {
  const special: Readonly<Record<string, number>> = {
    'Ship Computer': Math.min(4, Math.max(0, level - 1)),
    suit: 5,
    'Cargo Suit': 5,
    tool: 6,
    processor: 7,
    relic: 8,
    'Ancient Relic': 9,
    'Airlock Chamber': 10,
    'Probe Cradle': 11,
  };
  const specialIndex = special[kind];
  if (specialIndex !== undefined)
    return {
      atlas: 'industrySpecial',
      width: 1448,
      height: 1086,
      columns: 4,
      rows: 3,
      index: specialIndex,
    };
  const robot = robotArtIndex(kind === 'robot' ? 'Restored Bot' : kind);
  if (robot !== null)
    return {
      atlas: 'industryRobots',
      width: 1448,
      height: 1086,
      columns: 4,
      rows: 3,
      index: robot - 24,
    };
  const room = Object.keys(industryRooms).indexOf(kind);
  const home = (homeArtNames as readonly string[]).indexOf(kind);
  if (room >= 0 || home >= 0)
    return {
      atlas: 'industryRooms',
      width: 1254,
      height: 1254,
      columns: 7,
      rows: 7,
      index: room >= 0 ? room : 42 + home,
    };
  const index = machineArtIndex(kind, level);
  return index === null
    ? null
    : {
      atlas: 'industryMachines',
      width: machineAtlasWidth,
      height: machineAtlasHeight,
      columns: machineAtlasColumns,
      rows: machineAtlasColumns,
      index,
    };
}
