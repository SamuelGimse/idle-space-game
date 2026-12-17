import {
  type EllieGame,
  ellieGames,
} from '../sim/elliePlay.ts';
import {
  type FamilyEventId,
  familyEvents,
} from '../sim/family.ts';

export type Moment = { id: FamilyEventId; day: number; clock: string; title: string };
type Home = {
  survival?: object;
  time: number;
  bays?: Bay[];
  archive?: string[];
  firstTrips?: number[];
};
export const daySeconds = 36 * 60;
// The first view is breakfast's end, with the pilot in his chair and Ellie already playing.
const start = 240;
const clockStops = [
  [0, 360],
  [120, 420],
  [240, 480],
  [660, 720],
  [840, 840],
  [1200, 1080],
  [1440, 1200],
  [1500, 1230],
  [2160, 1800],
] as const;
export function shipClock(t: number) {
  const minute =
    clockStops.reduce((value, [stop, h], i) => {
      const end = clockStops[i + 1];
      return end && t >= stop && t < end[0]
        ? Math.floor(h + ((t - stop) * (end[1] - h)) / (end[0] - stop))
        : value;
    }, 360) % 1440;
  return (
    String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
  );
}
const east = Math.PI / 2,
  west = -east,
  north = Math.PI;
// x, y, heading and height of the walking surface in local hull coordinates.
const places = {
  helm: [126, 0, east, 1],
  coPilot: [111, -7, east, 1],
  console: [149, -16, -0.18, 1],
  booster: [128, -21, east, 1],
  glass: [148, 14, 2.15, 1],
  step: [161, 7, 2.18, 4],
  mat: [31, 3, 0, 2],
  left: [14, 3, east, 2],
  right: [46, 3, west, 2],
  desk: [-35, 21, north, 1],
  shelf: [-13, 11, north, 1],
  sink: [-18, 4, 0, 1],
  reactor: [-89, 0, west, 1],
  locker: [-65, 7, north, 1],
  pod: [-42, -8, 0, 1],
  TV: [99, -8, 0, 1],
  screen: [109, -9, 0, 1],
  table: [66, -2, east, 1],
  stool: [84, -2, west, 1],
  bedside: [5, 4, 2.7, 1],
  bunk: [15, 22, 0, 16],
  bed: [43, 13, 0, 16],
  book: [32, 5, 2.82, 2],
  plants: [106, 23, north, 1],
  fern: [93, 20, 2.53, 1],
} as const;
type Place = keyof typeof places;
type Act =
  | EllieGame
  | 'sleep'
  | 'sit'
  | 'pilot'
  | 'work'
  | 'read'
  | 'drink'
  | 'eat'
  | 'wash'
  | 'water'
  | 'plant'
  | 'pick'
  | 'inspect'
  | 'knit'
  | 'wave'
  | 'kneel'
  | 'watch'
  | 'lift'
  | 'point'
  | 'play'
  | 'carry'
  | 'walk'
  | 'wake'
  | 'reach'
  | 'film'
  | 'help'
  | 'build'
  | 'invite'
  | 'rest'
  | 'friend';
type Cue = { at: number; place: Place; act: Act; label: string; event?: FamilyEventId };
const dad: Cue[] = [],
  kid: Cue[] = [];
function callum(at: number, place: Place, act: Act, label: string) {
  dad.push({ at, place, act, label });
}
function ellie(at: number, place: Place, act: Act, label: string) {
  kid.push({ at, place, act, label });
}
function together(
  at: number,
  place: Place,
  act: Act,
  child: Place,
  play: Act,
  label: string,
  event?: FamilyEventId,
) {
  const shared = event ? { event } : {};
  dad.push({ at, place, act, label, ...shared });
  kid.push({ at, place: child, act: play, label, ...shared });
}
function game(at: number, act: EllieGame, place: Place = 'mat') {
  ellie(at, place, act, ellieGames[act].label);
}
function helm(at: number) {
  callum(at, 'helm', 'pilot', 'At the controls');
}

// Morning, breakfast and the first watch.
callum(0, 'bed', 'wake', 'Getting up');
callum(14, 'table', 'drink', 'Morning coffee');
callum(46, 'reactor', 'inspect', 'Checking coolant');
helm(78);
ellie(0, 'bunk', 'sleep', 'Sleeping');
ellie(120, 'bunk', 'wake', 'Waking up with Bun');
ellie(132, 'left', 'reach', 'Putting on her sweater');
ellie(149, 'stool', 'drink', 'Finding the yellow cup');
together(172, 'glass', 'drink', 'step', 'drink', 'Two cups at the glass');
together(205, 'table', 'eat', 'stool', 'eat', 'Sharing toast');
helm(232);
game(240, 'football', 'left');
game(259, 'run-circle');
game(277, 'paper-plane');
game(296, 'draw', 'desk');
callum(315, 'locker', 'work', 'Repairing the supply rack');
ellie(318, 'bunk', 'play', 'The bunk ferry');
together(340, 'right', 'invite', 'left', 'wave', 'Ticket, please');
together(368, 'right', 'wave', 'left', 'wave', 'Two knocks, one back');
helm(384);
ellie(386, 'step', 'reach', 'Drawing ears on the glass');
ellie(410, 'booster', 'sit', 'A seat for Bun');
ellie(430, 'mat', 'play', 'Catching the light');
game(448, 'fly');
together(467, 'coPilot', 'point', 'booster', 'pilot', 'Who’s flying?');
together(493, 'glass', 'lift', 'step', 'point', 'Finding the same star');
callum(522, 'console', 'work', 'Testing the radio');
ellie(524, 'fern', 'kneel', 'Treasure dig');
ellie(544, 'fern', 'plant', 'Planting a seed');
ellie(564, 'fern', 'water', 'Little rain');
ellie(581, 'fern', 'inspect', 'Measuring a sprout');
callum(585, 'desk', 'work', 'Updating the log');
ellie(598, 'fern', 'pick', 'Brushing the flowers');
together(616, 'plants', 'water', 'fern', 'water', 'Watering together');
together(638, 'plants', 'pick', 'fern', 'pick', 'Picking the first tomato');
// Lunch, the V1 play break, a short nap and a project.
together(660, 'table', 'eat', 'stool', 'eat', 'Three places for lunch');
ellie(692, 'stool', 'play', 'Sailing toast in soup');
callum(695, 'sink', 'wash', 'Doing the dishes');
together(705, 'right', 'kneel', 'left', 'football', 'Play break', 'play-break');
together(733, 'right', 'dance', 'left', 'dance', 'Dancing together');
helm(763);
ellie(766, 'bunk', 'sleep', 'Afternoon nap');
ellie(843, 'bunk', 'wake', 'Finding her slippers');
game(858, 'jump-bunk', 'bunk');
ellie(875, 'right', 'build', 'A cardboard television');
ellie(899, 'screen', 'film', 'Cartoon captain');
callum(923, 'pod', 'inspect', 'Inspecting the pod lock');
ellie(940, 'left', 'build', 'Stacking a pocket museum');
ellie(965, 'right', 'build', 'Building the toy rover');
together(990, 'left', 'work', 'right', 'point', 'Hold the light');
together(1018, 'left', 'work', 'right', 'help', 'Fixing the crooked wheel');
callum(1048, 'reactor', 'work', 'Servicing the power unit');
ellie(1049, 'shelf', 'wave', 'Waving to Pip');
game(1063, 'bubbles');
game(1083, 'hopscotch');
game(1102, 'teddy-tea', 'right');
ellie(1125, 'fern', 'pick', 'Collecting tomatoes');
together(1147, 'sink', 'wash', 'shelf', 'wash', 'Washing muddy hands', 'help-ellie');
together(1173, 'table', 'eat', 'stool', 'eat', 'Supper');
// Evening. Later days remember the runaway yarn and the visitor in the mitten.
callum(1200, 'desk', 'knit', 'Knitting');
ellie(1200, 'left', 'invite', 'The runaway ball of yarn');
game(1229, 'sing');
game(1248, 'dance');
callum(1250, 'desk', 'rest', 'Dozing in the chair');
ellie(1266, 'shelf', 'help', 'Pulling up Dad’s blanket');
ellie(1288, 'right', 'friend', 'The moving mitten');
ellie(1307, 'step', 'friend', 'Four eyes at the glass');
ellie(1329, 'left', 'friend', 'A private concert');
together(1350, 'TV', 'film', 'screen', 'film', 'One more episode');
together(1404, 'TV', 'lift', 'screen', 'rest', 'Sleepy cuddles');
together(1417, 'bedside', 'carry', 'bunk', 'carry', 'The long walk to bed');
ellie(1440, 'bunk', 'reach', 'Finding both ears');
callum(1440, 'bedside', 'watch', 'Turning on the night light');
ellie(1452, 'bunk', 'read', 'Reading to Bun');
together(1468, 'bedside', 'read', 'bunk', 'read', 'A page each', 'ellie-bedtime');
together(1490, 'bedside', 'wave', 'bunk', 'wave', 'Goodnight', 'ellie-bedtime');
ellie(1500, 'bunk', 'sleep', 'Sleeping');
callum(1500, 'sink', 'wash', 'Rinsing the cups');
callum(1533, 'pod', 'inspect', 'Closing the cargo log');
helm(1560);
callum(1642, 'reactor', 'inspect', 'Night rounds');
callum(1690, 'desk', 'read', 'Reading');
callum(1740, 'bed', 'sleep', 'Sleeping');

export function dayTime(time: number) {
  const elapsed = time + start;
  return { day: Math.floor(elapsed / daySeconds) + 1, t: elapsed % daySeconds };
}
function timeline(child: boolean) {
  return child ? kid : dad;
}
function indexAt(list: Cue[], t: number) {
  return list.findLastIndex((c) => c.at <= t);
}
function entry<T>(items: readonly T[], index: number) {
  const item = items[index];
  if (item === undefined) throw new Error('Invalid family schedule index');
  return item;
}
export function agenda(time: number, child: boolean) {
  const { t } = dayTime(time),
    list = timeline(child),
    i = indexAt(list, t);
  return Array.from({ length: 4 }, (_, n) => {
    const c = entry(list, (i + n) % list.length);
    return { clock: shipClock(c.at), label: c.label };
  });
}

type Waypoint = { x: number; y: number; z: number };
const ease = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};
const blend = (a: number, b: number, t: number) => a + (b - a) * t;
export function turnToward(a: number, b: number, t: number) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
}
import {
  aftLength,
  type Bay,
} from './layout.ts';
function point(place: Place, length = 0): Waypoint {
  const [x, y, , z] = places[place];
  return { x: place === 'reactor' ? x - length : x, y, z };
}
function approach(place: Place, child: boolean, length: number): Waypoint[] {
  const p = point(place, length);
  const lane = { x: p.x, y: child ? 5 : -4, z: 1 };
  if (place === 'booster') return [{ x: 104, y: lane.y, z: 1 }, { x: 108, y: -21, z: 1 }, p];
  if (place === 'helm')
    return [{ x: 106, y: lane.y, z: 1 }, { x: 114, y: 17, z: 1 }, { x: 126, y: 16, z: 1 }, p];
  if (place === 'glass' || place === 'step' || place === 'console') {
    const y = place === 'console' ? -17 : 17;
    return [{ x: 107, y: lane.y, z: 1 }, { x: 112, y, z: 1 }, { x: 140, y, z: 1 }, p];
  }
  return [lane, p];
}
function route(from: Place, to: Place, child: boolean, extension: number) {
  const points =
    from === to
      ? [point(to, extension)]
      : [...approach(from, child, extension).reverse(), ...approach(to, child, extension)];
  const segments = points.flatMap((b, i) => {
    const a = points[i - 1];
    if (!a) return [];
    const length = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    return length < 0.01
      ? []
      : [{ a, b, length, heading: Math.atan2(b.y - a.y, b.x - a.x) + east }];
  });
  const length = segments.reduce((n, s) => n + s.length, 0);
  return { segments, length };
}
function compile(child: boolean, extension = 0) {
  const list = timeline(child);
  return list.map((cue, i) => {
    const prev = entry(list, (i + list.length - 1) % list.length);
    const path = route(prev.place, cue.place, child, extension);
    const duration = Math.min(
      (list[i + 1]?.at ?? daySeconds) - cue.at - 1,
      path.length / (child ? 25 : 29),
    );
    return { cue, prev, path, duration, until: list[i + 1]?.at ?? daySeconds };
  });
}
const routes = Array.from({ length: 8 }, (_, i) => compile(false, i * 72));
const childRoute = compile(true);
function seated(c: Cue) {
  return (
    c.act === 'sit' ||
    c.act === 'pilot' ||
    c.act === 'film' ||
    c.act === 'eat' ||
    c.place === 'desk' ||
    c.place === 'stool' ||
    (c.place === 'table' && c.act === 'drink') ||
    c.act === 'wake' ||
    (c.place === 'bunk' && c.act !== 'sleep' && c.act !== 'jump-bunk')
  );
}
function solo(g: Home, child: boolean) {
  const { day, t } = dayTime(g.time);
  if (g.survival) {
    const place: 'booster' | 'helm' = child ? 'booster' : 'helm';
    return {
      ...point(place),
      z: places[place][3] + (child ? 6 : 4.5),
      heading: east,
      place,
      act: 'pilot' as Act,
      activity: child ? 'Co-pilot' : 'At the controls',
      event: undefined,
      walk: 0,
      pace: 0,
      rest: 0,
      sit: 1,
      phase: g.time,
      day,
      t,
      hop: 0,
      at: 0,
      travel: 1,
    };
  }
  const length = g.bays ? aftLength(g.bays) : 0;
  const { cue, prev, path, duration, until } = entry(
    child ? childRoute : entry(routes, length / 72),
    indexAt(timeline(child), t),
  );
  const elapsed = t - cue.at,
    travel = duration > 0 ? Math.min(1, elapsed / duration) : 1;
  const walk = travel < 1 ? travel : 0;
  const phase = Math.max(0, elapsed - duration);
  let { x, y, z } = point(cue.place, length);
  let heading = places[cue.place][2] as number;
  const onFoot = travel < 1;
  const departure = ease(elapsed / 0.72),
    arrival = ease((elapsed - duration) / 0.72);
  const rest = (prev.act === 'sleep' ? 1 - departure : 0) + (cue.act === 'sleep' ? arrival : 0);
  const sit = (seated(prev) ? 1 - departure : 0) + (seated(cue) ? arrival : 0);
  const pace = onFoot ? Math.min(ease(elapsed / 0.32), ease((duration - elapsed) / 0.32)) : 0;
  let act: Act = onFoot ? 'walk' : cue.act;
  let activity = cue.label;
  if (onFoot) {
    let d = path.length * travel;
    for (const [i, seg] of path.segments.entries()) {
      if (d <= seg.length) {
        const u = d / seg.length;
        x = blend(seg.a.x, seg.b.x, u);
        y = blend(seg.a.y, seg.b.y, u);
        z = blend(seg.a.z, seg.b.z, u);
        const before = path.segments[i - 1],
          after = path.segments[i + 1];
        const incoming = before
          ? turnToward(before.heading, seg.heading, 0.5)
          : places[prev.place][2];
        const outgoing = after ? turnToward(seg.heading, after.heading, 0.5) : places[cue.place][2];
        heading = turnToward(incoming, seg.heading, ease(d / Math.min(seg.length / 2, 7)));
        heading = turnToward(
          heading,
          outgoing,
          ease(1 - (seg.length - d) / Math.min(seg.length / 2, 7)),
        );

        break;
      }
      d -= seg.length;
    }
  }
  const cycles = (phase * Math.PI) / 3;
  const active = Math.min(ease(phase / 0.85), ease((until - t) / 0.85));
  let hop = 0;
  if (act === 'run-circle' || act === 'fly' || (cue.label === 'Catching the light' && !onFoot)) {
    const a = cycles * 1.7;
    x += Math.sin(a) * 14 * active;
    y += (Math.cos(a) - 1) * 5.2 * active;
    heading = Math.atan2(-5.2 * Math.sin(a), 14 * Math.cos(a)) + east;
  }
  if (act === 'jump-bunk' || act === 'hopscotch' || act === 'dance') {
    const h = (phase * (act === 'dance' ? 1.7 : 1.22)) % 1;
    hop = active * 4 * h * (1 - h) * (act === 'dance' ? 2.4 : act === 'jump-bunk' ? 10 : 6);
    if (act === 'hopscotch') {
      x += Math.sin(cycles * 0.72) * 16 * active;
      heading = east + Math.PI * ease(0.5 - 3 * Math.cos(cycles * 0.72));
    }
    if (act === 'dance') heading += Math.sin(cycles * 3.2) * 0.92;
  }
  if (child && !onFoot && cue.at === 410 && g.archive?.length) {
    activity = 'Watching the recording of ' + g.archive.at(-1)?.split(' · ')[0];
    act = 'point';
  }
  if (child && !onFoot && cue.at === 940 && g.firstTrips?.length) {
    activity = 'Admiring the first delivery medals';
    act = 'inspect';
  }
  if (cue.at === 1200 && child && day > 1) activity = 'Catching the yarn before it rolls';
  if (day > 1 && cue.at === 205) activity = 'An extra breakfast';
  if (day > 1 && cue.at === 1288) activity = 'Visiting the pocket friend';
  if (cue.at === 1417 && !onFoot) act = child ? 'rest' : 'watch';
  if (
    !onFoot &&
    (act === 'fly' ||
      act === 'run-circle' ||
      act === 'hopscotch' ||
      act === 'dance' ||
      cue.at === 430)
  ) {
    heading = turnToward(places[cue.place][2], heading, active);
  }
  const seatLift = (place: Place) =>
    place === 'booster'
      ? 6
      : place === 'helm'
        ? child
          ? 12.4
          : 4.5
        : place === 'desk'
          ? child
            ? 6
            : -1.7
          : place === 'bunk'
            ? -1
            : place === 'table'
              ? -3
              : place === 'stool'
                ? 4
                : child
                  ? -2.3
                  : -7;
  z +=
    (seated(prev) ? (1 - departure) * seatLift(prev.place) : 0) +
    (seated(cue) ? arrival * seatLift(cue.place) : 0);
  z += rest * (child ? 3.1 : 4.7) + hop;
  if ((cue.place === 'bunk' || prev.place === 'bunk') && child) y += rest * 1.6;
  if ((cue.place === 'bed' || prev.place === 'bed') && !child) y += rest * 0.2;
  if (cue.at === 493 && child && !onFoot) z += 9 * arrival;
  return {
    x,
    y,
    z,
    heading,
    act,
    activity,
    event: cue.event,
    place: cue.place,
    walk,
    pace,
    rest,
    sit,
    phase,
    day,
    t,
    hop,
    at: cue.at,
    travel,
  };
}
// Anchor Ellie to Callum through the turn and the whole walk, then ease her down onto the bunk.
export function watch(g: Home, child: boolean) {
  const pose = solo(g, child);
  let cradle = 0;
  if (child && (pose.at === 1404 || pose.at === 1417)) {
    const father = solo(g, false);
    cradle = pose.at === 1404 ? ease((pose.phase - 10) / 2) : 1 - ease(father.phase / 1.6);
    if (cradle > 0) {
      const start = pose.at === 1404 ? pose : point('bunk');
      pose.x = blend(start.x, father.x + 7 * Math.sin(father.heading), cradle);
      pose.y = blend(start.y, father.y - 7 * Math.cos(father.heading), cradle);
      pose.z = blend(start.z, father.z + 15, cradle);
      pose.heading = turnToward(0, father.heading + Math.PI, cradle);
      pose.act = 'carry';
      pose.pace = pose.walk = 0;
    }
  }
  return { ...pose, cradle };
}
// Both actors must have arrived. The second bedtime cue belongs to the same memory.
export function rememberFamily(g: Home & { moments: Moment[] }) {
  if (g.moments.length >= Object.keys(familyEvents).length) return;
  const { day, t } = dayTime(g.time);
  const event = kid[indexAt(kid, t)]?.event;
  if (!event || g.moments.some((m) => m.id === event)) return;
  const dad = watch(g, false),
    ellie = watch(g, true);
  if (dad.event === event && Math.min(dad.phase, ellie.phase) >= familyEvents[event].duration) {
    g.moments.push({ id: event, day, clock: shipClock(t), title: ellie.activity });
  }
}
export type LifePose = ReturnType<typeof watch>;
