import type {
  FloorTile,
  Rectangle,
} from './ship.ts';
import {
  regionSectorSpans,
  stellarStar,
} from './spaceBiomes.ts';
import {
  hashCoordinates,
  sectorCoordinateLimit,
  sectorSize,
  spaceFraction,
  universeSeed,
  visibleSpaceCells,
  visibleSpaceCircle,
} from './spaceCoordinates.ts';
import {
  clearGeneratedSpace,
  stellarPlanet,
} from './universe.ts';

export type MegaStructureKind =
  | 'orbitalRing'
  | 'stellarCathedral'
  | 'dysonRemnant'
  | 'hollowPlanet'
  | 'infiniteStation'
  | 'worldEngine'
  | 'ancientGateway'
  | 'theArchive'
  | 'livingMegastructure';

export type MegaPalette = {
  readonly shell: string;
  readonly shadow: string;
  readonly light: string;
};

export type MegaDock = {
  readonly id: string;
  readonly name: string;
  readonly position: FloorTile;
  readonly approach: FloorTile;
  /** Direction from the docking fixture to the cleared berth (radians). */
  readonly heading: number;
};

export type MegaChamber = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly position: FloorTile;
  readonly duration: number;
  readonly artifact?: { readonly name: string; readonly description: string };
  readonly signal?: string;
  readonly wreck?: string;
};

export type MegaStructure = {
  readonly id: string;
  readonly kind: MegaStructureKind;
  readonly name: string;
  readonly description: string;
  readonly culture: string;
  readonly position: FloorTile;
  readonly radius: number;
  readonly palette: MegaPalette;
  readonly signal: string;
  readonly docks: readonly MegaDock[];
};

export type MegaPart = {
  readonly id: string;
  readonly structureId: string;
  readonly kind: MegaStructureKind;
  readonly position: FloorTile;
  readonly radius: number;
  readonly angle: number;
  readonly width: number;
  readonly height: number;
  readonly palette: MegaPalette;
  readonly role: 'shell' | 'rib' | 'core' | 'dock' | 'wreck';
};

type ChamberContent = Omit<MegaChamber, 'id' | 'position' | 'duration'>;

type MegaProfile = Pick<
  MegaStructure,
  'name' | 'description' | 'culture' | 'palette' | 'signal'
> & {
  readonly scale: number;
  readonly dockNames: readonly string[];
  readonly rooms: readonly ChamberContent[];
};

export const megaStructureProfiles: Record<MegaStructureKind, MegaProfile> = {
  orbitalRing: {
    name: 'Orbital Ring',
    description:
      'Only a few arcs reflect light. The rails join into an artificial ring that surrounds an entire world.',
    culture: 'The Makers',
    palette: { shell: '#728d9b', shadow: '#263744', light: '#a8d3d5' },
    signal: 'A maintenance clock still counts the shadows crossed by every counterweight.',
    scale: 18400,
    dockNames: [
      'Sunward maintenance slip',
      'North counterweight',
      'Shade rail',
      'South transfer lock',
    ],
    rooms: [
      {
        name: 'Counterweight gallery',
        description:
          'Machined plates drift in a recess, each balanced against an identical plate on the far arc.',
        artifact: {
          name: 'Mass ledger',
          description:
            'The Makers recorded changes in atmospheric mass before each lift descended.',
        },
      },
      {
        name: 'Rail listening room',
        description: 'The queue of lifts advances by one entry every morning local time.',
        signal: 'The receiver repeats the arrival time of a lift that has no matching departure.',
      },
      {
        name: 'Stranded transfer capsule',
        description:
          'A capsule door has jammed open halfway through a transfer. The cabin is empty.',
        wreck: 'Makers transfer capsule',
      },
    ],
  },
  stellarCathedral: {
    name: 'Stellar Cathedral',
    description:
      'Bays of riveted ribs and blind windows shape a cathedral large enough to hide its far end in darkness.',
    culture: 'Pilgrim Convoy',
    palette: { shell: '#836d5f', shadow: '#302926', light: '#daba83' },
    signal: 'A unit of rhythm returns from the nave after one full rotation.',
    scale: 22200,
    dockNames: ['Vestibule mooring', 'Bell tower cradle', 'Transept landing', 'Apse service lock'],
    rooms: [
      {
        name: 'Witness gallery',
        description:
          'Hand-sized indentations ring a window. The oldest are low enough for a child.',
        artifact: {
          name: 'Witness plate',
          description:
            'Etched names mark the passengers whose families kept watch in the window bay.',
        },
      },
      {
        name: 'Resonance nave',
        description: 'The damaged span still rings softly whenever the beacon wakes.',
        signal:
          'Eleven departures are logged. The last line shows an arrival at the point of origin.',
      },
      {
        name: 'Last tender',
        description:
          'A courier car is pinned in its open bay with a small suitcase strapped to each seat.',
        wreck: 'Pilgrim cathedral tender',
      },
    ],
  },
  dysonRemnant: {
    name: 'Dyson Remnant',
    description:
      'Jagged collectors follow several planes around a star. Gaps show where intact arcs used to be.',
    culture: 'The Makers',
    palette: { shell: '#a18465', shadow: '#493730', light: '#f6bf7f' },
    signal: 'Mirrors correct their angle in unison before every recorded flare.',
    scale: 28700,
    dockNames: [
      'Dark mirror slip',
      'Receiver bridge',
      'Heliostat control dock',
      'Broken arc shelter',
    ],
    rooms: [
      {
        name: 'Mirror nursery',
        description: 'Adder arms hold folded mirrors ready for a launch that never happened.',
        artifact: {
          name: 'Heat-proof mirror backing',
          description: 'The backing carries a drawing of the missing collector arcs.',
        },
      },
      {
        name: 'Flare observatory',
        description:
          'Every lens faces into its shutter except the one aimed at the stellar equator.',
        signal: 'A flare warning repeats with the same date after each current solar transit.',
      },
      {
        name: 'Thermal tug wreck',
        description: 'Only the outboard radiator and the rear towing claw survived.',
        wreck: 'Dyson thermal tug',
      },
    ],
  },
  hollowPlanet: {
    name: 'Hollow Planet',
    description:
      'The apparent planet has seams. Its surface has shifted away from an immense interior shell.',
    culture: 'The Makers',
    palette: { shell: '#718893', shadow: '#243c42', light: '#a8c9bb' },
    signal: 'A clock under the exposed crust counts in even sixteen-hour intervals.',
    scale: 12000,
    dockNames: ['Breach lip', 'Crust pressure gate', 'Inner counterfort', 'Mantle service lock'],
    rooms: [
      {
        name: 'Pressure gate vestibule',
        description: 'The bulkhead display shows indoor weather over thousands of floors.',
        artifact: {
          name: 'Weather cylinder',
          description:
            'Its grooves schedule artificial rain. Someone cut power marks for a very long winter.',
        },
      },
      {
        name: 'Empty horizon',
        description: 'Far inside the shell a pattern of lamps looks like a night-side city.',
        signal: 'One window flashes in time with the ship’s navigation light.',
      },
      {
        name: 'Crust dock wreck',
        description:
          'An old service ship lies against the outside of an exit with both clamps still engaged.',
        wreck: 'Planet shell service ship',
      },
    ],
  },
  infiniteStation: {
    name: 'Infinite Station',
    description:
      'The central rail crosses many sectors. Independent berths, bridges and dead platforms string out along it.',
    culture: 'Pilgrim Convoy',
    palette: { shell: '#637b93', shadow: '#192f49', light: '#8fb7ca' },
    signal: 'Platform signs count upward toward both ends of the station.',
    scale: 69000,
    dockNames: [
      'Arrival platforms',
      'Vestibule quarter',
      'Faded transfer',
      'Junction shelter',
      'Sky terminal',
      'Quiet quay',
      'Outbound platforms',
    ],
    rooms: [
      {
        name: 'Platform office',
        description:
          'The signs are arranged so an arrival never needs to ask how long the wait has been.',
        artifact: {
          name: 'Open-ended transit map',
          description:
            'The printed rail splits only once, at a platform that is missing from all current displays.',
        },
      },
      {
        name: 'Timekeeping booth',
        description:
          'Only the middle of a clock hand remains, moving one very small increment at a time.',
        signal:
          'A station announcement calls to the same family from different numbered platforms.',
      },
      {
        name: 'Shuttle siding',
        description: 'A silvery long-haul shuttle rests beyond the last working air-gate.',
        wreck: 'Infinite Station long-haul shuttle',
      },
    ],
  },
  worldEngine: {
    name: 'World Engine',
    description:
      'Vast heat exchangers divide a whole planet. A geared rim keeps its surface motion in time.',
    culture: 'The Makers',
    palette: { shell: '#8a634b', shadow: '#422a29', light: '#f1a768' },
    signal: 'The rim spur produces a kick every time the near-facing chain engages.',
    scale: 13800,
    dockNames: ['Cold intake', 'Night service ring', 'Mantle riser', 'Torque platform'],
    rooms: [
      {
        name: 'Trim calibration hall',
        description:
          'Pointer needles on every wall record tiny changes in the direction of the main axle.',
        artifact: {
          name: 'Balanced axle scale',
          description:
            'Each engraving is a bearing for a different star, crossed out in descending order.',
        },
      },
      {
        name: 'Thermal relay',
        description: 'Uncharged capacitors light in succession, drawing a wave across the floor.',
        signal:
          'The timing has held long enough that geological deposits match the pulse sequence.',
      },
      {
        name: 'Mantle survey pod',
        description:
          'The stripped pod hull has been bolted to a maintenance floor to reinforce it.',
        wreck: 'World Engine survey pod',
      },
    ],
  },
  ancientGateway: {
    name: 'Ancient Gateway',
    description:
      'The lined inner edge of a broken gate points into empty space. Its energy banks still hold a small charge.',
    culture: 'The Makers and Pilgrim Convoy',
    palette: { shell: '#7c7b9d', shadow: '#2c2545', light: '#c3b4ea' },
    signal:
      'Facing lights mark a route through the opening although every measured ray returns unchanged.',
    scale: 18600,
    dockNames: ['Departure arm', 'Outer transfer pier', 'Arrival arm', 'Quiet service dock'],
    rooms: [
      {
        name: 'Transit choices',
        description: 'One side lists places. The other lists names without any location attached.',
        artifact: {
          name: 'Two-sided transit token',
          description: 'Its perforations match an unfamiliar family of stellar positions.',
        },
      },
      {
        name: 'Arrival controls',
        description: 'A row of mechanical shutters opens when a suited visitor passes the doorway.',
        signal: 'The shutters stayed open through one full cycle before the first visitor arrived.',
      },
      {
        name: 'Transfer cutter',
        description:
          'Scratch-polished mineral on the stern suggests many small voyages before the docking clamps seized.',
        wreck: 'Ancient Gateway cutter',
      },
    ],
  },
  theArchive: {
    name: 'The Archive',
    description:
      'Stacks of insulated vaults hold records from several civilizations. Even damaged corridors repeat the same catalog marks.',
    culture: 'The Makers, Pilgrim Convoy and Choral Fold',
    palette: { shell: '#687f77', shadow: '#223831', light: '#b7d7a9' },
    signal: 'An index pulse acknowledges a reader at each still-dark entry.',
    scale: 26300,
    dockNames: [
      'Public index',
      'Crystal annex',
      'Returning reader',
      'Copy hall quay',
      'Restricted repository',
    ],
    rooms: [
      {
        name: 'Testimony vault',
        description:
          'Embossed tiles record several disagreeing accounts of a passage through the same region.',
        artifact: {
          name: 'Witness index',
          description:
            'A catalogue joins the Makers, Pilgrim Convoy and Choral Fold at one recorded place.',
        },
      },
      {
        name: 'Living records room',
        description:
          'The warmest shelf contains no storage hardware, only a membrane that turns toward suit lights.',
        signal:
          'Three fragments match notes in neighboring wrecks. Their account of the outcome differs.',
      },
      {
        name: 'Returned book carrier',
        description:
          'A fragile courier ship lies on its cradle beside a stack of unopened return crates.',
        wreck: 'Archive carrier',
      },
    ],
  },
  livingMegastructure: {
    name: 'Living Megastructure',
    description:
      'Mineral ribs run through tissue that contracts in waves. Whole structures are continuing to grow.',
    culture: 'Choral Fold',
    palette: { shell: '#785879', shadow: '#392b49', light: '#b7d7b7' },
    signal: 'A low pulse returns from a different branch each time the main body flexes.',
    scale: 32600,
    dockNames: ['Shedding cradle', 'Lumen fold', 'Vein crossing', 'Feeding inlet', 'Scar shelter'],
    rooms: [
      {
        name: 'Growing nursery',
        description:
          'New ribs are soft where branching tissue has not yet formed a protective shell.',
        artifact: {
          name: 'Shed memory scale',
          description:
            'A pattern inside the scale matches light strokes still visible in the Choral Fold.',
        },
      },
      {
        name: 'Gestating wall',
        description: 'Folds move partway toward the light, then slowly turn away from it.',
        signal: 'The tissue returns the real-time rhythm of the nearest living observer.',
      },
      {
        name: 'Old symbiont dock',
        description:
          'A rigid growth cradles a long-abandoned shell whose metal was drawn into new tissue.',
        wreck: 'Choral Fold symbiont hull',
      },
    ],
  },
};

// Local clues connect each set of rooms to a different part of its architecture.
const dockEvidence: Readonly<Record<MegaStructureKind, readonly string[]>> = {
  orbitalRing: [
    'Maintenance workers measured upper-atmosphere winds from this wing.',
    'Handwritten masses replace the original measurements on the north counterweight.',
    'A row of guidance lamps traces the last working shade rail.',
    'The southern transfer gates carry frost older than their last inspection stamps.',
  ],
  stellarCathedral: [
    'The vestibule registry includes an unfinished entry for a passenger from Svale.',
    'The tower bells were wrapped in soft material to keep a last watch silent.',
    'Someone hung a map of the convoy in this transverse corridor, then marked its empty positions.',
    'A rope at the apse lock leads to an observation stand for the smaller family members.',
  ],
  dysonRemnant: [
    'The mirrors were covered here to let a crew orient after extended darkness.',
    'Heat tinting on the bridge points outward, toward the missing generators.',
    'This platform kept an optical count of the small mirrors before they closed around the star.',
    'Survivors welded a tiny vestibule onto the shelter after the first collector failure.',
  ],
  hollowPlanet: [
    'The pressure gradient across the lip was scratched into the wall in everyday units.',
    'Pressure-gate handwheels were set to hold the inner shell open before the power ran out.',
    'Numerous small boot prints remain on the inside of the counterfort.',
    'The service lock contains a maintenance amendment concerning an extra sunrise.',
  ],
  infiniteStation: [
    'A single arrival board held both boarding and feeding times.',
    'Mist condenses on the glass terminal without appearing on either side of the glass.',
    'The depot floor is marked to receive family groups in silence.',
    'A painted coach number has been crossed out beneath every matching door.',
    'The bridge recovery register lists a baby carrier and one empty pressure suit.',
    'Medical tags at the infirmary quay show the first arrivals after the convoy changed course.',
    'A partly finished shuttle still keeps count of the tools available in the works.',
    'The empty water tram carries wear marks corresponding to only one direction of travel.',
    'Family portraits in this platform shelter face inward, away from the rail.',
    'A hand-painted star in the night division glows softly when the ship passes.',
    'The final outbound lamp has been powered by separate cells from seven eras of the station.',
  ],
  worldEngine: [
    'An intake valve is held open by a child-sized fiber sling.',
    'The night service ring kept enough lamps for repairs during the long dark rotation.',
    'Duplicate strain readings on the riser disagree only when the planet is between stars.',
    'A torque recorder incorporates a summer schedule that was never used.',
  ],
  ancientGateway: [
    'Worn floor markings face away from the departure opening.',
    'Someone carried fresh optical cells here after the original launch queues had ended.',
    'An arrival ledger stayed unmarked even after the pressure doors opened.',
    'Choral Fold maintenance graffiti survives behind the service controls.',
  ],
  theArchive: [
    'These public shelves held the accounts retold in the Pilgrim Convoy.',
    'The crystal annex changes the order of its copies as its temperature varies.',
    'This wing treats returning people as new readers if they cannot name their station.',
    'The long-range copy room was set to omit one catalogue entry from every transmission.',
    'The restricted racks hold thousands of blank recordings after a single confirmed voice.',
  ],
  livingMegastructure: [
    'New skin is forming on the side of the cradle nearest the receiving light.',
    'Small growths opposite each other share the same contact response.',
    'A steady lumen pattern moves across the vein crossing whenever the dock bends.',
    'Mineral grains collect at the feeding inlet during the brief moments between breaths.',
    'The oldest part of the scar shelter contains the outline of a metal window.',
  ],
};

const structureKinds = Object.keys(megaStructureProfiles) as MegaStructureKind[];
const galacticSpan = regionSectorSpans.galactic * sectorSize;
const stellarCellsPerGalaxy = regionSectorSpans.galactic / regionSectorSpans.stellar;
const maximumStructureRadius = 100000;
const longStationSectors = 384;
const longStationSpan = longStationSectors * sectorSize;
const maximumLongStationRadius = 440000;
const longDocks = [
  'First arrival shelter',
  'Glass terminal',
  'South transit depot',
  'Old coach division',
  'Luggage bridge',
  'Central infirmary quay',
  'Shuttle works',
  'Water tram mooring',
  'Last family platform',
  'Night division',
  'Outbound signal lock',
] as const;
const maximumGalaxy = Math.floor(sectorCoordinateLimit / regionSectorSpans.galactic);
const dockClearance = 660;
const dockApproach = 320;
const twoPi = Math.PI * 2;

export const firstRuinId = 'mega:svale-cathedral:outer';
export const legacyRuinId = 'mega:svale-cathedral';

function isSvaleAnnex(id: string): boolean {
  return id === firstRuinId || id === legacyRuinId;
}

type GeneratedStructure = MegaStructure & {
  readonly scale: number;
  readonly rotation: number;
};

const structureCache = new Map<string, GeneratedStructure | null>();

function offset(position: FloorTile, angle: number, distance: number): FloorTile {
  return {
    x: position.x + Math.cos(angle) * distance,
    y: position.y + Math.sin(angle) * distance,
  };
}

function safeBerth(position: FloorTile, heading: number): FloorTile | undefined {
  const shift = [0, -360, 360, -720, 720, -1200, 1200];
  for (const distance of [0, 640, 1280, 2560, 5120, 10500, 15000]) {
    const outward = offset(position, heading, distance);
    for (const lateral of shift) {
      const candidate = offset(outward, heading + Math.PI / 2, lateral);
      if (clearGeneratedSpace(candidate, dockClearance)) return candidate;
    }
  }
  return undefined;
}

function structureDocks(
  id: string,
  kind: MegaStructureKind,
  center: FloorTile,
  scale: number,
  rotation: number,
  profile: MegaProfile,
): readonly MegaDock[] {
  const intro = isSvaleAnnex(id);
  const names = id.startsWith('mega:long:') ? longDocks : profile.dockNames;
  return names.flatMap((name, index) => {
    const angle = rotation + (index / names.length) * twoPi;
    const infinite = kind === 'infiniteStation';
    const heading = infinite ? rotation + ((index % 2 === 0 ? -1 : 1) * Math.PI) / 2 : angle;
    const idealPosition =
      intro && index === 0
        ? { x: center.x - 790, y: center.y + 170 }
        : infinite
          ? offset(
            offset(center, rotation, ((2 * index) / (names.length - 1) - 1) * scale * 0.96),
            heading,
            370,
          )
          : offset(center, angle, scale * 0.93);
    const position = safeBerth(idealPosition, intro && index === 0 ? Math.PI : heading);
    if (!position) return [];
    const outward = intro && index === 0 ? Math.PI : heading;
    return [
      {
        id: 'dock-' + (index + 1),
        name,
        position,
        heading: outward,
        approach: offset(position, outward, dockApproach),
      },
    ];
  });
}

function generatedStructure(id: string): GeneratedStructure | null {
  const intro = isSvaleAnnex(id);
  const match = /^mega:(long:)?(-?\d{1,5}):(-?\d{1,5})$/.exec(id);
  if (!intro && !match) return null;
  const long = !!match?.[1];
  const x = Number(match?.[2] ?? 0);
  const y = Number(match?.[3] ?? 0);
  const limit = long ? Math.floor(sectorCoordinateLimit / longStationSectors) : maximumGalaxy;
  if (Math.abs(x) > limit || Math.abs(y) > limit) return null;
  const canonical = (long ? ['mega', 'long', x, y] : ['mega', x, y]).join(':');
  if (!intro && id !== canonical) return null;
  if (long && (Math.abs(x) + Math.abs(y) < 2 || spaceFraction(x, y, 519) > 0.62)) return null;
  if (!intro && !long && spaceFraction(x, y, 520) < 0.07) return null;
  let kind: MegaStructureKind = intro
    ? 'stellarCathedral'
    : long
      ? 'infiniteStation'
      : (structureKinds[hashCoordinates(x, y, universeSeed + 521) % structureKinds.length] ??
        'theArchive');
  const span = long ? longStationSpan : galacticSpan;
  let position: FloorTile = intro
    ? { x: 2660, y: id === legacyRuinId ? -2400 : -7000 }
    : {
      x: (x + 0.36 + spaceFraction(x, y, 522) * 0.28) * span,
      y: (y + 0.36 + spaceFraction(x, y, 523) * 0.28) * span,
    };
  let planetRadius = 0;
  if (kind === 'orbitalRing' || kind === 'hollowPlanet' || kind === 'worldEngine') {
    const planet = stellarPlanet(x * stellarCellsPerGalaxy + 2, y * stellarCellsPerGalaxy + 3);
    position = planet.position;
    planetRadius = planet.radius;
  }
  if (kind === 'dysonRemnant') {
    const baseX = x * stellarCellsPerGalaxy;
    const baseY = y * stellarCellsPerGalaxy;
    const anchor =
      stellarStar(baseX + 2, baseY + 3) ??
      stellarStar(baseX + 3, baseY + 3) ??
      stellarStar(baseX + 2, baseY + 2) ??
      stellarStar(baseX + 3, baseY + 2);
    if (anchor) position = anchor.position;
    else kind = 'theArchive';
  }
  const profile = megaStructureProfiles[kind];
  const scale = intro
    ? 1160
    : long
      ? 350000
      : Math.max(profile.scale * (0.88 + spaceFraction(x, y, 524) * 0.24), planetRadius + 2500);
  const rotation = intro
    ? Math.PI * 0.84
    : kind === 'infiniteStation'
      ? ((spaceFraction(x, y, 525) - 0.5) * Math.PI) / 4
      : spaceFraction(x, y, 525) * twoPi;
  const docks = structureDocks(id, kind, position, scale, rotation, profile);
  if (docks.length === 0) return null;
  const dockExtent = Math.max(
    ...docks.map((dock) => Math.hypot(dock.position.x - position.x, dock.position.y - position.y)),
  );
  return {
    id,
    kind,
    scale,
    rotation,
    position,
    radius: Math.max(scale * 1.17, dockExtent + 1450),
    name: intro
      ? 'Stellar Cathedral · Svale Annex'
      : long
        ? 'Infinite Station · Outer Terminus'
        : profile.name,
    description: profile.description,
    culture: profile.culture,
    palette: profile.palette,
    signal: profile.signal,
    docks,
  };
}

function cachedStructure(id: string): GeneratedStructure | null {
  const cached = structureCache.get(id);
  if (cached !== undefined) return cached;
  const generated = generatedStructure(id);
  if (structureCache.size >= 96) {
    const oldest = structureCache.keys().next().value;
    if (oldest !== undefined) structureCache.delete(oldest);
  }
  structureCache.set(id, generated);
  return generated;
}

export function megaStructure(id: string): MegaStructure | undefined {
  return cachedStructure(id) ?? undefined;
}

export function megaDock(structureId: string, dockId: string): MegaDock | undefined {
  return megaStructure(structureId)?.docks.find(({ id }) => id === dockId);
}

export function megaChambers(structureId: string, dockId: string): readonly MegaChamber[] {
  const structure = megaStructure(structureId);
  const dock = structure?.docks.find(({ id }) => id === dockId);
  if (!structure || !dock) return [];
  const profile = megaStructureProfiles[structure.kind];
  const dockIndex = Number(dock.id.slice('dock-'.length)) - 1;
  const tutorial = isSvaleAnnex(structureId) && dockIndex === 0;
  const evidence = dockEvidence[structure.kind][dockIndex];
  return profile.rooms.map((defaultRoom, index) => {
    const room = profile.rooms[(index + dockIndex) % profile.rooms.length] ?? defaultRoom;
    const context = (value: string) => (evidence ? value + ' ' + evidence : value);
    return {
      ...room,
      id: [dock.id, 'chamber', index + 1].join(':'),
      name: tutorial ? room.name : room.name + ' · ' + dock.name,
      description: context(room.description),
      ...(room.artifact
        ? {
          artifact: {
            name: tutorial ? room.artifact.name : room.artifact.name + ' · ' + dock.name,
            description: context(room.artifact.description),
          },
        }
        : {}),
      position: offset(
        offset(dock.position, dock.heading, -68 - index * 69),
        dock.heading + Math.PI / 2,
        index % 2 === 0 ? 32 : -44,
      ),
      duration: isSvaleAnnex(structureId) ? 7 + index * 6 : 26 + index * 23,
    };
  });
}

function* structuresNear(
  bounds: Rectangle,
  legacyRuinCharted = false,
): Iterable<GeneratedStructure> {
  const intro = cachedStructure(legacyRuinCharted ? legacyRuinId : firstRuinId);
  if (intro && visibleSpaceCircle(bounds, intro.position, intro.radius)) yield intro;
  for (const { x, y } of visibleSpaceCells(bounds, galacticSpan, maximumStructureRadius)) {
    const structure = cachedStructure(['mega', x, y].join(':'));
    if (structure && visibleSpaceCircle(bounds, structure.position, structure.radius))
      yield structure;
  }
  for (const { x, y } of visibleSpaceCells(bounds, longStationSpan, maximumLongStationRadius)) {
    const structure = cachedStructure(['mega', 'long', x, y].join(':'));
    if (structure && visibleSpaceCircle(bounds, structure.position, structure.radius))
      yield structure;
  }
}

export function megaStructuresInBounds(bounds: Rectangle): readonly MegaStructure[] {
  return [...structuresNear(bounds)];
}

export function megaStructureChart(
  position: FloorTile,
  radius: number,
  legacyRuinCharted = false,
): readonly MegaStructure[] {
  if (!Number.isFinite(radius) || radius <= 0) return [];
  const range = Math.min(radius, galacticSpan * 4);
  return [
    ...structuresNear(
      {
        x: position.x - range,
        y: position.y - range,
        width: range * 2,
        height: range * 2,
      },
      legacyRuinCharted,
    ),
  ]
    .filter((structure) =>
      structure.docks.some(
        ({ approach }) => Math.hypot(position.x - approach.x, position.y - approach.y) <= range,
      ))
    .sort((a, b) => {
      const distance = (structure: MegaStructure) =>
        Math.min(
          ...structure.docks.map((dock) =>
            Math.hypot(dock.approach.x - position.x, dock.approach.y - position.y)),
        );
      return distance(a) - distance(b) || a.id.localeCompare(b.id);
    });
}

type Shape = {
  readonly type: 'ellipse' | 'line';
  readonly a: number;
  readonly b: number;
  readonly rotation: number;
  readonly broad: number;
  readonly role: MegaPart['role'];
  readonly interrupted?: boolean;
};

function structureShapes(structure: GeneratedStructure): readonly Shape[] {
  const size = structure.scale;
  const intro = isSvaleAnnex(structure.id);
  const ellipse = (
    a: number,
    b: number,
    rotation = 0,
    broad = 170,
    interrupted = false,
    role: MegaPart['role'] = 'shell',
  ): Shape => ({ type: 'ellipse', a: size * a, b: size * b, rotation, broad, interrupted, role });
  const line = (
    a: number,
    across: number,
    rotation = 0,
    broad = 220,
    role: MegaPart['role'] = 'rib',
  ): Shape => ({ type: 'line', a: size * a, b: size * across, rotation, broad, role });
  switch (structure.kind) {
    case 'orbitalRing':
      return [ellipse(1, 0.84), ellipse(0.97, 0.81, 0, 88, false, 'rib')];
    case 'stellarCathedral':
      return intro
        ? [
          line(0.75, 0, 0, 210, 'core'),
          line(0.46, 0, Math.PI / 2, 138),
          ellipse(0.85, 0.41, 0, 65, true),
        ]
        : [
          line(1, 0, 0, 260, 'core'),
          line(0.64, 0, Math.PI / 2, 340),
          ellipse(0.86, 0.44, 0, 212, true),
        ];
    case 'dysonRemnant':
      return [
        ellipse(1, 0.84, 0, 202, true),
        ellipse(0.92, 0.53, 1.1, 360, true, 'rib'),
        ellipse(0.97, 0.36, 2.01, 266, true),
      ];
    case 'hollowPlanet':
      return [
        ellipse(1, 0.99, 0, 224, true),
        ellipse(0.93, 0.92, 0, 166, true, 'rib'),
        line(0.86, 0.2, 0, 320, 'core'),
      ];
    case 'infiniteStation':
      return [
        line(1, 0, 0, 350, 'core'),
        line(0.92, 0.006, 0, 206),
        line(0.82, -0.006, 0, 160),
        line(0.07, 0, Math.PI / 2, 330, 'shell'),
      ];
    case 'worldEngine':
      return [
        ellipse(1, 1, 0, 295),
        ellipse(0.91, 0.91, 0, 205, false, 'rib'),
        line(0.98, 0, 0, 405, 'core'),
        line(0.98, 0, Math.PI / 2, 350),
      ];
    case 'ancientGateway':
      return [
        ellipse(1, 0.86, 0, 340, true),
        ellipse(0.91, 0.77, 0, 125, false, 'rib'),
        line(0.31, 0.76, 0, 330, 'core'),
        line(0.31, -0.76, 0, 330, 'core'),
      ];
    case 'theArchive':
      return [
        line(0.92, 0, 0, 330, 'core'),
        line(0.65, 0.08, 0),
        line(0.85, -0.075, 0),
        line(0.64, 0, Math.PI / 2, 300, 'shell'),
        line(0.59, 0.25, Math.PI / 2, 258, 'shell'),
        line(0.64, -0.25, Math.PI / 2, 258, 'shell'),
      ];
    case 'livingMegastructure':
      return [
        ellipse(1, 0.64, 0, 350, true),
        ellipse(0.86, 0.69, 1.7, 340, false, 'rib'),
        ellipse(0.65, 0.36, 2.81, 295, false, 'core'),
        line(0.89, 0, 0, 250),
      ];
  }
}

function panel(
  structure: GeneratedStructure,
  bounds: Rectangle,
  id: string,
  position: FloorTile,
  angle: number,
  width: number,
  height: number,
  role: MegaPart['role'],
): MegaPart | undefined {
  const radius = Math.hypot(width, height) * 0.6;
  if (!visibleSpaceCircle(bounds, position, radius)) return;
  return {
    id: structure.id + ':' + id,
    structureId: structure.id,
    kind: structure.kind,
    position,
    angle,
    width,
    height,
    radius,
    role,
    palette: structure.palette,
  };
}

function drawTrack(
  result: MegaPart[],
  structure: GeneratedStructure,
  bounds: Rectangle,
  shape: Shape,
  trackIndex: number,
): void {
  const angle = structure.rotation + shape.rotation;
  const step = isSvaleAnnex(structure.id) ? 92 : 255;
  const loop = shape.type === 'ellipse';
  const trackLength = loop ? twoPi * Math.max(shape.a, shape.b) : 2 * shape.a;
  const pieces = Math.max(1, Math.ceil(trackLength / step));
  function trackPoint(index: number) {
    const t = index / pieces;
    if (!loop)
      return offset(
        offset(structure.position, angle, (2 * t - 1) * shape.a),
        angle + Math.PI / 2,
        shape.b,
      );
    const phase = t * twoPi;
    return offset(
      offset(structure.position, angle, shape.a * Math.cos(phase)),
      angle + Math.PI / 2,
      shape.b * Math.sin(phase),
    );
  }
  function append(from: number, to: number): void {
    // The longest radius bounds the derivative of an ellipse. This prunes whole
    // unobserved arcs or rail segments without allocating their panel objects.
    const mid = (from + to) / 2;
    const coverage = ((to - from) * trackLength) / (2 * pieces) + Math.max(shape.broad, step);
    if (!visibleSpaceCircle(bounds, trackPoint(mid), coverage)) return;
    if (to - from > 7) {
      const split = Math.floor(mid);
      append(from, split);
      append(split, to);
      return;
    }
    for (let index = from; index < to; index++) {
      const seed = hashCoordinates(index, trackIndex, 538 + structure.id.length);
      if (shape.interrupted && (Math.floor(index / 10) + trackIndex * 2) % 7 === 4) continue;
      const position = trackPoint(index);
      const phase = (index * twoPi) / pieces;
      const tangent = loop
        ? angle + Math.atan2(shape.b * Math.cos(phase), -shape.a * Math.sin(phase))
        : angle;
      const width = loop
        ? Math.max(
          14,
          ((Math.hypot(Math.sin(phase) * shape.a, Math.cos(phase) * shape.b) * twoPi) / pieces) *
              1.14,
        )
        : step * 1.13;
      const part = panel(
        structure,
        bounds,
        ['track', trackIndex, index].join(':'),
        position,
        tangent,
        width,
        shape.broad * (0.78 + (seed % 31) / 100),
        index % 18 === 11 ? 'wreck' : shape.role,
      );
      if (part) result.push(part);
    }
  }
  append(0, pieces);
}

/** Streams only panels and chambers intersecting the camera, including remote limbs. */
export function megaStructureParts(
  bounds: Rectangle,
  legacyRuinCharted = false,
): readonly MegaPart[] {
  const result: MegaPart[] = [];
  for (const structure of structuresNear(bounds, legacyRuinCharted)) {
    for (const [index, shape] of structureShapes(structure).entries()) {
      drawTrack(result, structure, bounds, shape, index);
    }
    for (const dock of structure.docks) {
      const pad = panel(
        structure,
        bounds,
        dock.id,
        dock.position,
        dock.heading + Math.PI / 2,
        143,
        77,
        'dock',
      );
      if (pad) result.push(pad);
      if (!visibleSpaceCircle(bounds, dock.position, 360)) continue;
      const chambers = megaChambers(structure.id, dock.id);
      let previous = dock.position;
      for (const chamber of chambers) {
        const dx = chamber.position.x - previous.x;
        const dy = chamber.position.y - previous.y;
        const passage = panel(
          structure,
          bounds,
          chamber.id + ':passage',
          { x: previous.x + dx / 2, y: previous.y + dy / 2 },
          Math.atan2(dy, dx),
          Math.hypot(dx, dy) + 18,
          34,
          'shell',
        );
        if (passage) result.push(passage);
        previous = chamber.position;
        const room = panel(
          structure,
          bounds,
          chamber.id,
          chamber.position,
          dock.heading,
          94,
          83,
          chamber.wreck ? 'wreck' : chamber.signal ? 'rib' : 'core',
        );
        if (room) result.push(room);
      }
    }
  }
  return result;
}
