import type {
  MaterialId,
} from './inventory.ts';
import type {
  FloorTile,
} from './ship.ts';

export type FeedbackKind =
  | 'hit'
  | 'shatter'
  | 'capture'
  | 'delivery'
  | 'level'
  | 'upgrade'
  | 'room'
  | 'computer'
  | 'material'
  | 'craft'
  | 'installation'
  | 'research'
  | 'branch'
  | 'robot'
  | 'automation'
  | 'launch'
  | 'expedition'
  | 'discovery'
  | 'salvage'
  | 'history'
  | 'sample'
  | 'analysis'
  | 'harvest'
  | 'family'
  | 'connection'
  | 'navigation'
  | 'order';

export type FeedbackLine = {
  label: string;
  value: string;
  detail?: string;
  material?: MaterialId;
  quantity?: number;
  rarity?: string;
};

export type FeedbackInput = {
  kind: FeedbackKind;
  title: string;
  source: string;
  lines: readonly FeedbackLine[];
  major?: boolean;
  position?: FloorTile;
  exterior?: boolean;
  celebration?: 'small' | 'large';
  preview?: boolean;
};

export type FeedbackEvent = FeedbackInput & { id: number; time: number };
export type FeedbackFact = {
  key: string;
  kind: FeedbackKind;
  label: string;
  value: string | number | boolean;
  detail?: string;
  position?: FloorTile;
  major?: boolean;
};

const majorKinds = new Set<FeedbackKind>([
  'level',
  'upgrade',
  'room',
  'computer',
  'material',
  'installation',
  'research',
  'robot',
  'expedition',
  'salvage',
  'history',
  'sample',
  'analysis',
]);
const titles: Partial<Record<FeedbackKind, string>> = {
  level: 'Level up!',
  salvage: 'Salvage complete',
  upgrade: 'Upgrade complete',
  room: 'Room restored',
  computer: 'Computer online',
  installation: 'Installation complete',
  research: 'Research complete',
  robot: 'Robot online',
  material: 'New material',
  expedition: 'Expedition complete',
  discovery: 'Discovery recorded',
  history: 'New archive entry',
  sample: 'New specimen aboard',
  analysis: 'Analysis complete',
  branch: 'Skill path selected',
  navigation: 'Arrived',
  family: 'A moment at home',
  order: 'Work order queued',
  connection: 'Connection active',
};

/** Bounded presentation events. Reading or dismissing feedback never grants a reward. */
export class GameFeedback {
  presenting = true;
  enabled: boolean;
  constructor(enabled = true) {
    this.enabled = enabled;
  }
  private events: FeedbackEvent[] = [];
  private facts: Map<string, FeedbackFact> | null = null;
  private readonly firsts = new Set<string>();
  private nextId = 1;
  private clock = 0;
  private epoch = 0;
  private haul: {
    started: number;
    last: number;
    count: number;
    lines: Map<string, FeedbackLine>;
  } | null = null;

  get generation(): number {
    return this.epoch;
  }
  get latestId(): number {
    return this.nextId - 1;
  }
  get time(): number {
    return this.clock;
  }

  advance(seconds: number): void {
    if (!this.enabled) return;
    if (Number.isFinite(seconds) && seconds > 0) this.clock += seconds;
    if (this.haul && (this.clock - this.haul.last >= 2.5 || this.clock - this.haul.started >= 30)) {
      const haul = this.haul;
      this.haul = null;
      if (haul.count >= 2 && this.presenting)
        this.emit({
          kind: 'expedition',
          title: 'Haul secured',
          source: 'haul:' + this.nextId,
          major: false,
          lines: [
            {
              label: 'Fragments collected',
              value: String(haul.count),
              quantity: haul.count,
              detail: 'Collected into the intake · storage follows physical unloading',
            },
            ...haul.lines.values(),
          ],
        });
    }
  }

  emit(input: FeedbackInput): void {
    if (!this.enabled) return;
    if (input.kind === 'capture' && !input.preview && this.presenting) {
      const haul = this.haul ?? {
        started: this.clock,
        last: this.clock,
        count: 0,
        lines: new Map<string, FeedbackLine>(),
      };
      for (const line of input.lines) {
        const quantity = line.quantity ?? 0;
        if (!Number.isFinite(quantity) || quantity <= 0) continue;
        haul.count += quantity;
        const key = line.material ?? line.label;
        const total = (haul.lines.get(key)?.quantity ?? 0) + quantity;
        if (haul.lines.size < 32 || haul.lines.has(key))
          haul.lines.set(key, { ...line, quantity: total, value: '+' + total });
      }
      haul.last = this.clock;
      this.haul = haul;
    }
    const last = this.events.at(-1);
    if (
      (input.kind === 'capture' || input.kind === 'delivery') &&
      last?.kind === input.kind &&
      last.time === this.clock &&
      last.lines[0]?.material === input.lines[0]?.material &&
      last.position?.x === input.position?.x &&
      last.position?.y === input.position?.y
    ) {
      const line = input.lines[0];
      if (line) {
        const quantity = (last.lines[0]?.quantity ?? 0) + (line.quantity ?? 0);
        last.lines = [{ ...line, quantity, value: '+' + quantity }];
      }
      return;
    }
    this.events.push({
      ...input,
      major: input.major ?? majorKinds.has(input.kind),
      lines: input.lines.map((line) => ({ ...line })),
      ...(input.position ? { position: { ...input.position } } : {}),
      id: this.nextId++,
      time: this.clock,
    });
    if (this.events.length > 128) {
      const ordinary = this.events.findIndex((event) => !event.major);
      this.events.splice(ordinary < 0 ? 0 : ordinary, 1);
    }
  }

  since(id: number): readonly FeedbackEvent[] {
    return this.events.filter((event) => event.id > id);
  }

  once(key: string, input: FeedbackInput): void {
    if (!this.enabled) return;
    if (this.firsts.has(key)) return;
    this.remember(key);
    this.emit(input);
  }

  remembered(key: string): boolean {
    return this.firsts.has(key);
  }

  remember(key: string): void {
    this.firsts.add(key);
    if (this.firsts.size > 2048) {
      const oldest = this.firsts.values().next().value;
      if (oldest !== undefined) this.firsts.delete(oldest);
    }
  }

  deposit(material: MaterialId, label: string, quantity: number, precision: number): void {
    if (!this.enabled) return;
    this.emit({
      kind: 'delivery',
      title: 'Cargo received',
      source: material,
      lines: [{ label, value: '+' + quantity, material, quantity }],
    });
    this.once('material:' + material, {
      kind: 'material',
      title: 'New material',
      source: material,
      lines: [{ label, value: '+' + quantity, material, quantity, detail: 'Delivered to storage' }],
    });
    if (precision > 0)
      this.emit({
        kind: 'craft',
        title: 'Precision component',
        source: material,
        lines: [
          {
            label,
            value: '+' + precision,
            material,
            quantity: precision,
            detail: 'Precision output delivered',
          },
        ],
      });
  }

  /** Compare actual committed facts; the first sample after create/restore is silent. */
  observe(facts: readonly FeedbackFact[]): void {
    if (!this.enabled) return;
    const previous = this.facts;
    this.facts = new Map(facts.map((fact) => [fact.key, fact]));
    if (!previous) return;
    for (const fact of facts) {
      const before = previous.get(fact.key);
      if (before?.value === fact.value || fact.value === false || fact.value === 'idle') continue;
      const numeric = typeof fact.value === 'number';
      if (
        typeof fact.value === 'number' &&
        typeof before?.value === 'number' &&
        fact.value <= before.value
      )
        continue;
      if (fact.kind === 'level' && !before) continue;
      if (fact.kind === 'order' && before) continue;
      if (fact.kind === 'expedition' && !before) continue;
      if (
        fact.kind === 'family' &&
        (String(fact.value).startsWith('Walking') || fact.value === 'In bed')
      )
        continue;
      const kind =
        fact.kind === 'upgrade' && (!before || before.value === 0) ? 'installation' : fact.kind;
      const evolved =
        kind === 'upgrade' &&
        fact.key.startsWith('equipment:') &&
        typeof fact.value === 'number' &&
        typeof before?.value === 'number' &&
        Math.floor(fact.value / 10) > Math.floor(before.value / 10);
      const title = evolved ? 'Equipment evolved!' : (titles[kind] ?? fact.label);
      const line: FeedbackLine = {
        label: fact.label,
        value:
          numeric && before
            ? `${before.value} → ${fact.value}`
            : String(fact.value === true ? 'Available' : fact.value),
        ...(fact.detail
          ? {
            detail:
              before?.detail && before.detail !== fact.detail
                ? before.detail + ' → ' + fact.detail
                : fact.detail,
          }
          : {}),
      };
      const event = {
        kind,
        title,
        source: fact.key,
        lines: [line],
        ...(evolved ? { celebration: 'large' as const } : {}),
        ...(fact.major !== undefined ? { major: fact.major } : {}),
        ...(fact.position ? { position: fact.position } : {}),
      };
      if (fact.kind === 'family' && typeof fact.value === 'string')
        this.once(fact.key + ':' + fact.value, event);
      else this.emit(event);
    }
  }

  snapshot(): string[] {
    return [...this.firsts];
  }

  setPresentation(active: boolean): void {
    this.presenting = active;
    if (!active) {
      this.haul = null;
      this.events = [];
      this.epoch++;
    }
  }

  restore(saved: readonly string[] = []): void {
    if (
      !Array.isArray(saved) ||
      saved.length > 2048 ||
      saved.some((key) => typeof key !== 'string' || key.length > 256)
    )
      throw new Error('Invalid feedback history');
    this.firsts.clear();
    for (const key of saved) this.firsts.add(key);
    this.reset();
  }

  reset(): void {
    this.presenting = true;
    this.haul = null;
    this.events = [];
    this.facts = null;
    this.clock = 0;
    this.epoch++;
  }
}
