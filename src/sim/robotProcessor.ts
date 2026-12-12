const slotsPerProcessor = 4;
const maxProcessors = Math.floor(Number.MAX_SAFE_INTEGER / slotsPerProcessor);

const robotRoles = [
  'haulBot',
  'buildBot',
  'repairBot',
  'researchBot',
  'utilityBot',
  'miningDrone',
  'salvageDrone',
] as const;

export type RobotRole = (typeof robotRoles)[number];
export type ProcessorSlot = 'active' | 'waiting';
type ProcessorRequest = { readonly id: string; readonly role: RobotRole };

export type RobotProcessorSave = {
  readonly processors: number;
  readonly requests: readonly ProcessorRequest[];
};

function validRequest(request: ProcessorRequest): boolean {
  return (
    typeof request?.id === 'string' &&
    request.id.trim().length > 0 &&
    robotRoles.some((role) => role === request.role)
  );
}

/** The starter charger controls one worker until a dedicated Processor is installed. */
export class RobotProcessor {
  private processors = 0;
  private requests: ProcessorRequest[] = [];

  get capacity(): number {
    return Math.max(1, this.processors * slotsPerProcessor);
  }

  get activeCount(): number {
    return Math.min(this.requests.length, this.capacity);
  }

  status(id: string): ProcessorSlot | null {
    const index = this.requests.findIndex((request) => request.id === id);
    return index === -1 ? null : index < this.capacity ? 'active' : 'waiting';
  }

  reserve(id: string, role: RobotRole): ProcessorSlot {
    const request = { id, role };
    if (!validRequest(request)) throw new Error('Invalid robot processor request');
    const index = this.requests.findIndex((entry) => entry.id === id);
    if (index !== -1) {
      if (this.requests[index]?.role !== role) {
        throw new Error('Robot processor request already has a role');
      }
      return index < this.capacity ? 'active' : 'waiting';
    }
    this.requests.push(request);
    return this.requests.length <= this.capacity ? 'active' : 'waiting';
  }

  release(id: string): boolean {
    const index = this.requests.findIndex((request) => request.id === id);
    if (index === -1) return false;
    this.requests.splice(index, 1);
    return true;
  }

  install(): number {
    if (this.processors === maxProcessors) throw new Error('Processor capacity limit reached');
    this.processors++;
    return this.capacity;
  }

  snapshot(): RobotProcessorSave {
    return {
      processors: this.processors,
      requests: this.requests.map((request) => ({ ...request })),
    };
  }

  restore(saved?: RobotProcessorSave): void {
    if (saved === undefined) {
      this.processors = 0;
      this.requests = [];
      return;
    }
    const seen = new Set<string>();
    if (
      !saved ||
      !Number.isSafeInteger(saved.processors) ||
      saved.processors < 0 ||
      saved.processors > maxProcessors ||
      !Array.isArray(saved.requests)
    ) {
      throw new Error('Invalid robot processor save');
    }
    for (const request of saved.requests) {
      if (!validRequest(request) || seen.has(request.id)) {
        throw new Error('Invalid robot processor request');
      }
      seen.add(request.id);
    }
    this.processors = saved.processors;
    this.requests = saved.requests.map(({ id, role }) => ({ id, role }));
  }
}
