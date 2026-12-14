import type {
  FloorTile,
  Rectangle,
} from './ship.ts';
import {
  hashCoordinates,
  sectorCoordinateLimit,
  sectorSize,
  universeSeed,
  visibleSpaceCircle,
} from './spaceCoordinates.ts';
import {
  encounterCatalog,
  type EncounterContact,
  encounterContact,
  encounterSite,
  encounterSites,
  type SurveyMethod,
  transmissionFragment,
} from './spaceEncounters.ts';
import {
  faunaCatalog,
  type FaunaContact,
  faunaContact,
  type FaunaContext,
  type FaunaId,
  type FaunaSampleWork,
  faunaSite,
  faunaSites,
} from './spaceFauna.ts';

export type DeepSpaceContact = EncounterContact | FaunaContact;
export type SurveyContext = FaunaContext & {
  readonly rareLife?: boolean;
  readonly radarRange: number;
  readonly evaGap?: (point: FloorTile, radius: number) => number;
};

type ExternalFindingKind = 'structure' | 'planet' | 'artifact' | 'history';
export type DiscoveryKind = DeepSpaceContact['kind'] | ExternalFindingKind | 'sample';

export type DiscoveryEvidence = {
  readonly method: SurveyMethod;
  readonly detail: string;
};

export type DiscoveryEntry = {
  readonly id: string;
  readonly name: string;
  readonly kind: DiscoveryKind;
  readonly position: FloorTile;
  readonly findings: readonly DiscoveryEvidence[];
};

export type SurveyFinding = Omit<DiscoveryEntry, 'kind' | 'findings'> &
  DiscoveryEvidence & { readonly kind: ExternalFindingKind };

export type SurveyContactReadout = {
  readonly signalClass?: 'independent' | 'echo';
  readonly equipmentTrace?: boolean;
  readonly contact: DeepSpaceContact;
  readonly description: string;
  readonly distance: number;
  readonly canObserve: boolean;
  readonly canScan: boolean;
  readonly canProbe: boolean;
  readonly canEva: boolean;
  readonly canDecode: boolean;
  readonly fragments: number;
  readonly nextScanIn: number;
  readonly finding?: DiscoveryEntry;
  readonly sample?: DiscoveryEntry;
};

export type DiscoveryProgress = {
  readonly level: 1 | 2 | 3;
  readonly surveys: number;
  readonly species: number;
  readonly decoded: number;
  readonly artifacts: number;
};

export type FaunaSighting = {
  readonly id: string;
  readonly name: string;
  readonly reaction: string;
};

type ChartSpan = { first: number; last: number };
type SavedSpan = readonly [row: number, first: number, last: number];

type TransmissionSurvey = {
  readonly fragments: number;
  readonly lastScan: number;
};

type Attachment = {
  readonly id: string;
  readonly until: number;
};

export type DeepSpaceSave = {
  readonly version: 1;
  readonly entries: readonly DiscoveryEntry[];
  readonly charted: readonly SavedSpan[];
  readonly transmissions?: readonly (readonly [id: string, survey: TransmissionSurvey])[];
  readonly departures?: readonly (readonly [id: string, departure: number])[];
  readonly attachment?: Attachment;
  readonly released?: Attachment;
  readonly pendingSighting?: string;
};

const surveyMethods = new Set<SurveyMethod>(['observe', 'scan', 'probe', 'eva']);
const externalKinds = new Set<ExternalFindingKind>(['structure', 'planet', 'artifact', 'history']);
const scanInterval = 12;
const requiredFragments = 3;
const observeRange = 1450;
const probeRange = 1850;
const evaRange = 230;
const samplePrefix = 'sample|';

function isChartCoordinate(value: number): boolean {
  return Number.isSafeInteger(value) && Math.abs(value) <= sectorCoordinateLimit;
}

function chartIntersects(spans: readonly ChartSpan[], first: number, last: number): boolean {
  let lower = 0;
  let upper = spans.length;
  while (lower < upper) {
    const middle = Math.floor((lower + upper) / 2);
    if ((spans[middle]?.last ?? Infinity) < first) lower = middle + 1;
    else upper = middle;
  }
  return (spans[lower]?.first ?? Infinity) <= last;
}
function validPoint(point: FloorTile | undefined): point is FloorTile {
  const limit = (sectorCoordinateLimit + 9) * sectorSize;
  return (
    !!point &&
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    Math.abs(point.x) < limit &&
    Math.abs(point.y) < limit
  );
}

function validText(value: string, maximum: number): boolean {
  return typeof value === 'string' && value.length > 0 && value.length <= maximum;
}

function validEntry(entry: DiscoveryEntry): boolean {
  return (
    !!entry &&
    validText(entry.id, 180) &&
    validText(entry.name, 120) &&
    validPoint(entry.position) &&
    Array.isArray(entry.findings) &&
    entry.findings.length > 0 &&
    entry.findings.length <= 6 &&
    entry.findings.every(
      (item) => !!item && surveyMethods.has(item.method) && validText(item.detail, 600),
    )
  );
}

function knownMethod(entry: DiscoveryEntry | undefined, method: SurveyMethod): boolean {
  return entry?.findings.some((evidence) => evidence.method === method) ?? false;
}

function surfaceDistance(contact: DeepSpaceContact, position: FloorTile): number {
  return Math.max(
    0,
    Math.hypot(contact.position.x - position.x, contact.position.y - position.y) - contact.radius,
  );
}

function surveyDescription(contact: DeepSpaceContact): string {
  return contact.kind === 'encounter'
    ? encounterCatalog[contact.type].description
    : faunaCatalog[contact.type].description;
}

function around(position: FloorTile, radius: number): Rectangle {
  return {
    x: position.x - radius,
    y: position.y - radius,
    width: radius * 2,
    height: radius * 2,
  };
}

export class DeepSpace {
  onFinding: ((entry: DiscoveryEntry, evidence: DiscoveryEvidence) => void) | null = null;
  private archive = new Map<string, DiscoveryEntry>();
  private chart = new Map<number, ChartSpan[]>();
  signalHunter: () => number = () => 0;
  wreckReader: () => number = () => 0;
  private transmissions = new Map<string, TransmissionSurvey>();
  private departures = new Map<string, number>();
  private attachment: Attachment | undefined;
  private released: Attachment | undefined;
  private lastSector: FloorTile | undefined;
  private nextEcologyUpdate = 0;
  private pendingSighting: string | undefined;
  private observedSpecies = new Set<FaunaId>();
  private progressCache: DiscoveryProgress | undefined;

  get entries(): readonly DiscoveryEntry[] {
    return [...this.archive.values()];
  }

  get progress(): DiscoveryProgress {
    if (this.progressCache) return this.progressCache;
    let surveys = 0;
    let decoded = 0;
    let artifacts = 0;
    const species = this.observedSpecies.size;
    for (const entry of this.archive.values()) {
      if (knownMethod(entry, 'scan') || knownMethod(entry, 'probe') || knownMethod(entry, 'eva')) {
        surveys++;
      }
      if (entry.kind === 'artifact') artifacts++;
      if (
        entry.kind === 'history' &&
        entry.id.startsWith('encounter:transmission:') &&
        entry.id.endsWith(':decoded')
      )
        decoded++;
    }
    const level =
      (decoded > 0 && artifacts >= 2) || (species >= 8 && surveys >= 24)
        ? 3
        : surveys >= 4 || species >= 3 || artifacts > 0
          ? 2
          : 1;
    this.progressCache = { level, surveys, species, decoded, artifacts };
    return this.progressCache;
  }

  entry(id: string): DiscoveryEntry | undefined {
    return this.archive.get(id);
  }

  hasSurveyed(sectorX: number, sectorY: number): boolean {
    return this.hasSurveyIn(sectorX, sectorY, sectorX, sectorY);
  }

  hasSurveyIn(minX: number, minY: number, maxX: number, maxY: number): boolean {
    if (![minX, minY, maxX, maxY].every(Number.isSafeInteger) || minX > maxX || minY > maxY)
      return false;
    if (maxY - minY + 1 <= this.chart.size) {
      for (let y = minY; y <= maxY; y++) {
        const row = this.chart.get(y);
        if (row && chartIntersects(row, minX, maxX)) return true;
      }
    } else {
      for (const [y, row] of this.chart) {
        if (y >= minY && y <= maxY && chartIntersects(row, minX, maxX)) return true;
      }
    }
    return false;
  }
  private markPosition(position: FloorTile): void {
    const sectorX = Math.floor(position.x / sectorSize);
    const sectorY = Math.floor(position.y / sectorSize);
    if (!isChartCoordinate(sectorX) || !isChartCoordinate(sectorY)) return;
    const row = this.chart.get(sectorY) ?? [];
    const next = row.findIndex(({ last }) => sectorX <= last + 1);
    if (next === -1) {
      row.push({ first: sectorX, last: sectorX });
    } else {
      const span = row[next];
      if (!span) return;
      if (sectorX < span.first - 1) row.splice(next, 0, { first: sectorX, last: sectorX });
      else {
        span.first = Math.min(span.first, sectorX);
        span.last = Math.max(span.last, sectorX);
        const right = row[next + 1];
        if (right && right.first <= span.last + 1) {
          span.last = right.last;
          row.splice(next + 1, 1);
        }
      }
    }
    this.chart.set(sectorY, row);
  }

  private encounterFindings(id: string): readonly SurveyMethod[] {
    return this.archive.get(id)?.findings.map(({ method }) => method) ?? [];
  }

  private siteVisible(
    site: { readonly id: string; readonly anchor: FloorTile; readonly chartedOnly?: true },
    context: SurveyContext,
    discover = false,
  ): boolean {
    if (
      this.archive.has(site.id) ||
      this.attachment?.id === site.id ||
      context.sample?.targetId === site.id
    )
      return true;
    if (site.chartedOnly) return false;
    // Directed lookups keep already selected routes and sampling work usable.
    // Rarity controls which uncharted contacts the explorer can discover nearby.
    if (!context.rareLife || !discover) return true;
    const x = Math.floor(site.anchor.x / sectorSize);
    const y = Math.floor(site.anchor.y / sectorSize);
    // No introductory aliens or mysteries in the five-by-five starter neighbourhood.
    // Only one in eight otherwise eligible habitat sectors contains an uncharted contact.
    return (
      (Math.abs(x) > 2 || Math.abs(y) > 2) &&
      hashCoordinates(x, y, universeSeed + (site.id.startsWith('fauna:') ? 9601 : 9602)) % 8 === 0
    );
  }

  contact(id: string, context: SurveyContext): DeepSpaceContact | undefined {
    if (id.startsWith('encounter:')) {
      const site = encounterSite(id);
      const departure = this.departures.get(id);
      if (
        site &&
        this.siteVisible(site, context) &&
        (departure === undefined || context.time < departure)
      )
        return encounterContact(site, context.time, context, this.encounterFindings(id), departure);
    }
    if (id.startsWith('fauna:')) {
      const site = faunaSite(id);
      if (site && this.siteVisible(site, context)) {
        const contact = faunaContact(site, context, this.attachment?.id === id);
        return contact.visible ? contact : undefined;
      }
    }
    return undefined;
  }

  contacts(bounds: Rectangle, context: SurveyContext): readonly DeepSpaceContact[] {
    if (
      !Number.isFinite(bounds.x) ||
      !Number.isFinite(bounds.y) ||
      !Number.isFinite(bounds.width) ||
      !Number.isFinite(bounds.height) ||
      bounds.width < 0 ||
      bounds.height < 0
    ) {
      return [];
    }
    const contacts: DeepSpaceContact[] = [];
    for (const site of encounterSites(bounds)) {
      if (!this.siteVisible(site, context, true)) continue;
      const departure = this.departures.get(site.id);
      if (departure !== undefined && context.time >= departure) continue;
      const contact = encounterContact(
        site,
        context.time,
        context,
        this.encounterFindings(site.id),
        departure,
      );
      if (visibleSpaceCircle(bounds, contact.position, contact.radius)) contacts.push(contact);
    }
    const nearby = faunaSites(bounds);
    for (const site of nearby) {
      if (!this.siteVisible(site, context, true)) continue;
      const contact = faunaContact(site, context, this.attachment?.id === site.id);
      if (contact.visible && visibleSpaceCircle(bounds, contact.position, contact.radius))
        contacts.push(contact);
    }
    for (const id of new Set([this.attachment?.id, context.sample?.targetId])) {
      if (!id || nearby.some((site) => site.id === id)) continue;
      const contact = this.contact(id, context);
      if (contact && visibleSpaceCircle(bounds, contact.position, contact.radius))
        contacts.push(contact);
    }
    if (this.signalHunter())
      contacts.sort((a, b) => {
        const echo = (contact: DeepSpaceContact) =>
          Number(contact.type === 'echo' || contact.type === 'ghostSignal');
        return (
          (this.signalHunter() >= 2 ? echo(a) - echo(b) : 0) ||
          Number(knownMethod(this.archive.get(a.id), 'scan')) -
            Number(knownMethod(this.archive.get(b.id), 'scan')) ||
          surfaceDistance(b, context.position) - surfaceDistance(a, context.position)
        );
      });
    return contacts;
  }

  readContact(id: string, context: SurveyContext): SurveyContactReadout | undefined {
    const contact = this.contact(id, context);
    if (!contact) return;
    const findings = this.archive.get(id);
    const distance = surfaceDistance(contact, context.position);
    const description = surveyDescription(contact);
    const profile =
      contact.kind === 'encounter' ? encounterCatalog[contact.type] : faunaCatalog[contact.type];
    const evidence = profile.evidence;
    const isTransmission = contact.type === 'transmission';
    const transmission = isTransmission ? this.transmissions.get(id) : undefined;
    const fragments = transmission?.fragments ?? 0;
    const nextScanIn = transmission
      ? Math.max(
        0,
        transmission.lastScan +
            scanInterval * (this.signalHunter() >= 3 && this.transmissions.size >= 2 ? 0.75 : 1) -
            context.time,
      )
      : 0;
    const scanned = knownMethod(findings, 'scan');
    const sample = contact.kind === 'fauna' ? this.sample(id) : undefined;
    return {
      contact,
      ...(this.signalHunter() >= 2 && contact.kind === 'encounter'
        ? {
          signalClass: (contact.type === 'echo' || contact.type === 'ghostSignal'
            ? 'echo'
            : 'independent') as 'echo' | 'independent',
        }
        : {}),
      ...(this.wreckReader() >= 2 && contact.kind === 'encounter' && scanned && evidence.probe
        ? { equipmentTrace: !knownMethod(findings, 'probe') }
        : {}),
      description,
      distance,
      canObserve:
        !!evidence.observe && !knownMethod(findings, 'observe') && distance <= observeRange,
      canScan:
        !!evidence.scan &&
        distance <= context.radarRange &&
        (isTransmission ? fragments < requiredFragments && nextScanIn === 0 : !scanned),
      canProbe:
        !!evidence.probe && scanned && !knownMethod(findings, 'probe') && distance <= probeRange,
      canEva:
        !!evidence.eva &&
        scanned &&
        (!knownMethod(findings, 'eva') || contact.state === 'attached') &&
        (context.evaGap?.(contact.position, contact.radius) ?? distance) <= evaRange,
      canDecode:
        isTransmission && fragments === requiredFragments && !this.archive.has(`${id}:decoded`),
      fragments,
      nextScanIn,
      ...(findings ? { finding: findings } : {}),
      ...(sample ? { sample } : {}),
    };
  }

  private addEvidence(
    entry: Omit<DiscoveryEntry, 'findings'>,
    evidence: DiscoveryEvidence,
  ): boolean {
    const previous = this.archive.get(entry.id);
    if (previous && previous.kind !== entry.kind) return false;
    if (
      previous?.findings.some(
        ({ method, detail }) => method === evidence.method && detail === evidence.detail,
      )
    )
      return false;
    const finding = {
      ...(previous ?? entry),
      name: entry.name,
      findings: [...(previous?.findings ?? []), evidence],
    };
    this.archive.set(entry.id, finding);
    this.progressCache = undefined;
    this.markPosition(entry.position);
    this.onFinding?.(finding, evidence);
    return true;
  }

  private addContactEvidence(
    contact: DeepSpaceContact,
    method: SurveyMethod,
    context: SurveyContext,
    override?: string,
  ): boolean {
    const fauna = contact.kind === 'fauna' ? faunaCatalog[contact.type] : undefined;
    const encounter = contact.kind === 'encounter' ? encounterCatalog[contact.type] : undefined;
    const detail = override ?? fauna?.evidence[method] ?? encounter?.evidence[method];
    if (!detail) return false;
    const result = this.addEvidence(
      {
        id: contact.id,
        name: method === 'scan' && encounter ? encounter.name : contact.name,
        kind: contact.kind,
        position: { ...contact.anchor },
      },
      { method, detail },
    );
    if (!result) return false;
    if (contact.kind === 'fauna' && !this.observedSpecies.has(contact.type)) {
      this.observedSpecies.add(contact.type);
      this.pendingSighting = contact.id;
    }
    if (encounter?.departure?.method === method)
      this.departures.set(contact.id, context.time + encounter.departure.duration);
    return true;
  }

  observe(id: string, context: SurveyContext): boolean {
    const readout = this.readContact(id, context);
    return !!readout?.canObserve && this.addContactEvidence(readout.contact, 'observe', context);
  }

  scan(id: string, context: SurveyContext): boolean {
    const readout = this.readContact(id, context);
    if (!readout?.canScan) return false;
    const transmission = readout.contact.type === 'transmission';
    const detail = transmission ? transmissionFragment(readout.fragments) : undefined;
    if (!this.addContactEvidence(readout.contact, 'scan', context, detail)) return false;
    if (transmission)
      this.transmissions.set(id, { fragments: readout.fragments + 1, lastScan: context.time });
    return true;
  }

  sample(id: string): DiscoveryEntry | undefined {
    return this.archive.get(samplePrefix + id);
  }

  planSample(id: string, context: SurveyContext): FaunaSampleWork | undefined {
    if (!knownMethod(this.archive.get(id), 'scan') || this.sample(id)) return;
    const contact = this.contact(id, context);
    if (contact?.kind !== 'fauna' || contact.state === 'fleeing') return;
    return {
      kind: 'sample',
      targetId: id,
      time: context.time,
      lights: context.lights ?? true,
      attached: contact.state === 'attached',
    };
  }

  recordSample(id: string): boolean {
    const site = faunaSite(id);
    if (!site || this.sample(id) || !knownMethod(this.archive.get(id), 'scan')) return false;
    const sample = faunaCatalog[site.type].sample;
    return this.addEvidence(
      {
        id: samplePrefix + id,
        name: sample.name,
        kind: 'sample',
        position: { ...site.anchor },
      },
      { method: 'eva', detail: sample.detail },
    );
  }

  /** Called on return from the existing physical probe or airlock mission. */
  recordContact(id: string, method: 'probe' | 'eva', context: SurveyContext): boolean {
    const finding = this.archive.get(id);
    if (!knownMethod(finding, 'scan')) return false;
    // The return leg can outlast the apparition. The registered site still validates the recording.
    const encounter = encounterSite(id);
    const fauna = faunaSite(id);
    const contact = encounter
      ? encounterContact(encounter, context.time, context, this.encounterFindings(id))
      : fauna
        ? faunaContact(fauna, context, this.attachment?.id === id)
        : undefined;
    if (!contact) return false;
    const detach = method === 'eva' && this.attachment?.id === id;
    if (detach) {
      this.attachment = undefined;
      this.released = { id, until: context.time + 320 };
    }
    return this.addContactEvidence(contact, method, context) || detach;
  }

  recordSurvey(finding: SurveyFinding): boolean {
    const { method, detail, ...entry } = finding;
    const previous = this.archive.get(entry.id);
    if (
      !externalKinds.has(entry.kind) ||
      !validEntry({ ...entry, findings: [{ method, detail }] }) ||
      knownMethod(previous, method)
    ) {
      return false;
    }
    return this.addEvidence({ ...entry, position: { ...entry.position } }, { method, detail });
  }

  decodeTransmission(id: string): boolean {
    const site = encounterSite(id);
    if (
      site?.type !== 'transmission' ||
      this.transmissions.get(id)?.fragments !== requiredFragments
    )
      return false;
    return this.recordSurvey({
      id: `${id}:decoded`,
      name: 'The Convoy’s reply',
      kind: 'history',
      position: { ...site.anchor },
      method: 'scan',
      detail:
        'The Choral Fold warned the Pilgrim Convoy that the Makers’ gates could answer across time. The Convoy asked about the return journey. The final reply is a single word: “Wait.”',
    });
  }

  takeFaunaSighting(): FaunaSighting | undefined {
    const id = this.pendingSighting;
    this.pendingSighting = undefined;
    const site = id && faunaSite(id);
    return site
      ? {
        id: site.id,
        name: faunaCatalog[site.type].name,
        reaction: faunaCatalog[site.type].reaction,
      }
      : undefined;
  }
  advance(dt: number, context: SurveyContext): void {
    if (dt <= 0 || !Number.isFinite(dt)) return;
    const x = Math.floor(context.position.x / sectorSize);
    const y = Math.floor(context.position.y / sectorSize);
    if (!this.lastSector || this.lastSector.x !== x || this.lastSector.y !== y) {
      this.markPosition(context.position);
      this.lastSector = { x, y };
    }
    if (context.time + 1e-9 < this.nextEcologyUpdate) return;
    this.nextEcologyUpdate = Math.floor(context.time) + 1;
    const speed = Math.hypot(context.velocity.x, context.velocity.y);
    if (this.attachment && (context.time >= this.attachment.until || speed >= 44)) {
      this.released = { id: this.attachment.id, until: context.time + 90 };
      this.attachment = undefined;
    }
    if (this.released && context.time >= this.released.until) this.released = undefined;

    const near = this.contacts(around(context.position, 520), context);
    for (const contact of near) {
      if (contact.kind !== 'fauna') continue;
      const distance = surfaceDistance(contact, context.position);
      if (
        contact.type === 'hullParasite' &&
        !this.attachment &&
        this.released?.id !== contact.id &&
        context.lights !== false &&
        speed < 16 &&
        distance < 135
      ) {
        this.attachment = { id: contact.id, until: context.time + 108 };
      }
      if (distance <= 320 && speed < 75 && !knownMethod(this.archive.get(contact.id), 'observe')) {
        this.addContactEvidence(contact, 'observe', context);
      }
    }
  }

  snapshot(): DeepSpaceSave {
    const charted: SavedSpan[] = [];
    for (const [row, spans] of [...this.chart].sort(([left], [right]) => left - right)) {
      for (const { first, last } of spans) charted.push([row, first, last]);
    }
    return {
      version: 1,
      entries: this.entries.map((entry) => ({
        ...entry,
        position: { ...entry.position },
        findings: entry.findings.map((item) => ({ ...item })),
      })),
      charted,
      ...(this.transmissions.size
        ? { transmissions: [...this.transmissions].map(([id, survey]) => [id, { ...survey }]) }
        : {}),
      ...(this.departures.size ? { departures: [...this.departures] } : {}),
      ...(this.attachment ? { attachment: { ...this.attachment } } : {}),
      ...(this.released ? { released: { ...this.released } } : {}),
      ...(this.pendingSighting ? { pendingSighting: this.pendingSighting } : {}),
    };
  }

  get chartedHabitatRocks(): readonly string[] {
    return this.entries.flatMap(({ kind, id }) => {
      const rock = kind === 'fauna' ? faunaSite(id)?.rock : undefined;
      return rock ? [rock.id] : [];
    });
  }

  restore(saved?: DeepSpaceSave): void {
    const archive = new Map<string, DiscoveryEntry>();
    const chart = new Map<number, ChartSpan[]>();
    if (saved !== undefined) {
      if (
        !saved ||
        saved.version !== 1 ||
        !Array.isArray(saved.entries) ||
        !Array.isArray(saved.charted)
      )
        throw new Error('Invalid exploration archive');
      const entries: readonly DiscoveryEntry[] = saved.entries;
      for (const entry of entries) {
        if (!validEntry(entry) || archive.has(entry.id)) throw new Error('Invalid discovery');
        validateEvidence(entry);
        archive.set(entry.id, {
          ...entry,
          position: { ...entry.position },
          findings: entry.findings.map((item) => ({ ...item })),
        });
      }
      for (const span of saved.charted) {
        if (!Array.isArray(span) || span.length !== 3 || !span.every(isChartCoordinate))
          throw new Error('Invalid chart span');
        const [row, first, last] = span;
        const spans = chart.get(row) ?? [];
        const previous = spans.at(-1);
        if (last < first || (previous && previous.last >= first - 1))
          throw new Error('Invalid chart order');
        spans.push({ first, last });
        chart.set(row, spans);
      }
    }
    for (const entry of archive.values()) {
      if (
        entry.kind === 'sample' &&
        !knownMethod(archive.get(entry.id.slice(samplePrefix.length)), 'scan')
      )
        throw new Error('Missing wildlife scan for sample');
    }
    const transmissions = restoreTransmissions(archive, saved?.transmissions);
    const departures = restoreDepartures(archive, saved?.departures);
    const pendingSighting = saved?.pendingSighting;
    if (
      pendingSighting !== undefined &&
      (typeof pendingSighting !== 'string' || archive.get(pendingSighting)?.kind !== 'fauna')
    )
      throw new Error('Invalid pending wildlife observation');
    const observedSpecies = new Set<FaunaId>();
    for (const entry of archive.values()) {
      const site = entry.kind === 'fauna' ? faunaSite(entry.id) : undefined;
      if (site) observedSpecies.add(site.type);
    }
    const attachment = restoredAttachment(saved?.attachment);
    const released = restoredAttachment(saved?.released);
    if (attachment && attachment.id === released?.id) throw new Error('Invalid parasite state');
    this.archive = archive;
    this.chart = chart;
    this.transmissions = transmissions;
    this.departures = departures;
    this.attachment = attachment;
    this.released = released;
    this.lastSector = undefined;
    this.nextEcologyUpdate = 0;
    this.pendingSighting = pendingSighting;
    this.observedSpecies = observedSpecies;
    this.progressCache = undefined;
  }
}

function validateEvidence(entry: DiscoveryEntry): void {
  if (entry.kind === 'encounter') {
    const encounter = encounterSite(entry.id);
    if (!encounter) throw new Error('Invalid encounter site');
    const profile = encounterCatalog[encounter.type];
    const methods = new Set<SurveyMethod>();
    let fragmentIndex = 0;
    for (const { method } of entry.findings) {
      if (encounter.type === 'transmission' && method === 'scan') {
        if (!transmissionFragment(fragmentIndex++)) throw new Error('Invalid signal fragment');
      } else if (methods.has(method) || !profile.evidence[method]) {
        throw new Error('Invalid encounter evidence');
      }
      methods.add(method);
    }
  } else if (entry.kind === 'fauna') {
    const fauna = faunaSite(entry.id);
    if (!fauna || entry.name !== faunaCatalog[fauna.type].name) throw new Error('Invalid species');
    const profile = faunaCatalog[fauna.type];
    if (
      new Set(entry.findings.map(({ method }) => method)).size !== entry.findings.length ||
      entry.findings.some(({ method }) => !profile.evidence[method])
    )
      throw new Error('Invalid species evidence');
  } else if (entry.kind === 'sample') {
    const site = entry.id.startsWith(samplePrefix)
      ? faunaSite(entry.id.slice(samplePrefix.length))
      : undefined;
    const sample = site && faunaCatalog[site.type].sample;
    if (
      !site ||
      !sample ||
      entry.name !== sample.name ||
      entry.position.x !== site.anchor.x ||
      entry.position.y !== site.anchor.y ||
      entry.findings.length !== 1 ||
      entry.findings[0]?.method !== 'eva' ||
      entry.findings[0].detail !== sample.detail
    )
      throw new Error('Invalid wildlife sample');
  } else if (
    !externalKinds.has(entry.kind) ||
    new Set(entry.findings.map(({ method }) => method)).size !== entry.findings.length
  ) {
    throw new Error('Invalid survey finding');
  }
}

function restoreTransmissions(
  archive: ReadonlyMap<string, DiscoveryEntry>,
  saved: DeepSpaceSave['transmissions'],
): Map<string, TransmissionSurvey> {
  if (saved !== undefined && !Array.isArray(saved)) throw new Error('Invalid signal survey');
  const result = new Map<string, TransmissionSurvey>();
  for (const pair of saved ?? []) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Invalid signal survey');
    const [id, state] = pair;
    const entry = archive.get(id);
    if (
      result.has(id) ||
      entry?.kind !== 'encounter' ||
      encounterSite(id)?.type !== 'transmission' ||
      !state ||
      !Number.isInteger(state.fragments) ||
      state.fragments < 1 ||
      state.fragments > requiredFragments ||
      state.fragments !== entry?.findings.filter(({ method }) => method === 'scan').length ||
      !Number.isFinite(state.lastScan) ||
      state.lastScan < 0
    )
      throw new Error('Invalid signal survey');
    result.set(id, { ...state });
  }
  for (const entry of archive.values()) {
    if (
      entry.kind === 'encounter' &&
      encounterSite(entry.id)?.type === 'transmission' &&
      knownMethod(entry, 'scan') &&
      !result.has(entry.id)
    )
      throw new Error('Missing signal survey');
    if (
      entry.kind === 'history' &&
      entry.id.startsWith('encounter:transmission:') &&
      entry.id.endsWith(':decoded')
    ) {
      const id = entry.id.slice(0, -':decoded'.length);
      if (result.get(id)?.fragments !== requiredFragments)
        throw new Error('Missing decoded signal');
    }
  }
  return result;
}

function restoreDepartures(
  archive: ReadonlyMap<string, DiscoveryEntry>,
  saved: DeepSpaceSave['departures'],
): Map<string, number> {
  if (saved !== undefined && !Array.isArray(saved)) throw new Error('Invalid encounter departures');
  const result = new Map<string, number>();
  for (const pair of saved ?? []) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Invalid encounter departure');
    const [id, time] = pair;
    const site = encounterSite(id);
    const departure = site && encounterCatalog[site.type].departure;
    if (
      !departure ||
      !knownMethod(archive.get(id), departure.method) ||
      result.has(id) ||
      !Number.isFinite(time) ||
      time < departure.duration
    )
      throw new Error('Invalid encounter departure');
    result.set(id, time);
  }
  for (const entry of archive.values()) {
    const site = entry.kind === 'encounter' ? encounterSite(entry.id) : undefined;
    const departure = site && encounterCatalog[site.type].departure;
    if (departure && knownMethod(entry, departure.method) && !result.has(entry.id))
      throw new Error('Missing encounter departure');
  }
  return result;
}

function restoredAttachment(saved: Attachment | undefined): Attachment | undefined {
  if (saved === undefined) return;
  if (
    !saved ||
    typeof saved.id !== 'string' ||
    faunaSite(saved.id)?.type !== 'hullParasite' ||
    !Number.isFinite(saved.until) ||
    saved.until <= 0
  )
    throw new Error('Invalid parasite state');
  return { ...saved };
}
