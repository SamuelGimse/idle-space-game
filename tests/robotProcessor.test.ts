import {
  expect,
  it,
} from 'vitest';

import {
  RobotProcessor,
  type RobotRole,
} from '../src/sim/robotProcessor.ts';

it('keeps one supervised worker active and promotes the oldest waiting request when a slot frees', () => {
  const processor = new RobotProcessor();
  expect(processor.capacity).toBe(1);
  expect(processor.reserve('pip', 'haulBot')).toBe('active');
  expect(processor.reserve('drone-one', 'miningDrone')).toBe('waiting');
  expect(processor.reserve('drone-two', 'salvageDrone')).toBe('waiting');
  expect(processor.reserve('drone-one', 'miningDrone')).toBe('waiting');
  expect(processor.activeCount).toBe(1);
  expect(processor.release('pip')).toBe(true);
  expect(processor.release('pip')).toBe(false);
  expect(processor.status('drone-one')).toBe('active');
  expect(processor.status('drone-two')).toBe('waiting');
});

it('allows four workers after one installation and expands a full queue without replacing active reservations', () => {
  const processor = new RobotProcessor();
  const roles: readonly RobotRole[] = [
    'haulBot',
    'buildBot',
    'repairBot',
    'utilityBot',
    'miningDrone',
  ];
  roles.forEach((role, index) => processor.reserve('robot-' + index, role));
  expect(processor.install()).toBe(4);
  expect(processor.activeCount).toBe(4);
  expect(processor.status('robot-0')).toBe('active');
  expect(processor.status('robot-4')).toBe('waiting');
  const resumed = new RobotProcessor();
  resumed.restore(processor.snapshot());
  expect(resumed.snapshot()).toEqual(processor.snapshot());
  expect(resumed.status('robot-4')).toBe('waiting');
  expect(resumed.install()).toBe(8);
  expect(resumed.status('robot-0')).toBe('active');
  expect(resumed.status('robot-4')).toBe('active');
  expect(resumed.activeCount).toBe(5);
});

it('rejects duplicate identities, unknown roles and invalid capacity without replacing active work', () => {
  const processor = new RobotProcessor();
  processor.reserve('pip', 'haulBot');
  processor.reserve('drone', 'miningDrone');
  const before = processor.snapshot();
  expect(() => processor.reserve('pip', 'utilityBot')).toThrow('already has a role');
  expect(() => processor.restore({ ...before, processors: -1 })).toThrow(
    'Invalid robot processor save',
  );
  expect(() =>
    processor.restore({
      ...before,
      requests: [...before.requests, { id: 'pip', role: 'haulBot' }],
    })).toThrow('Invalid robot processor request');
  expect(() =>
    processor.restore({ ...before, requests: [{ id: 'bad', role: 'unknown' as RobotRole }] })).toThrow('Invalid robot processor request');
  expect(processor.snapshot()).toEqual(before);
  expect(processor.status('pip')).toBe('active');
  expect(processor.status('drone')).toBe('waiting');
});
