// Isolated pressure-cycle controller. Crossing confirmations must come from
// the future physical actor/door integration, never directly from a UI click.
const phases = [
  'ready',
  'depressurizing',
  'exit-open',
  'outside',
  'return-open',
  'repressurizing',
  'inner-open',
  'complete',
] as const;

export type EvaAirlockPhase = (typeof phases)[number];

export type EvaAirlockState = {
  readonly version: 1;
  readonly phase: EvaAirlockPhase;
  readonly pressure: number;
};

export type EvaEntryFacts = {
  readonly airlockReady: boolean;
  readonly callumAvailable: boolean;
  readonly driveStopped: boolean;
  readonly suitSealed: boolean;
  readonly tetherAttached: boolean;
  readonly enteredChamber: boolean;
  readonly innerDoorClear: boolean;
  readonly outerDoorClear: boolean;
};

export function emptyEvaAirlock(): EvaAirlockState {
  return { version: 1, phase: 'ready', pressure: 1 };
}

export function evaAirlockReadout(state: EvaAirlockState) {
  const interior = state.phase === 'ready' || state.phase === 'complete';
  const outside = state.phase === 'outside';
  return {
    innerOpen: interior || state.phase === 'inner-open',
    outerOpen: outside || state.phase === 'exit-open' || state.phase === 'return-open',
    suited: !interior,
    tetherAttached: !interior,
    driveLocked: !interior,
    actorLocation: interior ? 'interior' : outside ? 'outside' : 'chamber',
    pressure: state.pressure,
  } as const;
}

export function validEvaAirlock(state: EvaAirlockState): boolean {
  if (
    state?.version !== 1 ||
    !phases.includes(state.phase) ||
    !Number.isFinite(state.pressure) ||
    state.pressure < 0 ||
    state.pressure > 1
  ) return false;
  const { innerOpen, outerOpen } = evaAirlockReadout(state);
  return (!innerOpen || state.pressure === 1) && (!outerOpen || state.pressure === 0);
}

export function enterEvaAirlock(state: EvaAirlockState, facts: EvaEntryFacts): EvaAirlockState {
  if (
    !validEvaAirlock(state) ||
    (state.phase !== 'ready' && state.phase !== 'complete') ||
    !Object.values(facts).every((fact) => fact === true) ||
    !facts.airlockReady ||
    !facts.callumAvailable ||
    !facts.driveStopped ||
    !facts.suitSealed ||
    !facts.tetherAttached ||
    !facts.enteredChamber ||
    !facts.innerDoorClear ||
    !facts.outerDoorClear
  ) return state;
  return { ...state, phase: 'depressurizing' };
}

export function tickEvaAirlock(
  state: EvaAirlockState,
  seconds: number,
  cycleSeconds: number,
  powered: boolean,
  manualReturn: boolean,
  outerDoorClear: boolean,
): EvaAirlockState {
  if (
    !validEvaAirlock(state) ||
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    !Number.isFinite(cycleSeconds) ||
    cycleSeconds <= 0
  ) return state;
  const change = seconds / cycleSeconds;
  if (state.phase === 'depressurizing' && powered) {
    const pressure = Math.max(0, state.pressure - change);
    return { ...state, pressure, phase: pressure === 0 && outerDoorClear ? 'exit-open' : state.phase };
  }
  if (state.phase === 'repressurizing' && (powered || manualReturn)) {
    const pressure = Math.min(1, state.pressure + change);
    return { ...state, pressure, phase: pressure === 1 ? 'inner-open' : state.phase };
  }
  return state;
}

/** Recall is safe before departure. Outside recall is owned by the excursion. */
export function recallEvaAirlock(state: EvaAirlockState, outerDoorClear: boolean): EvaAirlockState {
  if (!validEvaAirlock(state)) return state;
  if (
    state.phase === 'depressurizing' ||
    ((state.phase === 'exit-open' || state.phase === 'return-open') && outerDoorClear)
  ) return { ...state, phase: 'repressurizing' };
  return state;
}

export function crossEvaAirlock(
  state: EvaAirlockState,
  crossing: 'exit' | 'return' | 'leave',
  crossed: boolean,
  driveStopped: boolean,
  suitedAndTethered: boolean,
  doorwayClear: boolean,
): EvaAirlockState {
  if (!validEvaAirlock(state) || !crossed || !driveStopped || !suitedAndTethered || !doorwayClear)
    return state;
  if (crossing === 'exit' && state.phase === 'exit-open') return { ...state, phase: 'outside' };
  if (crossing === 'return' && state.phase === 'outside')
    return { ...state, phase: 'return-open' };
  if (crossing === 'leave' && state.phase === 'inner-open') return { ...state, phase: 'complete' };
  return state;
}
