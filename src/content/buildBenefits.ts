import {
  buildCatalog,
  buildInputs,
  type BuildKind,
} from '../sim/buildQueue.ts';
import {
  extractionRecipes,
  fixtureRecipes,
  industryRecipes,
  technologies,
} from './industryCatalog.ts';
import {
  isIndustryRoomKind,
  roomFittings,
} from './industryRooms.ts';
import {
  type MaterialId,
  materialNames,
} from './materials.ts';
import {
  craftRecipes,
  recipeInputs,
  recipes,
  starterCraftRecipes,
} from './recipes.ts';
import {
  humanoidRepairMaterials,
  restorationRecipes,
} from './restorationCatalog.ts';

export type Capability = {
  readonly summary: string;
  readonly machines: readonly string[];
  readonly products: readonly { name: string; requirement: string }[];
};
const uses: Readonly<Record<string, string>> = {
  'Research Lab': 'Research new recipes and equipment.',
  'Robot Bay': 'Build and service worker robots.',
  Processor: 'Provides four active robot slots per processor.',
  Charger: 'Recharges worker robots.',
  'Fluid Tank': 'Stores 40 units of one fluid; connect machines with pipes.',
  Pipe: 'Connects one machine to a fluid tank.',
  'Warp Drive': 'Travel to discovered targets; needs charged energy and coolant.',
  'Growing Bed': 'Grow food for the crew.',
  'Museum Case': 'Display recovered originals.',
  'Echo Cradle': 'Bind and return an original effect through Echo.',
  'Drone Dock': 'Launch and recall drones.',
  'Magnetic Collector': 'Pulls loose fragments into cargo.',
  'Precision Collector': 'Collects fragments with greater reach and pull speed.',
  'Ship Computer': 'Queue and prioritise physical work.',
  'Cargo Suit': 'Crew EVA equipment.',
  'Tool Pack': 'Crew work equipment.',
  'Coolant Pump': 'Supports cooling of nearby extraction equipment.',
  'Airlock Chamber': 'Adds a physical airlock for crew EVA.',
  'Xenobiology Lab': 'Supports laboratory research.',
  Sofa: 'Crew downtime and family activities.',
  Shower: 'Crew downtime and recovery activities.',
  Telescope: 'Crew observation and family activities.',
  'Recovery Bed': 'Crew recovery activities.',
  'Toy Shelf': 'Crew downtime and family activities.',
  'Family Picture': 'Crew downtime and family activities.',
  'Coffee Maker': 'Crew break activities.',
  'Wall Screen': 'Crew downtime and family activities.',
};
const stationKinds: Readonly<Record<string, string>> = {
  craftBench: 'Workbench',
  makerBench: 'Fabricator',
  sheetPress: 'Sheet Press',
  rodMachine: 'Rod Machine',
  advancedWorkbench: 'Advanced workbench',
};

const cache = new Map<string, Capability>();
export function deviceCapabilities(kind: string): Capability {
  const key = 'device:' + kind;
  const cached = cache.get(key);
  if (cached) return cached;
  const products = industryRecipes
    .filter(
      (recipe) =>
        recipe.output &&
        (recipe.machine === kind ||
          (kind === 'Xenobiology Lab' && recipe.machine === 'Research Lab') ||
          (kind === 'Precision Optics' && recipe.machine === 'Fabricator') ||
          (kind.startsWith('Furnace') &&
            recipe.machine?.startsWith('Furnace') &&
            ['Furnace', 'Furnace II', 'Furnace III'].indexOf(kind) >=
              ['Furnace', 'Furnace II', 'Furnace III'].indexOf(recipe.machine))),
    )
    .map((recipe) => ({
      name: recipe.output ? materialNames[recipe.output.material] : recipe.label,
      requirement: technologies.find((tech) => tech.id === recipe.technology)?.name ?? '',
    }));
  for (const recipe of [...craftRecipes, ...starterCraftRecipes])
    if (stationKinds[recipe.stationId] === kind)
      products.push({ name: materialNames[recipe.output.material], requirement: '' });
  const result = {
    summary: products.length
      ? 'Produces'
      : (uses[kind] ??
        (kind.endsWith('Bot')
          ? 'Autonomous crew work; needs charging and a processor slot.'
          : kind.endsWith('Drone')
            ? 'Remote missions; needs a Drone Dock and a processor slot.'
            : kind.includes('Radar') || kind === 'Ship Scanner'
              ? 'Detects nearby space targets.'
              : kind.includes('Cannon') ||
                  kind.includes('Laser') ||
                  kind.includes('Rig') ||
                  kind === 'Salvage Cutter'
                ? 'Extracts resources from space targets.'
                : kind.includes('Panel') || kind.includes('Array') || kind.endsWith('Plant')
                  ? 'Supplies ship electricity.'
                  : kind.includes('Engine') || kind === 'Drive Reactor'
                    ? 'Supplies ship propulsion.'
                    : kind === 'Battery Bank'
                      ? 'Stores electrical energy for later use.'
                      : 'Install and use from its own room menu.')),
    machines: [],
    products: products.filter(
      (product, index) =>
        products.findIndex(
          (other) => product.name === other.name && product.requirement === other.requirement,
        ) === index,
    ),
  };
  cache.set(key, result);
  return result;
}

const moduleFittings: Readonly<Record<string, readonly string[]>> = {
  workshop: ['Workbench', 'Fabricator'],
  makerLab: ['Workbench', 'Sheet Press', 'Rod Machine'],
  advancedWorkshop: ['Advanced workbench'],
  robotBay: ['Robot Bay', 'Processor', 'Charger'],
  probeBay: ['Mining/Survey Probe'],
  droneDock: ['Drone Dock'],
  alienResearchLab: ['Xenobiology Lab'],
  smelter: ['Furnace'],
};
export function buildCapabilities(kind: string): Capability {
  const cached = cache.get('room:' + kind);
  if (cached) return cached;
  const machines = isIndustryRoomKind(kind) ? roomFittings[kind] : (moduleFittings[kind] ?? []);
  const result = {
    summary: isIndustryRoomKind(kind)
      ? 'Room space · equipment built separately'
      : kind.startsWith('corridor-')
        ? 'Connects rooms through expansion hatches.'
        : kind === 'hullRoom'
          ? 'Empty interior space for equipment and room fittings.'
          : kind === 'storage' || kind === 'collection'
            ? 'Receives and stores collected resources.'
            : kind === 'alienResearchLab'
              ? 'Analyse alien samples and equip stat bonuses.'
              : kind === 'probeBay'
                ? 'Launch probes for planetary samples.'
                : kind === 'advancedWorkshop'
                  ? 'Craft advanced parts, servo motors and control cores.'
                  : kind === 'robotBay'
                    ? 'Robot service dock and local robot upgrades.'
                    : kind === 'droneDock'
                      ? 'Launch and control the mining drone.'
                      : kind === 'greenhouse'
                        ? 'Grow and harvest crew food.'
                        : kind === 'airlock'
                          ? 'Crew EVA and wreck salvage.'
                          : kind === 'engine'
                            ? 'Propulsion, fuel connections and humanoid repairs.'
                            : machines.length
                              ? 'Crafting equipment and local upgrades.'
                              : 'Crew room and local equipment.',
    machines,
    products: machines
      .flatMap((machine) => deviceCapabilities(machine).products)
      .filter(
        (product, index, all) =>
          all.findIndex(
            (other) => other.name === product.name && other.requirement === product.requirement,
          ) === index,
      ),
  };
  cache.set('room:' + kind, result);
  return result;
}

export function materialCapabilities(material: MaterialId): Capability {
  const key = 'material:' + material;
  const cached = cache.get(key);
  if (cached) return cached;
  const uses = recipes.filter((recipe) =>
    recipeInputs(recipe).some((input) => input.material === material));
  const products = uses.map((recipe) => ({
    name: recipe.output ? materialNames[recipe.output.material] : recipe.label,
    requirement: recipe.technology
      ? (technologies.find((tech) => tech.id === recipe.technology)?.name ?? '')
      : '',
  }));
  const constructionUses = Object.keys(buildCatalog).filter((kind) =>
    buildInputs(kind as BuildKind).some(
      (input) => input.material === material && input.quantity > 0,
    ));
  if (constructionUses.length)
    products.push({
      name: `Construction · ${constructionUses.length} blueprints`,
      requirement: '',
    });
  for (const [id, repair] of Object.entries(restorationRecipes))
    if (
      (repair.material === material && repair.quantity > 0) ||
      (id === 'humanoid' && humanoidRepairMaterials.some((input) => input.material === material))
    )
      products.push({ name: 'Restore ' + repair.name, requirement: '' });
  const result = {
    summary: products.length ? 'Used for' : 'Stored sample · no crafting use yet.',
    machines: [],
    products: products.filter(
      (product, index, all) => all.findIndex((other) => other.name === product.name) === index,
    ),
  };
  cache.set(key, result);
  return result;
}

/** Explain research through the real products and equipment enabled by the catalogue. */
export function researchBenefits(id: string) {
  const entries = [...industryRecipes, ...extractionRecipes, ...fixtureRecipes]
    .filter((entry) => entry.technology === id)
    .map((entry) => {
      const functionReadout = entry.output
        ? materialCapabilities(entry.output.material)
        : deviceCapabilities(entry.installs ?? entry.label);
      return {
        name: entry.label,
        use: [
          functionReadout.summary,
          ...functionReadout.products.slice(0, 3).map((product) => product.name),
        ].join(' '),
      };
    });
  return entries.filter(
    (entry, index) => entries.findIndex((other) => other.name === entry.name) === index,
  );
}
