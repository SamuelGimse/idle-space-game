import {
  createHome,
  createModularHome,
  stationsFor,
} from '../content/home.ts';
import {
  fluidMaterials,
} from '../content/materials.ts';
import {
  recipeInputs,
} from '../content/recipes.ts';
import {
  restorationOrderRecipe,
} from '../content/restorationCatalog.ts';
import {
  buildInputs,
} from './buildQueue.ts';
import {
  planConstruction,
} from './constructionLayout.ts';
import type {
  HomeLayout,
} from './homeMigration.ts';
import type {
  MaterialId,
  StockView,
} from './inventory.ts';
import {
  materialIds,
} from './inventoryGrid.ts';
import {
  productionRecipe,
} from './production.ts';
import {
  CrewSession,
} from './session.ts';
import {
  contains,
  type FloorTile,
  isWalkable,
  type Ship,
} from './ship.ts';

type Snapshot = ReturnType<CrewSession['snapshot']>;
type TargetLayout = 'home-v3' | 'home-v4';
type RecordValue = Record<string, unknown>;

export type MigrationFinding = {
  readonly code:
    | 'FORMAT'
    | 'SOURCE_INVALID'
    | 'EXPERIMENTAL_MEALS'
    | 'NORMALIZATION_REVIEW'
    | 'MAPPING_REQUIRED'
    | 'GEOMETRY_CONFLICT'
    | 'LEDGER_CONFLICT'
    | 'STATE_CONFLICT';
  readonly path: string;
  readonly detail: string;
};

type Difference = { path: string; before: unknown; after: unknown };
type Custody = {
  readonly owner: string;
  readonly material: MaterialId;
  readonly quantity: number;
  readonly state: 'reserved' | 'carried' | 'machine' | 'paid';
  readonly holder: string;
};

export type MigrationLedger = {
  readonly stock: Readonly<Record<MaterialId, StockView>>;
  readonly entries: readonly Custody[];
};

export type MigrationInspection = {
  readonly status: 'same-layout' | 'mapping-required' | 'rejected';
  readonly sourceLayout: HomeLayout | null;
  readonly targetLayout: TargetLayout;
  readonly original: unknown;
  readonly normalized: Snapshot | null;
  readonly ledger: MigrationLedger | null;
  readonly ids: {
    readonly rooms: readonly string[];
    readonly stations: readonly string[];
    readonly doors: readonly string[];
    readonly production: readonly string[];
    readonly construction: readonly string[];
    readonly restoration: readonly string[];
  } | null;
  readonly normalization: readonly Difference[];
  readonly findings: readonly MigrationFinding[];
};

function record(value: unknown): value is RecordValue {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function layoutOf(value: unknown): HomeLayout | null {
  if (!record(value)) return null;
  switch (value.layout) {
    case 'home-v1':
    case 'home-v2':
    case 'home-v3':
    case 'home-v4':
      return value.layout;
    default:
      return null;
  }
}

function family(layout: HomeLayout): TargetLayout {
  return layout === 'home-v4' ? 'home-v4' : 'home-v3';
}

function pointer(path: string, key: string): string {
  return path + '/' + key.replaceAll('~', '~0').replaceAll('/', '~1');
}

/** Compare JSON values by path, never by object property enumeration order. */
function differences(
  before: unknown,
  after: unknown,
  path = '',
  includeAdded = true,
): Difference[] {
  if (Object.is(before, after)) return [];
  if (Array.isArray(before) && Array.isArray(after) && before.length === after.length) {
    return before.flatMap((value, index) =>
      differences(value, after[index], pointer(path, String(index)), includeAdded));
  }
  if (record(before) && record(after)) {
    const keys = new Set(Object.keys(before));
    if (includeAdded) for (const key of Object.keys(after)) keys.add(key);
    return [...keys]
      .sort()
      .flatMap((key) => differences(before[key], after[key], pointer(path, key), includeAdded));
  }
  return [{ path, before, after }];
}

function documentedNormalization(change: Difference, layout: HomeLayout): boolean {
  if (change.path === '/production/stock/scrap' && change.before === 0) {
    return change.after === undefined;
  }
  if (layout !== 'home-v1' && layout !== 'home-v2') return false;
  return (
    (change.path === '/layout' && change.after === 'home-v3') ||
    /^\/(callum|ellie\/travel|pip\/travel)\/(position|stepEnd|progress|facing|order\/tiles|order\/facing)(\/|$)/.test(
      change.path,
    )
  );
}

function readLedger(session: CrewSession, saved: Snapshot): MigrationLedger {
  const entries: Custody[] = [];
  for (const order of saved.production.orders) {
    const owner = 'production:' + order.id;
    const recipe = productionRecipe(order);
    const amounts =
      order.status === 'reserved' ||
      order.status === 'carrying-ore' ||
      order.status === 'smelting' ||
      (order.status === 'completed' && !recipe.output)
        ? recipeInputs(recipe)
        : recipe.output
          ? [recipe.output]
          : [];
    if (
      order.status === 'waiting-materials' ||
      order.status === 'cancelled' ||
      (order.status === 'completed' && recipe.output)
    )
      continue;
    for (const amount of amounts)
      entries.push({
        owner,
        ...amount,
        state:
          order.status === 'reserved'
            ? 'reserved'
            : order.status === 'carrying-ore' && fluidMaterials.includes(amount.material)
              ? 'reserved'
              : order.status === 'carrying-ore' || order.status === 'carrying-bar'
                ? 'carried'
                : order.status === 'completed'
                  ? 'paid'
                  : 'machine',
        holder:
          order.status === 'reserved'
            ? 'inventory'
            : order.status === 'carrying-ore' && fluidMaterials.includes(amount.material)
              ? 'inventory'
              : order.status === 'carrying-ore' || order.status === 'carrying-bar'
                ? (order.carrierId ?? session.transportWorker)
                : order.stationId,
      });
  }
  for (const order of saved.construction.orders) {
    if (!order.stage && !session.buildRows.find((row) => row.id === order.id)?.cost.committed)
      continue;
    for (const input of buildInputs(order.kind))
      entries.push({
        owner: 'construction:' + order.id,
        ...input,
        state: !order.stage ? 'reserved' : order.stage === 'carrying' ? 'carried' : 'paid',
        holder: !order.stage
          ? 'inventory'
          : order.stage === 'carrying'
            ? 'Callum'
            : 'module-' + order.id,
      });
  }
  for (const module of saved.construction.completed ?? []) {
    for (const input of buildInputs(module.kind))
      entries.push({
        owner: 'construction:' + module.id,
        ...input,
        state: 'paid',
        holder: 'module-' + module.id,
      });
  }
  for (const order of saved.restoration?.orders ?? []) {
    const recipe = restorationOrderRecipe(order, session.starterDeck);
    if (!recipe.quantity) continue;
    entries.push({
      owner: 'restore:' + order.roomId,
      material: recipe.material,
      quantity: recipe.quantity,
      state: !order.collected ? 'reserved' : order.progress === 0 ? 'carried' : 'paid',
      holder: !order.collected ? 'inventory' : order.progress === 0 ? 'Callum' : order.roomId,
    });
  }
  entries.sort((a, b) => a.owner.localeCompare(b.owner));
  const stock = session.materialStock;
  for (const material of materialIds) {
    const value = stock[material];
    const reserved = entries
      .filter((entry) => entry.material === material && entry.state === 'reserved')
      .reduce((total, entry) => total + entry.quantity, 0);
    if (value.reserved !== reserved || value.available + reserved !== value.total) {
      throw new Error('Reservation ledger mismatch: ' + material);
    }
  }
  return { stock, entries };
}

function geometryFindings(source: Ship, saved: Snapshot, target: TargetLayout): MigrationFinding[] {
  const findings: MigrationFinding[] = [];
  // Optimistic unlocked target geometry, not an approved restoration mapping.
  let geometry: Ship = target === 'home-v4' ? createModularHome(false) : createHome();
  for (const module of saved.construction.completed ?? []) {
    const plan = planConstruction(geometry, module);
    if (plan) geometry = plan.ship;
    else {
      findings.push({
        code: 'GEOMETRY_CONFLICT',
        path: '/construction/completed/' + module.id,
        detail:
          'Existing module cannot retain its placement; explicit attachment mapping required.',
      });
    }
  }
  for (const order of saved.construction.orders) {
    if (
      order.placement &&
      !planConstruction(geometry, { ...order.placement, id: order.id, kind: order.kind })
    ) {
      findings.push({
        code: 'GEOMETRY_CONFLICT',
        path: '/construction/orders/' + order.id,
        detail: 'Pending blueprint cannot retain its placement.',
      });
    }
  }
  const actors = [
    ['callum', saved.callum],
    ['ellie/travel', saved.ellie.travel],
    ['pip/travel', saved.pip.travel],
  ] as const;
  for (const [path, journey] of actors) {
    const positions = [
      ['position', journey.position],
      ...(journey.stepEnd ? [['stepEnd', journey.stepEnd] as const] : []),
      ...(journey.order?.tiles.map((tile, index) => ['order/tiles/' + index, tile] as const) ?? []),
    ] as const;
    for (const [name, point] of positions) {
      if (isWalkable(geometry, point)) continue;
      const room = source.rooms.find((entry) => contains(entry, point));
      const targetRoom = geometry.rooms.find((entry) => entry.id === room?.id);
      const suggested: FloorTile | undefined =
        room && targetRoom
          ? { x: targetRoom.x + point.x - room.x, y: targetRoom.y + point.y - room.y }
          : undefined;
      const detail =
        suggested && isWalkable(geometry, suggested)
          ? 'Review same-room offset ' + suggested.x + ',' + suggested.y + '; no move applied.'
          : 'No automatic same-room offset; manual mapping required.';
      findings.push({ code: 'GEOMETRY_CONFLICT', path: '/' + path + '/' + name, detail });
    }
  }
  return findings;
}

/** Read-only preflight; only a fresh matching session is used for actual validation. */
export function inspectMigration(input: unknown, targetLayout: TargetLayout): MigrationInspection {
  const sourceLayout = layoutOf(input);
  let original: unknown = null;
  const result = {
    sourceLayout,
    targetLayout,
    normalized: null,
    ledger: null,
    ids: null,
    normalization: [],
  } as const;
  const reject = (finding: MigrationFinding): MigrationInspection => ({
    ...result,
    original,
    status: 'rejected',
    findings: [finding],
  });
  try {
    original = structuredClone(input);
  } catch {
    return reject({ code: 'FORMAT', path: '', detail: 'Input cannot be detached.' });
  }
  if (!record(original) || original.version !== 1 || !sourceLayout) {
    return reject({ code: 'FORMAT', path: '/layout', detail: 'Unsupported save envelope.' });
  }
  if (record(original.food) && Object.hasOwn(original.food, 'meals')) {
    return reject({
      code: 'EXPERIMENTAL_MEALS',
      path: '/food/meals',
      detail: 'Meal state requires isolated 42e validation; original fields retained.',
    });
  }
  const world = sourceLayout === 'home-v4' ? createModularHome() : createHome();
  const session = new CrewSession(world);
  let normalized: Snapshot;
  try {
    session.restore(original as Snapshot);
    normalized = session.snapshot();
  } catch (error: unknown) {
    return reject({
      code: 'SOURCE_INVALID',
      path: '',
      detail: error instanceof Error ? error.message : 'Source validation failed.',
    });
  }
  const normalization = differences(original, normalized, '', false);
  const unexpected = normalization.filter(
    (change) => !documentedNormalization(change, sourceLayout),
  );
  let ledger: MigrationLedger;
  try {
    ledger = readLedger(session, normalized);
  } catch (error: unknown) {
    return reject({
      code: 'LEDGER_CONFLICT',
      path: '/production/stock',
      detail: error instanceof Error ? error.message : 'Ledger validation failed.',
    });
  }
  const ids = {
    rooms: world.rooms.map((room) => room.id),
    stations: stationsFor(world).map((station) => station.id),
    doors: normalized.doors.map((door) => door.id),
    production: normalized.production.orders.map((order) => order.id),
    construction: [
      ...normalized.construction.orders.map((order) => order.id),
      ...(normalized.construction.completed ?? []).map((module) => module.id),
    ],
    restoration: normalized.restoration?.orders.map((order) => order.roomId) ?? [],
  };
  const details = { sourceLayout, targetLayout, original, normalized, ledger, ids, normalization };
  if (unexpected.length) {
    return {
      ...details,
      status: 'rejected',
      findings: unexpected.map((change) => ({
        code: 'NORMALIZATION_REVIEW',
        path: change.path,
        detail: 'Provided field changed or disappeared during restore; no conversion permitted.',
      })),
    };
  }
  if (family(sourceLayout) === targetLayout) {
    return { ...details, status: 'same-layout', findings: [] };
  }
  return {
    ...details,
    status: 'mapping-required',
    findings: [
      {
        code: 'MAPPING_REQUIRED',
        path: '/layout',
        detail: 'Cross-layout capability, door, route and custody mapping needs approval.',
      },
      ...geometryFindings(world, normalized, targetLayout),
    ],
  };
}

/**
 * Conservative comparison of two independently validated saves. No cross-layout
 * changes are silently exempted before the explicit mapping contract is approved.
 */
export function validateMigrationConservation(source: unknown, candidate: unknown) {
  const target = layoutOf(candidate);
  const destination = target ? family(target) : 'home-v3';
  const before = inspectMigration(source, destination);
  const after = inspectMigration(candidate, destination);
  if (before.status === 'rejected' || after.status === 'rejected') {
    return { conserved: false, findings: [...before.findings, ...after.findings] };
  }
  const changes = differences(before.normalized, after.normalized);
  const ledgerChanges = differences(before.ledger, after.ledger, '/ledger');
  const findings: MigrationFinding[] = [
    ...before.findings,
    ...after.findings,
    ...changes.map((change): MigrationFinding => ({
      code: 'STATE_CONFLICT',
      path: change.path,
      detail: 'Normalized saved value differs.',
    })),
    ...ledgerChanges.map((change): MigrationFinding => ({
      code: 'LEDGER_CONFLICT',
      path: change.path,
      detail: 'Material stock, reservation or custody differs.',
    })),
  ];
  return { conserved: findings.length === 0, findings };
}
