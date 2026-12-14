import {
  homePoint,
  stationFor,
} from '../content/home.ts';
import type {
  Actor,
} from './actor.ts';
import {
  type EllieGame,
  ellieGames,
  type ElliePlayVisual,
  isPlayFloor,
  playLap,
  playsInLaps,
} from './elliePlay.ts';
import {
  type Destination,
  Journey,
} from './journey.ts';
import {
  contains,
  type Fixture,
  type FloorTile,
  isWalkable,
  tileKey,
} from './ship.ts';
import type {
  GameState,
} from './world.ts';

export type ChildActivity =
  | 'bunk'
  | 'childStool'
  | 'desk'
  | 'ellie'
  | 'garden'
  | 'wash'
  | 'television'
  | 'childPilotSeat'
  | 'homeVisit';

type PlayState = {
  id: EllieGame;
  origin: FloorTile;
  step: number;
  elapsed: number | null;
};

type Sighting = { name: string; reaction: string; elapsed: number };

const playRooms = ['cabin', 'kitchen'] as const;

const goals: Record<ChildActivity, Destination> = {
  homeVisit: { id: 'homeVisit', tiles: [], facing: 'north' },
  bunk: { id: 'bunk', tiles: [{ x: 14, y: 4 }], facing: 'west' },
  childPilotSeat: { id: 'childPilotSeat', tiles: [], facing: 'east' },
  childStool: { id: 'childStool', tiles: [], facing: 'north' },
  desk: { id: 'desk', tiles: [{ x: 24, y: 9 }], facing: 'north' },
  ellie: { id: 'ellie', tiles: [{ x: 14, y: 14 }], facing: 'east' },
  garden: { id: 'garden', tiles: [{ x: 14, y: 15 }], facing: 'west' },
  television: { id: 'television', tiles: [{ x: 14, y: -1 }], facing: 'north' },
  wash: { id: 'wash', tiles: [{ x: 15, y: 14 }], facing: 'east' },
};

export class EllieRoutine {
  readonly travel: Journey;
  private goalId: ChildActivity = 'garden';
  private homeStation: Fixture['id'] | null = null;
  private currentPlay: PlayState | null = null;
  private sighting: Sighting | null = null;
  private keepsakeMoment: { name: string; elapsed: number; viewed: number } | null = null;

  constructor(world: GameState, actor?: Actor) {
    this.travel = new Journey(
      world,
      actor ?? {
        id: 'ellie',
        name: 'Ellie',
        speed: 1.5,
        position: world.starterDeck
          ? (stationFor('ellie', world)?.tiles[0] ?? world.astronaut.position)
          : { x: 14, y: 14 },
      },
    );
    this.travel.go(this.destination('garden'));
  }

  snapshot() {
    const play = this.currentPlay;
    return {
      goalId: this.goalId,
      ...(this.homeStation ? { homeStation: this.homeStation } : {}),
      travel: this.travel.snapshot(),
      ...(play ? { play: { ...play, origin: { ...play.origin } } } : {}),
      ...(this.sighting ? { sighting: { ...this.sighting } } : {}),
    };
  }

  restore(saved: ReturnType<EllieRoutine['snapshot']>): void {
    if (!Object.hasOwn(goals, saved.goalId)) throw new Error('Invalid Ellie activity');
    this.homeStation = saved.homeStation ?? null;
    if (
      (saved.goalId === 'homeVisit') !== !!this.homeStation ||
      (this.homeStation && !this.homeDestination(this.homeStation))
    )
      throw new Error('Invalid home visit');
    if (
      saved.goalId === 'homeVisit' &&
      saved.travel.order &&
      JSON.stringify(saved.travel.order) !==
        JSON.stringify(this.homeDestination(this.homeStation as Fixture['id']))
    )
      throw new Error('Invalid home route');
    this.validatePlay(saved);
    const sighting = saved.sighting;
    if (
      (saved.goalId === 'childPilotSeat') !== !!sighting ||
      (sighting &&
        (!this.travel.ship.starterDeck ||
          saved.play !== undefined ||
          typeof sighting.name !== 'string' ||
          !sighting.name ||
          sighting.name.length > 90 ||
          typeof sighting.reaction !== 'string' ||
          !sighting.reaction ||
          sighting.reaction.length > 240 ||
          !Number.isFinite(sighting.elapsed) ||
          sighting.elapsed < 0 ||
          sighting.elapsed >= 14 ||
          saved.travel.order?.id !== 'childPilotSeat' ||
          saved.travel.order.tiles.length !== 1 ||
          !this.destination('childPilotSeat').tiles.some(
            ({ x, y }) =>
              x === saved.travel.order?.tiles[0]?.x && y === saved.travel.order?.tiles[0]?.y,
          )))
    )
      throw new Error('Invalid wildlife observation');
    this.keepsakeMoment = null;
    this.goalId = saved.goalId;
    this.travel.restore(saved.travel);
    this.currentPlay = saved.play ? { ...saved.play, origin: { ...saved.play.origin } } : null;
    this.sighting = sighting ? { ...sighting } : null;
  }

  get watchingKeepsake(): boolean {
    return this.keepsakeMoment !== null;
  }
  admireKeepsake(name: string): boolean {
    if (
      !this.travel.ship.starterDeck ||
      !this.canReach('garden') ||
      this.currentPlay ||
      this.sighting
    )
      return false;
    this.setActivity('garden');
    this.keepsakeMoment = { name: name.slice(0, 120), elapsed: 0, viewed: 0 };
    return true;
  }
  get feet(): FloorTile {
    return this.travel.feet;
  }

  get arrived(): boolean {
    return this.travel.state === 'arrived';
  }

  get homeFurniture(): Fixture['id'] | null {
    return this.homeStation;
  }
  get goal(): ChildActivity {
    return this.goalId;
  }

  get isPlaying(): boolean {
    return this.currentPlay !== null;
  }

  get play(): ElliePlayVisual | undefined {
    const play = this.currentPlay;
    return play && play.elapsed !== null ? { id: play.id, elapsed: play.elapsed } : undefined;
  }

  get wildlifeReaction(): string | null {
    return this.arrived ? (this.sighting?.reaction ?? null) : null;
  }

  get watchingWildlife(): boolean {
    return this.sighting !== null;
  }

  watchWildlife(name: string, reaction: string): boolean {
    if (!this.travel.ship.starterDeck || this.sighting || !this.canReach('childPilotSeat'))
      return false;
    this.setActivity('childPilotSeat');
    this.sighting = { name, reaction, elapsed: 0 };
    return true;
  }

  get activity(): string {
    if (this.travel.state === 'blocked') return 'Waiting for a clear path';
    if (this.keepsakeMoment)
      return (this.arrived ? 'Admiring ' : 'Coming to see ') + this.keepsakeMoment.name;
    if (this.currentPlay) {
      const label = ellieGames[this.currentPlay.id].label;
      return this.currentPlay.elapsed === null ? 'Walking · ' + label : label;
    }
    if (!this.arrived)
      return (
        'Walking · ' +
        (stationFor(
          this.goalId === 'homeVisit'
            ? (this.homeStation ?? 'ellie')
            : this.goalId === 'wash'
              ? 'sink'
              : this.goalId,
          this.travel.ship,
        )?.name ?? 'Aboard')
      );
    switch (this.goalId) {
      case 'homeVisit':
        return 'Exploring her home';
      case 'bunk':
        return 'In bed';
      case 'childPilotSeat':
        return 'Watching ' + (this.sighting?.name ?? 'space');
      case 'childStool':
        return 'At the dining stool';
      case 'desk':
        return 'Watching the computer';
      case 'ellie':
        return 'Playing';
      case 'wash':
        return 'Getting ready for bed';
      case 'garden':
        return 'Tending her plants';
      case 'television':
        return 'Watching television';
    }
  }

  private homeDestination(id: Fixture['id']): Destination | null {
    const fixture = this.travel.ship.fixtures.find((entry) => entry.id === id);
    const station = stationFor(id, this.travel.ship);
    if (
      !fixture?.machine ||
      !fixture.machine.installed ||
      fixture.machine.enabled === false ||
      fixture.machine.health <= 0 ||
      !['Toy Shelf', 'Family Picture', 'Sofa', 'Telescope', 'Wall Screen'].includes(
        fixture.machine.name,
      ) ||
      !station
    )
      return null;
    const room = this.travel.ship.rooms.find((entry) => contains(entry, fixture));
    if (
      !room ||
      (!['cabin', 'kitchen'].includes(room.id) &&
        !room.moduleKind?.startsWith('industry-family') &&
        !['industry-cabin', 'industry-observation-room', 'industry-greenhouse'].includes(
          room.moduleKind ?? '',
        ))
    )
      return null;
    const at = station.tiles[0];
    if (!at) return null;
    const tiles = [
      { x: at.x - 1, y: at.y },
      { x: at.x + 1, y: at.y },
      { x: at.x, y: at.y + 1 },
      { x: at.x, y: at.y - 1 },
    ].filter((point) => contains(room, point) && isWalkable(this.travel.ship, point));
    return tiles.length ? { id: 'homeVisit', tiles, facing: station.facing } : null;
  }
  visitHome(id: Fixture['id']): boolean {
    const goal = this.homeDestination(id);
    if (!goal || !this.travel.canReach(goal)) return false;
    this.currentPlay = null;
    this.sighting = null;
    this.homeStation = id;
    this.goalId = 'homeVisit';
    this.travel.go(goal);
    return true;
  }
  private destination(id: ChildActivity): Destination {
    if (id === 'homeVisit')
      return this.homeStation
        ? (this.homeDestination(this.homeStation) ?? goals.homeVisit)
        : goals.homeVisit;
    if (this.travel.ship.starterDeck) {
      const station = stationFor(id === 'wash' ? 'sink' : id, this.travel.ship);
      if (station) {
        const tiles =
          id === 'desk'
            ? station.tiles.map((point) => ({ ...point, x: point.x + 1 }))
            : station.tiles;
        return { ...goals[id], tiles, facing: station.facing };
      }
    }
    if (id === 'desk' && this.travel.ship.layoutId === 'home-v4')
      return { ...goals.desk, tiles: [{ x: 66, y: 8 }] };
    if (id === 'childStool') {
      return stationFor(id, this.travel.ship) ?? goals.childStool;
    }
    const room =
      id === 'bunk' || id === 'television' ? 'cabin' : id === 'desk' ? 'workshop' : 'kitchen';
    const goal = goals[id];
    return { ...goal, tiles: goal.tiles.map((point) => homePoint(this.travel.ship, room, point)) };
  }

  canReach(id: ChildActivity): boolean {
    return this.travel.canReach(this.destination(id));
  }

  setActivity(id: ChildActivity): void {
    if (id !== 'garden') this.keepsakeMoment = null;
    if (this.goalId === id && !this.currentPlay) return;
    this.currentPlay = null;
    this.sighting = null;
    this.goalId = id;
    if (id !== 'homeVisit') this.homeStation = null;
    this.travel.go(this.destination(id));
  }

  startPlay(id: EllieGame): boolean {
    const origin = id === 'jump-bunk' ? this.destination('bunk').tiles[0] : this.findPlayFloor();
    if (!origin) return false;
    const play = { id, origin, step: 0, elapsed: null };
    const destination = this.playDestination(play);
    if (!this.travel.canReach(destination)) return false;
    this.sighting = null;
    this.currentPlay = play;
    this.goalId = 'ellie';
    this.travel.go(destination);
    return true;
  }

  stopPlay(): void {
    if (this.currentPlay) this.setActivity('ellie');
  }

  tick(seconds: number): void {
    if (this.keepsakeMoment) {
      this.keepsakeMoment.elapsed += seconds;
      if (this.arrived) this.keepsakeMoment.viewed += seconds;
      if (
        this.travel.state === 'blocked' ||
        this.keepsakeMoment.elapsed >= 30 ||
        this.keepsakeMoment.viewed >= 8
      )
        this.keepsakeMoment = null;
    }
    const play = this.currentPlay;
    const lapping = !!play && playsInLaps(play.id);
    this.travel.tick(lapping && play.elapsed !== null ? seconds * 1.65 : seconds);
    if (this.sighting) {
      if (this.arrived) this.sighting.elapsed += seconds;
      if (this.sighting.elapsed >= 14 || this.travel.state === 'blocked') this.setActivity('ellie');
    }
    if (!play) return;
    if (this.travel.state === 'blocked') {
      this.stopPlay();
      return;
    }
    if (play.elapsed === null && !this.arrived) return;
    play.elapsed = (play.elapsed ?? 0) + seconds;
    if (play.elapsed >= ellieGames[play.id].seconds) {
      this.stopPlay();
    } else if (lapping && this.arrived) {
      play.step = (play.step + 1) % playLap.length;
      this.travel.go(this.playDestination(play));
    }
  }

  private findPlayFloor(): FloorTile | undefined {
    const { ship } = this.travel;
    for (const id of playRooms) {
      const room = ship.rooms.find((entry) => entry.id === id);
      if (!room) continue;
      const tiles = new Set<string>();
      for (let y = room.y; y < room.y + room.height - 1; y++) {
        for (let x = room.x; x < room.x + room.width - 1; x++) {
          const origin = { x, y };
          if (isPlayFloor(ship, room, origin)) tiles.add(tileKey(origin));
        }
      }
      const nearest = this.travel.findRoute(tiles)?.at(-1);
      if (nearest) return nearest;
    }
    return undefined;
  }

  private playDestination(play: PlayState): Destination {
    const { x, y, facing } = playLap[play.step] ?? playLap[0];
    return {
      id: 'ellie',
      tiles: [{ x: play.origin.x + x, y: play.origin.y + y }],
      facing: play.id === 'jump-bunk' ? this.destination('bunk').facing : facing,
    };
  }

  private validatePlay({ play, goalId, travel }: ReturnType<EllieRoutine['snapshot']>): void {
    if (play === undefined) return;
    if (
      !play?.origin ||
      !Object.hasOwn(ellieGames, play.id) ||
      goalId !== 'ellie' ||
      !Number.isInteger(play.step) ||
      play.step < 0 ||
      play.step >= (playsInLaps(play.id) ? playLap.length : 1) ||
      (play.elapsed === null
        ? play.step !== 0
        : !Number.isFinite(play.elapsed) ||
          play.elapsed < 0 ||
          play.elapsed >= ellieGames[play.id].seconds)
    ) {
      throw new Error('Invalid Ellie play activity');
    }
    const savedTile = travel.order?.tiles[0];
    const destination = this.playDestination(play);
    const { ship } = this.travel;
    const validOrigin =
      play.id === 'jump-bunk'
        ? this.destination('bunk').tiles.some((tile) => tileKey(tile) === tileKey(play.origin))
        : ship.rooms.some(
          (room) =>
            (room.id === 'cabin' || room.id === 'kitchen') &&
              isPlayFloor(ship, room, play.origin),
        );
    if (
      !validOrigin ||
      travel.order?.id !== destination.id ||
      travel.order.facing !== destination.facing ||
      travel.order.tiles.length !== 1 ||
      !savedTile ||
      !destination.tiles.some((tile) => tileKey(tile) === tileKey(savedTile))
    ) {
      throw new Error('Invalid Ellie play destination');
    }
  }
}
