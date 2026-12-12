import type {
  OrderPriority,
} from './crewDirector.ts';

type Prioritized = { readonly priority?: OrderPriority };

const rank: Readonly<Record<OrderPriority, number>> = { high: 0, normal: 1, low: 2 };

export function isOrderPriority(value: unknown): value is OrderPriority {
  return value === 'high' || value === 'normal' || value === 'low';
}

export function priorityOf(order: Prioritized): OrderPriority {
  return order.priority ?? 'normal';
}

export function nextOrderPriority(priority: OrderPriority): OrderPriority {
  return priority === 'normal' ? 'high' : priority === 'high' ? 'low' : 'normal';
}

export function priorityRank(priority: OrderPriority): number {
  return rank[priority];
}

export function prioritizedOrders<T extends Prioritized>(orders: readonly T[]): T[] {
  return orders.toSorted((a, b) => rank[priorityOf(a)] - rank[priorityOf(b)]);
}

export function priorityPeers<T extends Prioritized>(
  orders: readonly T[],
  order: T,
  eligible: (entry: T) => boolean,
): T[] {
  return orders.filter((entry) => eligible(entry) && priorityOf(entry) === priorityOf(order));
}

/** Reorder only eligible peers at the same priority, leaving all other slots intact. */
export function movePriorityOrder<T extends Prioritized>(
  orders: readonly T[],
  order: T,
  eligible: (entry: T) => boolean,
  displacement: number,
): T[] | null {
  if (displacement !== -1 && displacement !== 1) return null;
  const peers = priorityPeers(orders, order, eligible);
  const index = peers.indexOf(order);
  const neighbor = peers[index + displacement];
  if (index < 0 || !neighbor) return null;
  const from = orders.indexOf(order);
  const to = orders.indexOf(neighbor);
  const next = [...orders];
  next[from] = neighbor;
  next[to] = order;
  return next;
}
