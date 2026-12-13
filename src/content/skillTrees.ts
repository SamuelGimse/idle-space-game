export const skillTrees = {
  mechanics: [
    {
      name: 'Field Mechanic',
      effects: [
        'Restart stalled machines first',
        'Run at 50% after half a repair',
        'Run at 75% after half a repair',
      ],
    },
    {
      name: 'Maintainer',
      effects: [
        'Service the most worn machine first',
        'Group nearby service jobs',
        'Group jobs using the same service kit',
      ],
    },
  ],
  crafting: [
    {
      name: 'Precision Engineer',
      effects: [
        'Select the most precise suitable component',
        'Preserve component and original quality during refits',
        'Reserve precision stock for demanding components and refits',
      ],
    },
    {
      name: 'Recycler',
      effects: [
        'Use recovered components first',
        'Sort boards before bulk scrap',
        'Prioritize approved salvage component recipes',
      ],
    },
  ],
  piloting: [
    {
      name: 'Precision Pilot',
      effects: [
        'Use a careful final approach',
        'Brake for current ship mass',
        'Keep survey distance from a drifting wreck',
      ],
    },
    {
      name: 'Long-distance Pilot',
      effects: [
        'Choose a safe route with lower energy demand',
        'Compare alternate routes and stop to recharge',
        'Include sunlight along the chosen route',
      ],
    },
  ],
  mining: [
    {
      name: 'Bulk Miner',
      effects: [
        'Target materials needed by queued jobs',
        'Prefer larger usable deposits',
        'Continue into the next matching field',
      ],
    },
    {
      name: 'Prospector',
      effects: [
        'Prioritize trace minerals',
        'Sort accessible minerals by rarity',
        'Continue following the rarest visible trace',
      ],
    },
  ],
  exploration: [
    {
      name: 'Signal Hunter',
      effects: [
        'Follow the weakest new signal first',
        'Distinguish echoes from independent sources',
        'Cross-correlate independent signals to shorten the search',
      ],
    },
    {
      name: 'Wreck Reader',
      effects: [
        'Read wreck data before salvaging equipment',
        'Identify intact equipment traces in surveyed wrecks',
        'Link recovered serials with the archive',
      ],
    },
  ],
  robotics: [
    {
      name: 'Energy Technician',
      effects: [
        'Consider charger travel and waiting time',
        'Avoid occupied charging approaches',
        'Stagger charging across available docks',
      ],
    },
    {
      name: 'Coordinator',
      effects: [
        'Send a dedicated tool before a universal bot',
        'Group compatible work',
        'Hand work over before charging',
      ],
    },
  ],
  logistics: [
    {
      name: 'Carrier',
      effects: [
        'Group deliveries to the same room',
        'Collect completed output on the return trip',
        'Share available transport work with robots',
      ],
    },
    {
      name: 'Router',
      effects: [
        'Prefer short reachable deliveries',
        'Group nearby destinations',
        'Let the shared traffic system distribute workers',
      ],
    },
  ],
  research: [
    {
      name: 'Analyst',
      effects: [
        'Study known fields first',
        'Reuse measurements from related completed experiments',
        'Share related data across separate available laboratories',
      ],
    },
    {
      name: 'Xenologist',
      effects: [
        'Analyze unknown information first',
        'Link samples with their original source',
        'Prioritize investigations that unlock new questions',
      ],
    },
  ],
} as const;
export type SpecializedSkill = keyof typeof skillTrees;
export function isSpecializedSkill(value: string): value is SpecializedSkill {
  return Object.hasOwn(skillTrees, value);
}
export function specializationTier(level: number): number {
  return level >= 15 ? 3 : level >= 8 ? 2 : level >= 3 ? 1 : 0;
}
