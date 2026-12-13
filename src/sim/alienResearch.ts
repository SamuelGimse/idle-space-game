import type {
  DiscoveryEntry,
} from './deepSpace.ts';
import {
  faunaSite,
} from './spaceFauna.ts';

export const alienAnalysisSeconds = 60;
export const specimenBonus = 0.02;
type SampleStat = 'engineering' | 'mechanics' | 'farming';

export type AlienResearchSave = {
  analyzed: string[];
  active: string[];
  order: { id: string; progress: number } | null;
};

export function sampleStat(id: string): SampleStat {
  const species = faunaSite(id.slice('sample|'.length))?.type;
  if (species === 'crystalCrawler' || species === 'voidRay' || species === 'leviathan')
    return 'engineering';
  if (species === 'hullParasite' || species === 'nebulaSerpent') return 'mechanics';
  return 'farming';
}

export class AlienResearch {
  private analyzed = new Set<string>();
  private active = new Set<string>();
  private order: AlienResearchSave['order'] = null;

  get current(): AlienResearchSave['order'] {
    return this.order ? { ...this.order } : null;
  }

  bonus(stat: SampleStat): number {
    return [...this.active].filter((id) => sampleStat(id) === stat).length * specimenBonus;
  }

  request(id: string, samples: readonly DiscoveryEntry[]): boolean {
    if (this.order || this.analyzed.has(id) || !samples.some((sample) => sample.id === id))
      return false;
    this.order = { id, progress: 0 };
    return true;
  }

  toggle(id: string, slots: number): boolean {
    if (this.active.delete(id)) return true;
    if (!this.analyzed.has(id) || this.active.size >= slots) return false;
    this.active.add(id);
    return true;
  }

  work(seconds: number, credit: (work: number) => void): boolean {
    if (!this.order || !Number.isFinite(seconds) || seconds <= 0) return false;
    const before = this.order.progress;
    this.order.progress = Math.min(alienAnalysisSeconds, before + seconds);
    if (this.order.progress >= alienAnalysisSeconds - 1e-8)
      this.order.progress = alienAnalysisSeconds;
    credit(this.order.progress - before);
    if (this.order.progress < alienAnalysisSeconds) return false;
    this.analyzed.add(this.order.id);
    this.order = null;
    return true;
  }

  snapshot(): AlienResearchSave {
    return { analyzed: [...this.analyzed], active: [...this.active], order: this.current };
  }

  restore(
    saved: AlienResearchSave | undefined,
    samples: readonly DiscoveryEntry[],
    slots: number,
  ): void {
    if (saved === undefined) {
      this.analyzed.clear();
      this.active.clear();
      this.order = null;
      return;
    }
    const known = new Set(samples.map(({ id }) => id));
    if (
      !saved ||
      !Array.isArray(saved.analyzed) ||
      !Array.isArray(saved.active) ||
      new Set(saved.analyzed).size !== saved.analyzed.length ||
      new Set(saved.active).size !== saved.active.length ||
      saved.active.length > slots ||
      saved.analyzed.some((id) => !known.has(id)) ||
      saved.active.some((id) => !saved.analyzed.includes(id)) ||
      (saved.order !== null &&
        (!saved.order ||
          !known.has(saved.order.id) ||
          saved.analyzed.includes(saved.order.id) ||
          !Number.isFinite(saved.order.progress) ||
          saved.order.progress < 0 ||
          saved.order.progress >= alienAnalysisSeconds))
    )
      throw new Error('Invalid alien research');
    this.analyzed = new Set(saved.analyzed);
    this.active = new Set(saved.active);
    this.order = saved.order ? { ...saved.order } : null;
  }
}
