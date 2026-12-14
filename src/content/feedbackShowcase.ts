import type {
  FeedbackInput,
  FeedbackKind,
} from '../sim/gameFeedback.ts';

/** Explicit read-only audition data; these entries never execute game commands or grant loot. */
export const feedbackExamples: readonly { id: string; label: string; event: FeedbackInput }[] = [
  ['F01', 'Asteroid hit', 'hit', 'Direct hit'],
  ['F02', 'Asteroid breaks', 'shatter', 'Asteroid shattered'],
  ['F03', 'Magnet intake', 'capture', 'Material captured'],
  ['F04', 'Cargo delivery', 'delivery', 'Cargo received'],
  ['F05', 'Skill level up', 'level', 'Level up!'],
  ['F06', 'Callum level up', 'level', 'Level up!'],
  ['F07', 'Machine upgrade', 'upgrade', 'Upgrade complete'],
  ['F08', 'Equipment evolution', 'upgrade', 'Equipment evolved!'],
  ['F09', 'Room restored', 'room', 'Room restored'],
  ['F10', 'Computer online', 'computer', 'Build PC online'],
  ['F11', 'First material', 'material', 'New material'],
  ['F12', 'Precision component', 'craft', 'Precision component'],
  ['F13', 'Machine installed', 'installation', 'Installation complete'],
  ['F14', 'Ship expansion', 'installation', 'New ship section'],
  ['F15', 'Research complete', 'research', 'Research complete'],
  ['F16', 'Skill path', 'branch', 'Skill path selected'],
  ['F17', 'Pip wakes up', 'robot', 'Pip is online'],
  ['F18', 'First automation', 'automation', 'First automated delivery'],
  ['F19', 'Probe launch', 'launch', 'Probe departing'],
  ['F20', 'Expedition return', 'expedition', 'Expedition complete'],
  ['F21', 'New scan', 'discovery', 'Discovery recorded'],
  ['F22', 'Salvage rewards', 'salvage', 'Salvage complete'],
  ['F23', 'Recovered log', 'history', 'New archive entry'],
  ['F24', 'Alien sample', 'sample', 'New specimen aboard'],
  ['F25', 'Specimen analyzed', 'analysis', 'Analysis complete'],
  ['F26', 'Fresh harvest', 'harvest', 'Harvest delivered'],
  ['F27', 'Family moment', 'family', 'A moment at home'],
  ['F28', 'Working connection', 'connection', 'Production line flowing'],
  ['F29', 'Arrival / orbit', 'navigation', 'Orbit established'],
  ['F30', 'Accepted order', 'order', 'Work order queued'],
].map(([id, label, kind, title]) => ({
  id: id ?? '',
  label: label ?? '',
  event: {
    kind: kind as FeedbackKind,
    title: title ?? '',
    source: 'Preview only · no cargo or XP awarded',
    ...(id === 'F08' ? { celebration: 'large' as const } : {}),
    lines:
      kind === 'salvage'
        ? [
          {
            label: 'Scrap',
            value: '+12',
            material: 'scrap' as const,
            quantity: 12,
            detail: 'Example recovered cargo',
          },
          {
            label: 'Ancient survey tool',
            value: 'Rare',
            rarity: 'Rare',
            detail: 'Example item · 82% quality · needs restoration',
          },
        ]
        : kind === 'level'
          ? [
            {
              label: id === 'F06' ? 'Callum' : 'Engineering',
              value: '3 → 4',
              detail: 'Example level celebration',
            },
          ]
          : kind === 'upgrade'
            ? [
              {
                label: 'Smelter',
                value: id === 'F08' ? '9 → 10' : '6 → 7',
                detail:
                  id === 'F08'
                    ? 'Example evolution · copper and larger batches'
                    : 'Example equipment improvement',
              },
            ]
            : [
              {
                label: label ?? '',
                value: 'Preview',
                detail: 'Audition only · your saved game is unchanged',
              },
            ],
  },
}));
