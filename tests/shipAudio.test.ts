import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest';

import {
  type AudioState,
  ShipAudio,
} from '../src/platform/shipAudio.ts';
import type {
  Ship,
} from '../src/sim/ship.ts';

const urls = import.meta.glob<string>('../src/assets/audio/*.ogg', {
  eager: true,
  query: '?inline',
  import: 'default',
});

class FakeAudio extends EventTarget {
  static instances: FakeAudio[] = [];
  loop = false;
  preload = '';
  volume = 1;
  paused = true;
  readonly src: string;

  constructor(src: string) {
    super();
    this.src = src;
    FakeAudio.instances.push(this);
  }

  play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }

  pause(): void {
    this.paused = true;
  }

  finish(): void {
    this.pause();
    this.dispatchEvent(new Event('ended'));
  }
}

class FakeDocument extends EventTarget {
  hidden = false;
}

function fixture(): Ship {
  return {
    rooms: [
      { id: 'cabin', x: 0, y: 0, width: 4, height: 4 },
      { id: 'cockpit', x: 4, y: 0, width: 4, height: 4 },
    ],
    fixtures: [
      { id: 'furnace', x: 2, y: 2, width: 1, height: 1 },
      { id: 'coffee', x: 1, y: 1, width: 1, height: 1 },
    ],
    floorTiles: [],
    walls: [],
    doors: [
      { id: 'first', roomIds: ['cabin', 'cockpit'], tiles: [{ x: 1, y: 1 }], open: false },
      { id: 'second', roomIds: ['cabin', 'cockpit'], tiles: [{ x: 1, y: 2 }], open: false },
    ],
  };
}

const initial: AudioState = {
  interior: true,
  listener: { x: 112, y: 72 },
  callum: { x: 1, y: 1 },
  pip: { x: 1, y: 1 },
  pipMoving: false,
  furnaceWorking: false,
  coffee: false,
};

function sounds(id: string): FakeAudio[] {
  return FakeAudio.instances.filter((audio) => audio.src === urls[`../src/assets/audio/${id}.ogg`]);
}

function voices(): FakeAudio[] {
  return FakeAudio.instances.filter((audio) => !audio.loop);
}

function playing(): FakeAudio[] {
  return FakeAudio.instances.filter((audio) => !audio.paused);
}

function finishVoices(): void {
  for (const audio of voices()) audio.finish();
}

describe('ship audio manifest policy', () => {
  let ship: Ship;
  let document: FakeDocument;
  let audio: ShipAudio;

  beforeEach(() => {
    FakeAudio.instances = [];
    ship = fixture();
    document = new FakeDocument();
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('document', document);
    audio = new ShipAudio(ship);
  });

  afterEach(() => {
    audio.dispose();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function start(state = initial): void {
    audio.toggle();
    audio.update(state, 0);
  }

  test('requires consent', () => {
    audio.update({ ...initial, furnaceWorking: true, pipMoving: true }, 0);
    expect(FakeAudio.instances).toHaveLength(0);
  });

  test('one loop per slot without rerender duplicates', () => {
    const state = { ...initial, furnaceWorking: true, pipMoving: true };
    start(state);
    for (let frame = 1; frame <= 20; frame++) audio.update(state, frame / 4);
    expect(playing().filter((sound) => sound.loop)).toHaveLength(3);
    expect(FakeAudio.instances).toHaveLength(3);
    expect(voices()).toHaveLength(0);
  });

  test('mute stops all sound and unmute starts only ongoing loops', () => {
    const state = { ...initial, furnaceWorking: true, pipMoving: true };
    start(state);
    audio.update({ ...state, coffee: true }, 1);
    audio.toggle();
    expect(playing()).toHaveLength(0);
    audio.toggle();
    audio.update({ ...state, coffee: true }, 2);
    expect(playing()).toHaveLength(3);
    expect(voices()).toHaveLength(1);
  });

  test('hidden tab does not replay missed events', () => {
    start();
    audio.update({ ...initial, coffee: true }, 1);
    document.hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(playing()).toHaveLength(0);
    audio.update(initial, 2);
    audio.update({ ...initial, coffee: true }, 3);
    document.hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    audio.update({ ...initial, coffee: true }, 4);
    expect(voices()).toHaveLength(1);
    expect(playing()).toHaveLength(1);
  });

  test('exterior camera is silent and return does not replay events', () => {
    start();
    audio.update({ ...initial, coffee: true }, 1);
    audio.update({ ...initial, interior: false }, 2);
    expect(playing()).toHaveLength(0);
    audio.update({ ...initial, coffee: true }, 3);
    expect(voices()).toHaveLength(1);
  });

  test('reset re-baselines door, furnace, coffee and movement', () => {
    start();
    audio.reset();
    const door = ship.doors[0];
    if (!door) throw new Error('Missing test door');
    door.open = true;
    audio.update({ ...initial, coffee: true, furnaceWorking: true, callum: { x: 2, y: 2 } }, 1);
    expect(voices()).toHaveLength(0);
  });

  test('dispose removes visibility handler and pauses voices and loops', () => {
    const remove = vi.spyOn(document, 'removeEventListener');
    start();
    audio.update({ ...initial, coffee: true }, 1);
    audio.dispose();
    expect(playing()).toHaveLength(0);
    expect(audio.enabled).toBe(false);
    expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
  });

  test('short voice slots remain capped at two', () => {
    start();
    const door = ship.doors[0];
    if (!door) throw new Error('Missing test door');
    door.open = true;
    audio.update({ ...initial, furnaceWorking: true, coffee: true }, 1);
    expect(voices()).toHaveLength(2);
  });

  test('unchanged events do not repeat', () => {
    start();
    const door = ship.doors[0];
    if (!door) throw new Error('Missing test door');
    door.open = true;
    const state = { ...initial, furnaceWorking: true };
    audio.update(state, 1);
    finishVoices();
    for (let frame = 1; frame <= 50; frame++) audio.update(state, 1 + frame / 4);
    expect(voices()).toHaveLength(2);
  });

  test('door cooldown shared by open and close, scoped to stable door ID', () => {
    start();
    const [first, second] = ship.doors;
    if (!first || !second) throw new Error('Missing test doors');
    first.open = true;
    audio.update(initial, 0.1);
    finishVoices();
    first.open = false;
    audio.update(initial, 0.2);
    first.open = true;
    second.open = true;
    audio.update(initial, 0.3);
    finishVoices();
    expect(sounds('door_slide_open')).toHaveLength(2);
    expect(sounds('door_slide_close')).toHaveLength(0);
    first.open = false;
    audio.update(initial, 4.2);
    expect(sounds('door_slide_close')).toHaveLength(1);
  });

  test('reordering doors or adding a new door does not create false transitions', () => {
    start();
    const [first, second] = ship.doors;
    if (!first || !second) throw new Error('Missing test doors');
    first.open = true;
    audio.update(initial, 1);
    finishVoices();
    Object.assign(ship, { doors: [second, first, { ...first, id: 'third' }] });
    audio.update(initial, 2);
    expect(voices()).toHaveLength(1);
  });

  test('furnace ignition respects 15 seconds', () => {
    start();
    const working = { ...initial, furnaceWorking: true };
    audio.update(working, 1);
    finishVoices();
    audio.update(initial, 2);
    audio.update(working, 3);
    expect(sounds('furnace_ignite')).toHaveLength(1);
    audio.update(initial, 15);
    audio.update(working, 16);
    expect(sounds('furnace_ignite')).toHaveLength(2);
  });

  test('coffee respects 20 seconds including reset', () => {
    start();
    const brewing = { ...initial, coffee: true };
    audio.update(brewing, 1);
    finishVoices();
    audio.reset();
    audio.update(initial, 2);
    audio.update(brewing, 3);
    expect(sounds('coffee_brew')).toHaveLength(1);
    audio.update(initial, 20);
    audio.update(brewing, 21);
    expect(sounds('coffee_brew')).toHaveLength(2);
  });

  test('furnace attenuates at three tiles', () => {
    const state = { ...initial, listener: { x: 176, y: 88 }, furnaceWorking: true };
    start(state);
    audio.update(state, 0.25);
    expect(sounds('furnace_work_loop_8s')[0]?.volume).toBeCloseTo(0.16);
  });

  test('furnace at five tiles and beyond never starts a loop', () => {
    start({ ...initial, listener: { x: 208, y: 88 }, furnaceWorking: true });
    audio.update({ ...initial, listener: { x: 224, y: 88 }, furnaceWorking: true }, 1);
    expect(sounds('furnace_work_loop_8s')).toHaveLength(0);
  });

  test('Pip at four tiles never starts a loop', () => {
    start({ ...initial, listener: { x: 176, y: 72 }, pipMoving: true });
    expect(sounds('robot_roll_loop_4s')).toHaveLength(0);
  });

  test('door and coffee at their radius and beyond are silent', () => {
    start({ ...initial, listener: { x: 176, y: 72 } });
    const door = ship.doors[0];
    if (!door) throw new Error('Missing test door');
    door.open = true;
    audio.update({ ...initial, listener: { x: 176, y: 72 }, coffee: true }, 1);
    expect(voices()).toHaveLength(0);
  });

  test('room switches retain a single active loop', () => {
    start();
    for (let frame = 1; frame <= 16; frame++) {
      audio.update({ ...initial, listener: { x: 168, y: 72 } }, frame / 4);
      expect(playing().filter((sound) => sound.loop).length).toBeLessThanOrEqual(1);
    }
    expect(sounds('amb_cockpit_24s').filter((sound) => !sound.paused)).toHaveLength(1);
  });

  test('stopping machine and robot removes both loops after fade', () => {
    const working = { ...initial, furnaceWorking: true, pipMoving: true };
    start(working);
    audio.update(working, 0.25);
    for (let frame = 2; frame <= 10; frame++) audio.update(initial, frame / 4);
    expect(playing().filter((sound) => sound.loop)).toHaveLength(1);
  });

  test('ten minutes of idle updates create no discrete sound', () => {
    start();
    for (let frame = 1; frame <= 2400; frame++) audio.update(initial, frame / 4);
    expect(voices()).toHaveLength(0);
  });

  test('all four step variants share a 0.35 second interval', () => {
    start();
    audio.update({ ...initial, callum: { x: 1.8, y: 1 } }, 0.1);
    finishVoices();
    audio.update(initial, 0.2);
    expect(voices()).toHaveLength(1);
    audio.update({ ...initial, callum: { x: 1.8, y: 1 } }, 0.5);
    expect(voices()).toHaveLength(2);
  });

  test('failed loop playback retries no faster than the bounded interval', async () => {
    vi.spyOn(FakeAudio.prototype, 'play').mockRejectedValueOnce(new Error('Playback denied'));
    start();
    await Promise.resolve();
    for (let frame = 1; frame < 20; frame++) audio.update(initial, frame / 10);
    expect(sounds('amb_cabin_24s')).toHaveLength(1);
    audio.update(initial, 2);
    expect(sounds('amb_cabin_24s')).toHaveLength(2);
    expect(playing()).toHaveLength(1);
  });

  test('native media error releases the loop and allows a delayed retry', () => {
    start();
    const first = sounds('amb_cabin_24s')[0];
    if (!first) throw new Error('Missing ambient loop');
    first.dispatchEvent(new Event('error'));
    expect(first.paused).toBe(true);
    audio.update(initial, 1);
    expect(sounds('amb_cabin_24s')).toHaveLength(1);
    audio.update(initial, 2);
    expect(sounds('amb_cabin_24s')).toHaveLength(2);
    expect(playing()).toHaveLength(1);
  });

  test('rejected playback from a reset loop does not remove its replacement', async () => {
    let rejectPlayback: ((reason: Error) => void) | undefined;
    const pending = new Promise<void>((_resolve, reject) => {
      rejectPlayback = reject;
    });
    vi.spyOn(FakeAudio.prototype, 'play').mockReturnValueOnce(pending);
    start();
    audio.reset();
    audio.update(initial, 1);
    rejectPlayback?.(new Error('Old playback rejected'));
    await Promise.resolve();
    audio.update(initial, 1.1);
    expect(sounds('amb_cabin_24s')).toHaveLength(2);
    expect(playing()).toHaveLength(1);
  });

  test('disposed manager cannot restart audio', () => {
    start();
    audio.dispose();
    expect(audio.toggle()).toBe(false);
    audio.update(initial, 10);
    expect(playing()).toHaveLength(0);
    expect(sounds('amb_cabin_24s')).toHaveLength(1);
  });
});
