import {
  DeepSpace,
  type SurveyContext,
} from './deepSpace.ts';
import type {
  ShipSystems,
} from './flight.ts';
import {
  firstRuinId,
  legacyRuinId,
  type MegaChamber,
  megaChambers,
  type MegaDock,
  megaDock,
  type MegaStructure,
  megaStructure,
  megaStructureChart,
} from './megaStructures.ts';
import type {
  FloorTile,
  Rectangle,
} from './ship.ts';
import {
  distanceToHull,
  rotateShipPoint,
} from './shipGeometry.ts';
import {
  biomeAt,
  planetEnvironment,
  regionAddress,
  stellarObjectsInBounds,
} from './spaceBiomes.ts';
import {
  encounterCatalog,
  encounterSite,
} from './spaceEncounters.ts';
import {
  faunaCatalog,
  faunaSamplePoint,
  type FaunaSampleWork,
  faunaSite,
  validFaunaSample,
} from './spaceFauna.ts';
import {
  sectorSize,
} from './universe.ts';

const dockTolerance = 110;
const introSurveyRadius = 180;
const sampleRange = 300;
const sampleReach = 18;
const chartLimit = 976_560;

function distance(first: FloorTile, second: FloorTile): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function chamberKey(structure: MegaStructure, dock: MegaDock, chamber: MegaChamber): string {
  return ['chamber', structure.id, dock.id, chamber.id].join('|');
}

function surveyPoint(anchor: FloorTile, radius: number, ship: FloorTile): FloorTile {
  const dx = ship.x - anchor.x;
  const dy = ship.y - anchor.y;
  const magnitude = Math.hypot(dx, dy) || 1;
  return { x: anchor.x + (dx * radius) / magnitude, y: anchor.y + (dy * radius) / magnitude };
}

export class DeepSpaceExpedition {
  readonly archive = new DeepSpace();
  private readonly ship: ShipSystems;
  private readonly activeSample: () => FaunaSampleWork | undefined;
  lights = true;
  private radarField:
    { sector: string; lenses: ReturnType<typeof stellarObjectsInBounds> } | undefined;

  constructor(
    ship: ShipSystems,
    activeSample: () => FaunaSampleWork | undefined = () => undefined,
  ) {
    this.ship = ship;
    this.activeSample = activeSample;
  }

  get context(): SurveyContext {
    const position = this.ship.position;
    const sector = `${Math.floor(position.x / sectorSize)}:${Math.floor(position.y / sectorSize)}`;
    if (this.radarField?.sector !== sector) {
      const x = Math.floor(position.x / sectorSize) * sectorSize - sectorSize;
      const y = Math.floor(position.y / sectorSize) * sectorSize - sectorSize;
      this.radarField = {
        sector,
        lenses: stellarObjectsInBounds({ x, y, width: sectorSize * 3, height: sectorSize * 3 }),
      };
    }
    const interference = this.radarField.lenses.some(
      (body) =>
        body.kind === 'gravityLens' && distance(position, body.position) < body.radius * 1.6,
    );
    const sample = this.activeSample();
    return {
      position,
      rareLife: true,
      ...(sample ? { sample } : {}),
      velocity: this.ship.velocity,
      heading: (this.ship.heading * Math.PI) / 2,
      time: this.ship.universe.time,
      radarRange: this.effectiveRadarRange(interference),
      evaGap: (point, radius) =>
        distanceToHull({ x: point.x - position.x, y: point.y - position.y }, this.ship.hull) -
        radius,
      rockAvailable: (id) => this.ship.universe.remaining(id) > 0,
      lights: this.lights,
      hullOffset: this.hullLightPoint,
    };
  }

  private get hullLightPoint(): FloorTile {
    const direction = rotateShipPoint({ x: 1, y: 0 }, this.ship.heading);
    const extent = Math.max(
      0,
      ...this.ship.hull.flatMap((part) =>
        [
          { x: part.x, y: part.y },
          { x: part.x + part.width, y: part.y },
          { x: part.x, y: part.y + part.height },
          { x: part.x + part.width, y: part.y + part.height },
        ].map((point) => point.x * direction.x + point.y * direction.y)),
    );
    return { x: direction.x * (extent + 12), y: direction.y * (extent + 12) };
  }

  private effectiveRadarRange(interference: boolean): number {
    const bonus = 1 + (this.archive.progress.level - 1) * 0.15;
    return Math.round(this.ship.universe.radarRange * bonus * (interference ? 0.6 : 1));
  }

  get telemetry() {
    const context = this.context;
    const band = biomeAt(context.position);
    return {
      ship: context.position,
      waypoint: this.ship.cruiseCourse?.waypoint ?? null,
      address: regionAddress(context.position),
      biome: band.primary,
      transition: band.blend > 0.12 ? band.secondary : null,
      radarRange: context.radarRange,
      interference: context.radarRange < this.effectiveRadarRange(false),
    };
  }

  tick(dt: number): void {
    this.archive.advance(dt, this.context);
  }

  contacts(bounds: Rectangle, time?: number) {
    const context = this.context;
    return this.archive.contacts(bounds, time === undefined ? context : { ...context, time });
  }

  get nearby() {
    const context = this.context;
    const { x, y } = context.position;
    const reach = context.radarRange;
    return this.archive
      .contacts({ x: x - reach, y: y - reach, width: reach * 2, height: reach * 2 }, context)
      .flatMap(({ id }) => {
        const readout = this.archive.readContact(id, context);
        return readout && readout.distance <= reach ? [readout] : [];
      })
      .sort((first, second) => first.distance - second.distance)
      .slice(0, 18);
  }

  get legacyRuinCharted(): boolean {
    return this.finding(legacyRuinId, 'scan');
  }

  get nearbyStructures() {
    return megaStructureChart(
      this.ship.position,
      this.context.radarRange,
      this.legacyRuinCharted,
    ).slice(0, 12);
  }

  waypoint(position: FloorTile): boolean {
    return this.ship.setWaypoint(position);
  }

  sectorWaypoint(sector: FloorTile): boolean {
    if (
      !Number.isSafeInteger(sector.x) ||
      !Number.isSafeInteger(sector.y) ||
      Math.abs(sector.x) > chartLimit ||
      Math.abs(sector.y) > chartLimit
    )
      return false;
    const middle = { x: (sector.x + 0.5) * sectorSize, y: (sector.y + 0.5) * sectorSize };
    return [
      middle,
      { ...middle, x: middle.x - sectorSize * 0.4 },
      { ...middle, y: middle.y - sectorSize * 0.4 },
      { ...middle, x: middle.x + sectorSize * 0.4 },
      { ...middle, y: middle.y + sectorSize * 0.4 },
    ].some((point) => this.waypoint(point));
  }

  approachContact(id: string): boolean {
    const context = this.context;
    const readout = this.archive.readContact(id, context);
    const contact = readout?.contact;
    const inRange = !!readout && readout.distance <= context.radarRange;
    const entry = this.archive.entry(id);
    if (contact?.kind === 'encounter' && (inRange || (contact.visible && !entry))) {
      const point = contact.type === 'silentFleet' ? contact.position : contact.anchor;
      return this.approachAnomaly(point, contact.radius);
    }
    const charted = entry?.kind === 'encounter' ? encounterSite(id) : undefined;
    if (entry && charted)
      return this.approachAnomaly(entry.position, encounterCatalog[charted.type].radius);
    if (contact?.kind !== 'fauna' || !inRange) return false;
    const specimen = faunaSamplePoint(contact, context.position);
    const gap = context.evaGap?.(specimen, 0) ?? distance(specimen, context.position);
    if (gap >= 24 && gap <= 130) return this.ship.setAuto(null);
    // Aim for the specimen's estimated position when the ship finishes its approach.
    const travelSeconds = Math.max(
      6,
      Math.min(36, (distance(specimen, context.position) - 260) / 55 + 7),
    );
    const predicted = this.archive.contact(id, {
      ...context,
      time: context.time + travelSeconds,
    });
    const point =
      predicted?.kind === 'fauna' ? faunaSamplePoint(predicted, context.position) : specimen;
    for (const standoff of [330, 390, 460]) {
      const hold = surveyPoint(point, standoff, context.position);
      const hullGap = distanceToHull({ x: point.x - hold.x, y: point.y - hold.y }, this.ship.hull);
      if (hullGap >= 105 && hullGap <= 240 && this.waypoint(hold)) return true;
    }
    const standoff = contact.radius + 320;
    if (distance(contact.position, context.position) <= standoff) return this.ship.setAuto(null);
    return this.waypoint(surveyPoint(contact.position, standoff, context.position));
  }

  private approachAnomaly(site: FloorTile, radius: number): boolean {
    const ship = this.ship.position;
    const standoff = radius + 320;
    if (distance(site, ship) <= standoff) return this.ship.setAuto(null);
    const bearing = Math.atan2(ship.y - site.y, ship.x - site.x);
    return [0, 1, -1, 2, -2, 3, -3, 4].some((offset) => {
      const angle = bearing + (offset * Math.PI) / 4;
      return this.waypoint({
        x: site.x + Math.cos(angle) * standoff,
        y: site.y + Math.sin(angle) * standoff,
      });
    });
  }

  observeContact(id: string, method: 'observe' | 'scan' | 'decode'): boolean {
    if (method === 'decode') return this.archive.decodeTransmission(id);
    return this.archive[method](id, this.context);
  }

  finding(id: string, method?: 'observe' | 'scan' | 'eva' | 'probe'): boolean {
    const entry = this.archive.entry(id);
    return !!entry && (!method || entry.findings.some((finding) => finding.method === method));
  }

  planet(id: string) {
    const target = this.ship.target(id);
    if (target?.kind !== 'planet' || !this.ship.universe.isKnown(id)) return undefined;
    return {
      target,
      environment: planetEnvironment(id),
      scanned: this.finding(id, 'scan'),
      sampled: this.finding(id, 'probe'),
      canScan: this.ship.gapTo(id) <= this.context.radarRange,
    };
  }

  recordPlanet(id: string, method: 'scan' | 'probe'): boolean {
    const readout = this.planet(id);
    if (!readout || (method === 'scan' ? !readout.canScan : !readout.scanned)) return false;
    const { target, environment } = readout;
    return this.archive.recordSurvey({
      id,
      name: `${target.name} Â· ${environment.name}`,
      kind: 'planet',
      position: target.position,
      method,
      detail:
        method === 'scan'
          ? environment.description
          : [
            environment.ecosystem,
            'Samples returned: ' + environment.samples.join(', ') + '.',
            environment.signal,
          ].join(' '),
    });
  }

  private resolveChamber(id: string) {
    const [kind, structureId, dockId, chamberId, extra] = id.split('|');
    if (kind !== 'chamber' || !structureId || !dockId || !chamberId || extra !== undefined)
      return undefined;
    const structure = megaStructure(structureId);
    const dock = megaDock(structureId, dockId);
    const chambers = megaChambers(structureId, dockId);
    const index = chambers.findIndex((entry) => entry.id === chamberId);
    const chamber = chambers[index];
    if (!structure || !dock || !chamber) return undefined;
    const previous = chambers[index - 1];
    const accessible = !previous || this.finding(chamberKey(structure, dock, previous), 'eva');
    return { structure, dock, chamber, accessible };
  }

  structure(id: string) {
    if (id === (this.legacyRuinCharted ? firstRuinId : legacyRuinId)) return undefined;
    const structure = megaStructure(id);
    if (!structure) return undefined;
    const charted = this.finding(id, 'scan');
    const range = this.context.radarRange;
    const withinRange = structure.docks.some(
      (point) => distance(this.ship.position, point.approach) <= range,
    );
    if (!withinRange && !charted) return undefined;
    return {
      ...structure,
      charted,
      withinRange,
      docks: structure.docks.map((dock) => ({
        ...dock,
        distance: Math.round(distance(this.ship.position, dock.approach)),
        docked:
          this.ship.stopped &&
          !this.ship.manualRequested &&
          distance(this.ship.position, dock.approach) <= dockTolerance,
        chambers: megaChambers(id, dock.id).map((chamber, index, all) => {
          const key = chamberKey(structure, dock, chamber);
          const previous = all[index - 1];
          const complete = this.finding(key, 'eva');
          return {
            id: key,
            name: chamber.name,
            duration: chamber.duration,
            complete,
            accessible: !previous || this.finding(chamberKey(structure, dock, previous), 'eva'),
            description: complete ? chamber.description : '',
          };
        }),
      })),
    };
  }

  scanStructure(id: string): boolean {
    const site = this.structure(id);
    return (
      !!site?.withinRange &&
      this.archive.recordSurvey({
        id,
        name: site.name,
        kind: 'structure',
        position: site.position,
        method: 'scan',
        detail: site.description + ' The markings point to ' + site.culture + '. ' + site.signal,
      })
    );
  }

  approachDock(id: string, dockId: string): boolean {
    if (!this.finding(id, 'scan')) return false;
    const dock = megaDock(id, dockId);
    return !!dock && this.waypoint(dock.approach);
  }

  sampleRequirement(id: string): string | null {
    const context = this.context;
    const contact = this.archive.contact(id, context);
    if (contact?.kind !== 'fauna') return 'Move within range of the wildlife';
    if (this.archive.sample(id)) return 'Sample aboard';
    if (!this.finding(id, 'scan')) return 'Scan the wildlife first';
    if (contact.state === 'fleeing') return 'Let the wildlife settle. Turn off the exterior lights';
    if (!this.ship.canHoldForEva()) return 'Stop the ship before opening the airlock';
    const work = this.archive.planSample(id, context);
    if (work && this.sampleSite(work)) return null;
    const point = faunaSamplePoint(contact, context.position);
    return (context.evaGap?.(point, 0) ?? distance(point, context.position)) > sampleRange
      ? 'Fly closer to bring the specimen within tether range'
      : 'Reposition the ship to give Callum room beside the specimen';
  }

  planSample(id: string): FaunaSampleWork | undefined {
    return this.archive.planSample(id, this.context);
  }

  sampleSite(
    work: FaunaSampleWork,
  ): { position: FloorTile; contact: FloorTile; seconds: number } | undefined {
    const context = this.context;
    if (
      !validFaunaSample(work) ||
      work.time > context.time ||
      !this.finding(work.targetId, 'scan') ||
      this.archive.sample(work.targetId)
    )
      return;
    const subject = this.archive.contact(work.targetId, { ...context, sample: work });
    if (subject?.kind !== 'fauna' || (work.attached && subject.type !== 'hullParasite')) return;
    const contact = faunaSamplePoint(subject, context.position);
    const gap = context.evaGap?.(contact, 0) ?? distance(contact, context.position);
    if (gap < 2 || gap > sampleRange) return;
    const bearing = Math.atan2(context.position.y - contact.y, context.position.x - contact.x);
    const obstacles = this.ship.universe.around(contact, sampleReach + 5, work.time);
    // Leave space on the outside of the hull or beside a crawler's rock.
    for (const offset of [0, -1, 1, -2, 2, -3, 3, 4]) {
      const angle = bearing + (offset * Math.PI) / 4;
      const position = {
        x: contact.x + sampleReach * Math.cos(angle),
        y: contact.y + sampleReach * Math.sin(angle),
      };
      if (
        (context.evaGap?.(position, 0) ?? Infinity) >= 5 &&
        obstacles.every((target) => distance(position, target.position) >= target.radius + 5)
      )
        return { position, contact, seconds: 6 };
    }
    return undefined;
  }

  canStartEva(id: string): boolean {
    if (!this.ship.canHoldForEva()) return false;
    const site = this.resolveChamber(id);
    if (site) return !!this.evaSite(id);
    const contact = this.archive.readContact(id, this.context);
    return (
      !!contact?.canEva &&
      (contact.contact.kind !== 'fauna' || contact.contact.state === 'attached') &&
      !!this.evaSite(id)
    );
  }

  evaSite(id: string): { position: FloorTile; seconds: number } | undefined {
    const site = this.resolveChamber(id);
    if (site) {
      if (
        !site.accessible ||
        !this.finding(site.structure.id, 'scan') ||
        this.finding(id, 'eva') ||
        distance(this.ship.position, site.dock.approach) > dockTolerance
      )
        return undefined;
      return { position: site.chamber.position, seconds: site.chamber.duration };
    }
    if (!this.finding(id, 'scan')) return undefined;
    const position = this.ship.position;
    const fauna = faunaSite(id);
    if (fauna?.type === 'hullParasite') {
      const offset = this.hullLightPoint;
      return { position: { x: position.x + offset.x, y: position.y + offset.y }, seconds: 12 };
    }
    const encounter = encounterSite(id);
    if (!encounter || this.finding(id, 'eva')) return undefined;
    const profile = encounterCatalog[encounter.type];
    if (!profile.evidence.eva) return undefined;
    const point = surveyPoint(encounter.anchor, profile.radius + 12, position);
    return distance(point, position) <= 1800 ? { position: point, seconds: 20 } : undefined;
  }

  recordEva(id: string): boolean {
    const site = this.resolveChamber(id);
    if (!site) return this.archive.recordContact(id, 'eva', this.context);
    const { structure, chamber } = site;
    if (!this.evaSite(id)) return false;
    const position = chamber.position;
    const complete = this.archive.recordSurvey({
      id,
      name: `${structure.name} Â· ${chamber.name}`,
      kind: 'structure',
      position,
      method: 'eva',
      detail: [chamber.description, chamber.signal, chamber.wreck].filter(Boolean).join(' '),
    });
    if (complete && chamber.artifact)
      this.archive.recordSurvey({
        id: 'artifact|' + id,
        name: chamber.artifact.name,
        kind: 'artifact',
        position,
        method: 'eva',
        detail: chamber.artifact.description,
      });
    return complete;
  }

  probeSite(id: string): { position?: FloorTile } | undefined {
    const planet = this.planet(id);
    if (planet) return planet.scanned && !planet.sampled ? {} : undefined;
    if (this.finding(id, 'scan') && !this.finding(id, 'probe')) {
      const encounter = encounterSite(id);
      const fauna = faunaSite(id);
      const profile = encounter
        ? encounterCatalog[encounter.type]
        : fauna
          ? faunaCatalog[fauna.type]
          : undefined;
      const anchor = encounter?.anchor ?? fauna?.anchor;
      if (anchor && profile?.evidence.probe) {
        const site = surveyPoint(anchor, profile.radius + 42, this.ship.position);
        if (distance(site, this.ship.position) <= 1450) return { position: site };
      }
    }
    const structure = this.structure(id);
    const dock =
      structure?.charted && !this.finding(id, 'probe')
        ? structure.docks.reduce<(typeof structure.docks)[number] | undefined>(
          (first, next) => (!first || next.distance < first.distance ? next : first),
          undefined,
        )
        : undefined;
    if (!dock || dock.distance > this.context.radarRange) return undefined;
    return {
      position: {
        x: dock.position.x + Math.cos(dock.heading) * introSurveyRadius,
        y: dock.position.y + Math.sin(dock.heading) * introSurveyRadius,
      },
    };
  }

  recordProbe(id: string): boolean {
    if (this.planet(id)) return this.recordPlanet(id, 'probe');
    const structure = this.structure(id);
    if (!structure) return this.archive.recordContact(id, 'probe', this.context);
    return this.archive.recordSurvey({
      id,
      name: structure.name,
      kind: 'structure',
      position: structure.position,
      method: 'probe',
      detail: 'A recovered depth scan confirms the access passages. ' + structure.signal,
    });
  }
}
