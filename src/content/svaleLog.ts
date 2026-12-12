// Source: docs/lore/04_Lyset_i_15.md. These entries do not unlock equipment.
export const svaleLogEntries = ['signal', 'inspection', 'logbook'] as const;
export type SvaleLogEntry = (typeof svaleLogEntries)[number];

export const svaleLogContent: Record<SvaleLogEntry, { title: string; text: string }> = {
  signal: {
    title: 'Weak distress signal',
    text: 'A weak transmission repeats from Svale. Set course to investigate.',
  },
  inspection: {
    title: 'Hull inspection',
    text: 'SVALE is painted in flaking blue letters. The last letter is on a loose hatch. The transmission is an automated salvage message. No human contact confirmed.',
  },
  logbook: {
    title: 'Recovered logbook',
    text: 'Salvage manifest, Kveldssida. A red bicycle was left in tow for the workshop. The key from room 14 was marked for Una. Work order 611 records a wire from room 14 to a low light in room 15.',
  },
};
