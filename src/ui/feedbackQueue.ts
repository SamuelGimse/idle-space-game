import type {
  FeedbackEvent,
} from '../sim/gameFeedback.ts';

export type RewardBundle = {
  id: number;
  title: string;
  events: readonly FeedbackEvent[];
};

export function bundleRewards(events: readonly FeedbackEvent[]): RewardBundle | null {
  const rewards = events.filter((event) => event.major);
  if (!rewards.length) return null;
  const primary =
    rewards.find((event) => event.kind === 'salvage') ??
    rewards.find((event) => event.kind === 'level') ??
    rewards[0];
  if (!primary) return null;
  return { id: primary.id, title: primary.title, events: rewards };
}

/** Repeated notifications stay in one bounded results queue, without changing the simulation. */
export function enqueueRewards(queue: readonly RewardBundle[], next: RewardBundle): RewardBundle[] {
  const recent = queue.at(-1);
  if (
    recent &&
    Math.abs((next.events[0]?.time ?? Infinity) - (recent.events.at(-1)?.time ?? -Infinity)) <= 0.25
  ) {
    const combined = bundleRewards([...recent.events, ...next.events]);
    if (combined) return [...queue.slice(0, -1), { ...combined, id: recent.id }];
  }
  if (queue.length < 8) return [...queue, next];
  const last = queue.at(-1);
  if (!last) return [next];
  const events = new Map(last.events.map((event) => [event.kind + ':' + event.source, event]));
  for (const event of next.events) events.set(event.kind + ':' + event.source, event);
  return [
    ...queue.slice(0, -1),
    { ...last, title: 'More progress', events: [...events.values()].slice(-96) },
  ];
}
