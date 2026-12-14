export const simulationStep = 1 / 30;
const maxStepsPerPump = 120;

// The accumulator never discards elapsed time. A long pause is drained in bounded batches.
export class SimulationClock {
  private pending = 0;
  private previous: number;

  constructor(startMs: number) {
    this.previous = startMs;
  }

  pump(nowMs: number, step: (seconds: number) => void): number {
    if (!Number.isFinite(nowMs) || nowMs < this.previous) return 0;
    this.pending += (nowMs - this.previous) / 1000;
    this.previous = nowMs;
    let count = 0;
    while (this.pending + 1e-9 >= simulationStep && count < maxStepsPerPump) {
      step(simulationStep);
      this.pending = Math.max(0, this.pending - simulationStep);
      count++;
    }
    return count;
  }

  get backlog(): number {
    return this.pending;
  }
}

// Rendering and simulation are independent. Background timer throttling delays the pump,
// not the time accounted for. No state is advanced after the session is closed.
export function startSimulation(
  step: (seconds: number) => void,
  changed: () => void,
  hidden = () => {},
  presentation?: (catchingUp: boolean) => void,
): () => void {
  const clock = new SimulationClock(performance.now());
  let catchup: number | undefined;
  let stopped = false;
  const pump = () => {
    if (stopped) return;
    const advanced = clock.pump(performance.now(), step);
    if (advanced > 0) {
      presentation?.(advanced > 8 || clock.backlog + 1e-9 >= simulationStep);
      changed();
    }
    if (!stopped && catchup === undefined && clock.backlog + 1e-9 >= simulationStep) {
      catchup = window.setTimeout(() => {
        catchup = undefined;
        pump();
      }, 0);
    }
  };
  const visibility = () => {
    if (document.hidden) hidden();
    pump();
  };
  const timer = window.setInterval(pump, 33);
  document.addEventListener('visibilitychange', visibility);
  return () => {
    stopped = true;
    window.clearInterval(timer);
    window.clearTimeout(catchup);
    document.removeEventListener('visibilitychange', visibility);
  };
}
