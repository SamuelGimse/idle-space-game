import {
  isSmeltingRecipe,
} from '../content/recipes.ts';
import {
  restorationRecipes,
} from '../content/restorationCatalog.ts';
import {
  priorityPeers,
} from './orderPriority.ts';
import {
  canCancelProduction,
  canPauseProduction,
  canReorderProduction,
  isAutomaticOrder,
} from './production.ts';
import {
  restorationCarrying,
} from './roomRestoration.ts';
import type {
  CrewSession,
} from './session.ts';
import type {
  TransportMode,
} from './transportPolicy.ts';

export type WorkOrderRef =
  | { readonly kind: 'manual'; readonly id: number }
  | { readonly kind: 'production' | 'construction' | 'restoration'; readonly id: string };

export type Assignment = TransportMode | 'default';
export type DisabledReason =
  | 'unsupported-action'
  | 'stale-order'
  | 'terminal-order'
  | 'cargo-in-transit'
  | 'material-consumed'
  | 'active-order'
  | 'active-site'
  | 'schedule-break'
  | 'unavailable-worker'
  | 'queue-boundary'
  | 'already-paused'
  | 'not-paused';
export type Capability =
  { readonly allowed: true } | { readonly allowed: false; readonly reason: DisabledReason };

export type WorkAction = 'pause' | 'resume' | 'cancel' | 'priority' | 'moveUp' | 'moveDown';
type Actions = Readonly<Record<WorkAction, Capability>>;
type Assignments = Readonly<Record<Assignment, Capability>>;
export type WorkCapabilities = {
  readonly key: string;
  readonly stage: string;
  readonly capacityCost: 0 | 1;
  readonly actions: Actions;
  readonly assignments: Assignments;
  readonly requestedAssignment: Assignment | null;
  readonly effectiveWorker: 'callum' | 'pip' | 'furnace' | null;
};

type Snapshot = ReturnType<CrewSession['snapshot']>;
type Context = {
  readonly snapshot: Snapshot;
  readonly phase: CrewSession['director']['phase'];
  readonly transportActive: boolean;
  readonly botAvailable: boolean;
  readonly botEnabled: boolean;
};

const allowed: Capability = { allowed: true };

function denied(reason: DisabledReason): Capability {
  return { allowed: false, reason };
}

const reasonLabels: Readonly<Record<DisabledReason, string>> = {
  'unsupported-action': 'Not supported for this order',
  'stale-order': 'Order no longer exists',
  'terminal-order': 'Order already finished',
  'cargo-in-transit': 'Deliver carried materials first',
  'material-consumed': 'Materials already consumed',
  'active-order': 'Order already active',
  'active-site': 'Construction already started',
  'schedule-break': 'Waiting for family schedule',
  'unavailable-worker': 'Worker not installed',
  'queue-boundary': 'Already at queue boundary',
  'already-paused': 'Order already paused',
  'not-paused': 'Order is not paused',
};

export function capabilityReason(capability: Capability): string {
  return capability.allowed ? '' : reasonLabels[capability.reason];
}

function allActions(reason: DisabledReason): Actions {
  const blocked = denied(reason);
  return {
    pause: blocked,
    resume: blocked,
    cancel: blocked,
    priority: blocked,
    moveUp: blocked,
    moveDown: blocked,
  };
}

function allAssignments(reason: DisabledReason): Assignments {
  const blocked = denied(reason);
  return { default: blocked, auto: blocked, pip: blocked, callum: blocked };
}

function makeRow(
  ref: WorkOrderRef,
  stage: string,
  capacityCost: 0 | 1,
  actions: Partial<Actions>,
  effectiveWorker: WorkCapabilities['effectiveWorker'] = null,
): WorkCapabilities {
  return {
    key: ref.kind + ':' + ref.id,
    stage,
    capacityCost,
    actions: { ...allActions('unsupported-action'), ...actions },
    assignments: allAssignments('unsupported-action'),
    requestedAssignment: null,
    effectiveWorker,
  };
}

function missing(ref: WorkOrderRef, reason: 'stale-order' | 'terminal-order'): WorkCapabilities {
  return {
    ...makeRow(ref, reason, 0, allActions(reason)),
    assignments: allAssignments(reason),
  };
}

function moveCapabilities(index: number, count: number): Pick<Actions, 'moveUp' | 'moveDown'> {
  return {
    moveUp: index > 0 ? allowed : denied('queue-boundary'),
    moveDown: index < count - 1 ? allowed : denied('queue-boundary'),
  };
}

function manual(ref: WorkOrderRef, context: Context): WorkCapabilities {
  const director = context.snapshot.director;
  if (director.activeJob?.source === 'manual' && director.activeJob.order.id === ref.id) {
    const cancel = context.transportActive
      ? denied('cargo-in-transit')
      : context.phase !== 'work'
        ? denied('schedule-break')
        : allowed;
    return makeRow(
      ref,
      'active',
      1,
      {
        cancel,
        pause: cancel,
        priority: denied('active-order'),
        moveUp: denied('active-order'),
        moveDown: denied('active-order'),
      },
      'callum',
    );
  }
  const index = director.orders.findIndex((order) => order.id === ref.id);
  const order = director.orders[index];
  if (!order) return missing(ref, 'stale-order');
  return makeRow(ref, order.paused ? 'paused' : 'waiting', 1, {
    cancel: allowed,
    pause: order.paused ? denied('already-paused') : allowed,
    resume: order.paused ? allowed : denied('not-paused'),
    priority: allowed,
    ...moveCapabilities(index, director.orders.length),
  });
}

function production(ref: WorkOrderRef, context: Context): WorkCapabilities {
  const order = context.snapshot.production.orders.find((entry) => entry.id === ref.id);
  if (!order) return missing(ref, 'stale-order');
  if (order.status === 'completed' || order.status === 'cancelled') {
    return missing(ref, 'terminal-order');
  }
  const carrying = order.status === 'carrying-ore' || order.status === 'carrying-bar';
  let worker: WorkCapabilities['effectiveWorker'] = null;
  if (order.status === 'smelting' && !order.paused)
    worker = isSmeltingRecipe(order.recipeId) ? 'furnace' : 'callum';
  if (carrying) worker = context.botEnabled ? 'pip' : 'callum';
  const pauseGuard = canPauseProduction(order)
    ? allowed
    : denied(carrying ? 'cargo-in-transit' : 'unsupported-action');
  const peers = priorityPeers(context.snapshot.production.orders, order, canReorderProduction);
  let priority: Capability = allowed;
  if (!canReorderProduction(order)) {
    if (carrying) priority = denied('cargo-in-transit');
    else if (isAutomaticOrder(order.id)) priority = denied('unsupported-action');
    else priority = denied('active-order');
  }
  const moves = priority.allowed
    ? moveCapabilities(peers.indexOf(order), peers.length)
    : { moveUp: priority, moveDown: priority };
  const row = makeRow(
    ref,
    order.paused ? 'paused' : order.status,
    isAutomaticOrder(order.id) ? 0 : 1,
    {
      cancel: canCancelProduction(order)
        ? allowed
        : denied(carrying ? 'cargo-in-transit' : 'material-consumed'),
      pause: order.paused ? denied('already-paused') : pauseGuard,
      resume: order.paused ? pauseGuard : denied('not-paused'),
      priority,
      ...moves,
    },
    worker,
  );
  const assignments: Assignments = {
    default: allowed,
    auto: allowed,
    callum: allowed,
    pip: context.botAvailable ? allowed : denied('unavailable-worker'),
  };
  return {
    ...row,
    assignments: carrying ? allAssignments('cargo-in-transit') : assignments,
    requestedAssignment:
      context.snapshot.transportAssignments.find(([id]) => id === order.id)?.[1] ?? 'default',
  };
}

function construction(ref: WorkOrderRef, context: Context): WorkCapabilities {
  const orders = context.snapshot.construction.orders;
  const index = orders.findIndex((order) => order.id === ref.id);
  const order = orders[index];
  if (!order) return missing(ref, 'stale-order');
  if (order.stage) {
    const blocked = denied(order.stage === 'carrying' ? 'cargo-in-transit' : 'active-site');
    const pause = order.stage === 'carrying' ? blocked : allowed;
    return makeRow(
      ref,
      order.paused ? 'paused' : order.stage,
      1,
      {
        cancel: blocked,
        moveUp: blocked,
        moveDown: blocked,
        pause: order.paused ? denied('already-paused') : pause,
        resume: order.paused ? pause : denied('not-paused'),
      },
      order.paused ? null : 'callum',
    );
  }
  return makeRow(ref, order.paused ? 'paused' : order.placement ? 'placed' : 'unplaced', 1, {
    cancel: allowed,
    pause: order.paused ? denied('already-paused') : allowed,
    resume: order.paused ? allowed : denied('not-paused'),
    ...moveCapabilities(index, orders.length),
  });
}

function restoration(ref: WorkOrderRef, context: Context): WorkCapabilities {
  const orders = context.snapshot.restoration?.orders ?? [];
  const order = orders.find((entry) => entry.roomId === ref.id);
  if (!order) return missing(ref, 'stale-order');
  const paid = restorationRecipes[order.roomId].quantity > 0;
  const carrying = restorationCarrying(order);
  const peers = priorityPeers(orders, order, (entry) => !restorationCarrying(entry));
  const priority = carrying ? denied('cargo-in-transit') : allowed;
  const moves = priority.allowed
    ? moveCapabilities(peers.indexOf(order), peers.length)
    : { moveUp: priority, moveDown: priority };
  const stage = !order.collected ? 'awaiting-materials' : carrying ? 'carrying' : 'work';
  const pause = carrying ? denied('cargo-in-transit') : allowed;
  return makeRow(
    ref,
    order.paused ? 'paused' : stage,
    1,
    {
      pause: order.paused ? denied('already-paused') : pause,
      resume: order.paused ? pause : denied('not-paused'),
      priority,
      ...moves,
      cancel:
        !order.collected || !paid
          ? allowed
          : denied(carrying ? 'cargo-in-transit' : 'material-consumed'),
    },
    order.collected && !order.paused ? 'callum' : null,
  );
}

/** Read-only projection; no command is dispatched and no order state is retained. */
export function workCapabilities(ref: WorkOrderRef, context: Context): WorkCapabilities {
  switch (ref.kind) {
    case 'manual':
      return manual(ref, context);
    case 'production':
      return production(ref, context);
    case 'construction':
      return construction(ref, context);
    case 'restoration':
      return restoration(ref, context);
  }
}

/** Capture once per UI refresh. Commands must still revalidate live state before execution. */
export function workCapabilityContext(session: CrewSession): Context {
  return {
    snapshot: session.snapshot(),
    phase: session.director.phase,
    transportActive: session.director.transport !== null,
    botAvailable: session.botAvailable,
    botEnabled: session.bot.enabled,
  };
}
