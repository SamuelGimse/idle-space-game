/** Existing machine families that replace an installed predecessor. */
export const upgradedKinds: Readonly<Record<string, string>> = {
  'Furnace II': 'Furnace',
  'Furnace III': 'Furnace II',
  'Survey Radar': 'Ship Scanner',
  'Deep Radar': 'Survey Radar',
  'Deep Rig': 'Mining Rig',
};
