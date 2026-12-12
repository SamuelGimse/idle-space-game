// Ship systems catalog M29/M30 and tank-only materials I09, I11, I23, I24 and I27.
export const fluidTankCapacity = 40;
const fluids = ['cloudGas', 'stellarPlasma', 'coolant', 'driveFuel', 'fusionFuel'] as const;
export type Fluid = (typeof fluids)[number];

export type FluidFeedSave = {
  readonly fluid: Fluid;
  readonly connected: boolean;
  readonly tank: number;
  readonly machine: number;
};

function positive(amount: number): boolean {
  return Number.isFinite(amount) && amount > 0;
}

function withinCapacity(amount: number, capacity: number): boolean {
  return Number.isFinite(amount) && amount >= 0 && amount <= capacity;
}

/** One dedicated tank and one machine input, linked by one removable pipe. */
export class FluidFeed {
  private connected = false;
  private tank = 0;
  private machine = 0;
  private readonly fluid: Fluid;
  private readonly machineCapacity: number;
  private readonly unitsPerSecond: number;

  constructor(fluid: Fluid, machineCapacity: number, unitsPerSecond: number) {
    if (!fluids.includes(fluid) || !positive(machineCapacity) || !positive(unitsPerSecond))
      throw new Error('Invalid fluid feed configuration');
    this.fluid = fluid;
    this.machineCapacity = machineCapacity;
    this.unitsPerSecond = unitsPerSecond;
  }

  setConnected(connected: boolean): void {
    this.connected = connected;
  }

  fill(fluid: Fluid, amount: number): number {
    if (fluid !== this.fluid || !positive(amount)) return 0;
    const accepted = Math.min(amount, fluidTankCapacity - this.tank);
    this.tank += accepted;
    return accepted;
  }

  tick(seconds: number): number {
    if (!this.connected || !positive(seconds)) return 0;
    const transferred = Math.min(
      this.tank,
      this.machineCapacity - this.machine,
      this.unitsPerSecond * seconds,
    );
    this.tank -= transferred;
    this.machine += transferred;
    return transferred;
  }

  canConsume(amount: number): boolean {
    return this.connected && positive(amount) && amount <= this.machine;
  }

  consume(amount: number): boolean {
    if (!this.canConsume(amount)) return false;
    this.machine -= amount;
    return true;
  }

  snapshot(): FluidFeedSave {
    return {
      fluid: this.fluid,
      connected: this.connected,
      tank: this.tank,
      machine: this.machine,
    };
  }

  restore(save: FluidFeedSave): void {
    if (
      !save ||
      save.fluid !== this.fluid ||
      typeof save.connected !== 'boolean' ||
      !withinCapacity(save.tank, fluidTankCapacity) ||
      !withinCapacity(save.machine, this.machineCapacity)
    )
      throw new Error('Invalid fluid feed save');
    this.connected = save.connected;
    this.tank = save.tank;
    this.machine = save.machine;
  }
}
