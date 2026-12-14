import {
  equipmentMaxLevel,
  equipmentSpeed,
  stationEquipmentIds,
} from '../content/equipmentProgression.ts';
import {
  roomNameFor,
} from '../content/home.ts';
import {
  technologies,
} from '../content/industryCatalog.ts';
import {
  machineBenefits,
} from '../content/machinePerformance.ts';
import {
  equipmentBenefits,
} from '../content/upgradeBenefits.ts';
import type {
  FeedbackFact,
} from './gameFeedback.ts';
import type {
  CrewSession,
} from './session.ts';
import type {
  FloorTile,
  Ship,
} from './ship.ts';

export function feedbackName(id: string): string {
  return id.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (letter) => letter.toUpperCase());
}

export function feedbackPoint(world: Ship, id: string): FloorTile | undefined {
  const fixture = world.fixtures.find((item) => item.id === id);
  return fixture
    ? { x: (fixture.x + fixture.width / 2) * 16, y: (fixture.y + fixture.height / 2) * 16 }
    : undefined;
}

/** Small live read-model, never a full save snapshot or an inventory delta guess. */
export function sessionFeedbackFacts(session: CrewSession, world: Ship): FeedbackFact[] {
  const progress = session.crewProgress;
  const recoveredStorage: FeedbackFact = {
    key: 'salvage:coffin',
    kind: 'salvage',
    label: 'Black Hole Storage Coffin',
    value: session.exploration.coffinFound,
    detail: 'Recovered from Svale · storage aboard your ship',
  };
  const facts: FeedbackFact[] = [
    recoveredStorage,
    { key: 'level:overall', kind: 'level', label: 'Callum', value: progress.overall.level },
  ];
  for (const skill of progress.skills) {
    const detail =
      skill.bonus ||
      (skill.speed > 1
        ? `+${((skill.speed - 1) * 100).toFixed(1)}% work speed`
        : 'Work experience');
    facts.push({
      key: 'level:' + skill.skill,
      kind: 'level',
      label: feedbackName(skill.skill),
      value: skill.level,
      detail,
      position: session.travel.feet,
    });
    if (skill.choices)
      facts.push({
        key: 'skill-path:' + skill.skill,
        kind: 'branch',
        label: feedbackName(skill.skill) + ' paths',
        value: skill.level >= 3,
        major: true,
        detail: 'Choose: ' + skill.choices.map((choice) => choice.name).join(' / '),
      });
    const choice = skill.choices?.[skill.branch === 'b' ? 1 : 0];
    if (choice && skill.branch)
      facts.push({
        key: 'specialization:' + skill.skill,
        kind: 'branch',
        label: choice.name,
        value: skill.tier,
        major: true,
        detail: choice.effects.slice(0, skill.tier).join(' · '),
      });
    if (skill.branch)
      facts.push({
        key: 'branch:' + skill.skill,
        kind: 'branch',
        label: feedbackName(skill.skill),
        value: skill.branch,
        detail: `Specialization tier ${skill.tier}`,
      });
  }
  if (progress.engineering.branch)
    facts.push({
      key: 'branch:engineering',
      kind: 'branch',
      label: 'Engineering',
      value: progress.engineering.branch,
    });
  for (const option of session.equipmentOptions) {
    const kind = stationEquipmentIds.find((id) => id === option.id);
    const effects = kind
      ? equipmentBenefits(
        kind,
        Math.min(option.level, equipmentMaxLevel - 1),
        progress.skills.find((skill) => skill.skill === 'farming')?.speed ?? 1,
        world.fixtures.some((fixture) => fixture.id === 'advancedProbeCradle'),
      )
      : [];
    const performance = effects
      .filter((effect) => effect.before !== undefined)
      .map(
        (effect) =>
          `${effect.label}: ${option.level === equipmentMaxLevel ? effect.after : effect.before}`,
      )
      .join(' · ');
    const point = feedbackPoint(
      world,
      option.id === 'smelter'
        ? 'furnace'
        : option.id === 'greenhouse'
          ? 'garden'
          : option.id === 'probe'
            ? 'probeCradle'
            : 'craftBench',
    );
    facts.push({
      key: 'equipment:' + option.id,
      kind: 'upgrade',
      label: feedbackName(option.id),
      value: option.level,
      detail:
        `${performance || equipmentSpeed(option.level).toFixed(2) + '× speed'} · ${option.benefit}` +
        (option.id === 'smelter' && option.level >= 20
          ? ' · Titanium smelting available'
          : option.id === 'smelter' && option.level >= 10
            ? ' · Copper smelting available'
            : ''),
      ...(point ? { position: point } : {}),
    });
  }
  for (const machine of session.industry.installed) {
    if (!machine.installed) continue;
    const performance = machineBenefits(
      machine.kind,
      machine.level,
      machine.level,
      !machine.id.startsWith('machine:'),
    )
      .filter((effect) => effect.label !== 'Output')
      .map((effect) => effect.label + ': ' + effect.after)
      .join(' · ');
    if (machine.robotRole || /Bot|Drone|Droid/.test(machine.kind))
      facts.push({
        key: 'robot:' + machine.id,
        kind: 'robot',
        label: machine.kind,
        value: machine.health > 0,
        detail: 'Ready for assigned work',
      });
    facts.push({
      key: 'machine:' + machine.id,
      kind: machine.installed ? 'upgrade' : 'installation',
      label: machine.kind,
      value: machine.installed ? machine.level : 0,
      detail:
        performance ||
        `${Math.round(session.industry.operatingEfficiency(machine) * 100)}% operating efficiency`,
      position: {
        x: (machine.point.x + machine.width / 2) * 16,
        y: (machine.point.y + machine.height / 2) * 16,
      },
    });
  }
  if (session.mining) {
    const mining = session.mining.readout;
    facts.push(
      {
        key: 'equipment:cannon',
        kind: 'upgrade',
        label: 'Mining cannon',
        value: mining.cannon.level,
        detail: `${session.mining.cannon.settings.range} px range`,
        position: feedbackPoint(world, 'miningCannon') ?? session.travel.feet,
      },
      {
        key: 'equipment:magnet',
        kind: 'upgrade',
        label: 'Magnetic collector',
        value: mining.collector.level,
        detail: `${mining.collector.range} px range · ${mining.collector.unloadBatch} per unload`,
        position: feedbackPoint(world, 'collectorIntake') ?? session.travel.feet,
      },
    );
  }
  facts.push(
    { key: 'equipment:computer', kind: 'upgrade', label: 'Work PC', value: session.director.level },
    {
      key: 'equipment:radar',
      kind: 'upgrade',
      label: 'Radar',
      value: session.systems.universe.radarLevel,
    },
    {
      key: 'online:work',
      kind: 'computer',
      label: 'Work PC',
      value: session.workPcAvailable,
      detail: 'Manage work orders',
    },
    {
      key: 'online:build',
      kind: 'computer',
      label: 'Build PC',
      value: session.constructionAvailable,
      detail: 'Construction and equipment upgrades',
    },
    {
      key: 'online:pip',
      kind: 'robot',
      label: 'Pip',
      value: session.botAvailable,
      detail: 'Transport and assigned building work',
    },
  );
  for (const room of world.rooms) {
    if (
      room.id.startsWith('module-') ||
      room.id === 'main-corridor' ||
      room.id === 'cockpit' ||
      room.id === 'engine'
    )
      continue;
    facts.push({
      key: 'room:' + room.id,
      kind: 'room',
      label: roomNameFor(world, room.id),
      value: !world.lockedRooms?.has(room.id),
      position: { x: (room.x + room.width / 2) * 16, y: (room.y + room.height / 2) * 16 },
    });
  }
  for (const section of session.builtSections)
    facts.push({
      key: 'built:' + section.id,
      kind: 'installation',
      label: section.label,
      value: true,
      detail: 'Assembly complete · new section is ready',
    });
  for (const id of session.industry.learned) {
    const tech = technologies.find((entry) => entry.id === id);
    if (tech)
      facts.push({
        key: 'technology:' + id,
        kind: 'research',
        label: tech.name,
        value: true,
        detail: tech.unlocks.length ? 'Unlocked: ' + tech.unlocks.join(', ') : tech.trigger,
      });
  }
  const probe = session.probeReadout;
  const drone = session.droneReadout;
  if (session.industryDrones.present)
    for (const unit of session.industryDrones.readout)
      facts.push(
        {
          key: 'launch:' + unit.id,
          kind: 'launch',
          label: unit.kind,
          value: unit.phase === 'outbound' ? 'Departing' : false,
        },
        {
          key: 'return:' + unit.id,
          kind: 'expedition',
          label: unit.kind + ' missions',
          value: unit.completed,
          detail: 'Recovered cargo delivered to storage',
        },
      );
  facts.push(
    {
      key: 'power:installed',
      kind: 'connection',
      label: 'Installed power equipment',
      value: session.industry.generation > 0,
      detail: `${session.industry.generation} W generation available`,
    },
    {
      key: 'online:humanoid',
      kind: 'robot',
      label: 'Humanoid',
      value: session.restoration.humanoidInstalled,
    },
    {
      key: 'engineering:path',
      kind: 'branch',
      label: 'Engineering paths',
      value: progress.engineering.unlocked,
      major: true,
      detail: 'Choose Shipwright or Installer in Skills',
    },
  );
  facts.push(
    {
      key: 'probe:launch',
      kind: 'launch',
      label: 'Mining probe',
      value: probe?.status === 'Outbound flight' ? 'Departing' : false,
    },
    {
      key: 'probe:return',
      kind: 'expedition',
      label: 'Probe missions completed',
      value: probe?.completed ?? 0,
      detail: 'Returned cargo delivered · surveys recorded in Discovery',
    },
    {
      key: 'drone:launch',
      kind: 'launch',
      label: 'Mining drone',
      value: drone?.phase === 'outbound' ? 'Departing' : false,
    },
    {
      key: 'drone:return',
      kind: 'expedition',
      label: 'Drone missions completed',
      value: drone?.completed ?? 0,
      detail: 'Recovered cargo delivered to storage',
    },
  );
  for (const sample of session.alienReadout.samples) {
    facts.push(
      {
        key: 'analyzed:' + sample.id,
        kind: 'analysis',
        label: sample.name,
        value: sample.analyzed,
        detail: `Activating this specimen gives +${sample.bonus}% ${sample.stat}`,
      },
      {
        key: 'active-sample:' + sample.id,
        kind: 'branch',
        label: sample.name,
        value: sample.active,
        detail: `+${sample.bonus}% ${sample.stat}`,
      },
    );
  }
  const meal = session.foodReadout.meal;
  if (meal)
    for (const person of ['callum', 'ellie'] as const)
      facts.push({
        key: 'meal:' + person,
        kind: 'family',
        label: feedbackName(person) + ' enjoyed a meal',
        value: meal.consumed[person],
        detail: `+${person === 'callum' ? meal.callumBonusPercent : meal.ellieBonusPercent}% meal bonus`,
      });
  facts.push(
    {
      key: 'ellie:activity',
      kind: 'family',
      label: 'Ellie',
      value: session.ellie.activity,
      position: session.ellie.feet,
    },
    {
      key: 'navigation:orbit',
      kind: 'navigation',
      label: 'Orbit established',
      value: session.systems.orbitTarget
        ? (session.systems.target(session.systems.orbitTarget)?.name ?? 'Stable orbit')
        : false,
    },
  );
  return facts;
}
