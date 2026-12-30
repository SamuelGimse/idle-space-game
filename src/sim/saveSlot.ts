import type {
  CrewSession,
} from './session.ts';

export type SavedSession = ReturnType<CrewSession['snapshot']>;
export type Checkpoint = {
  version: 1;
  revision: number;
  current: SavedSession;
  previous: SavedSession | null;
};
const feedbackEdition =
  typeof document !== 'undefined' &&
  (document.documentElement.dataset.feedbackBuild === '1' ||
    new URLSearchParams(window.location.search).get('feedbackPreview') === '1');
const savePrefix = feedbackEdition ? 'idle-space-game-feedback-test' : 'idle-space-game';
const databaseName = savePrefix;
const storeName = 'sessions';
const slotName = 'home-checkpoint-v1';
const journalKey = savePrefix + ':home-checkpoint-v1';
const writerLock = savePrefix + ':home-writer';
const autosaveInterval = 5000;
const maxFileSize = 5_000_000;

function openDatabase(name = databaseName): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(storeName)) database.createObjectStore(storeName);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Save database blocked by another tab'));
  });
}

async function readDatabase(key: string, name = databaseName): Promise<unknown> {
  const database = await openDatabase(name);
  try {
    return await new Promise<unknown>((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readonly');
      const request = transaction.objectStore(storeName).get(key);
      transaction.oncomplete = () => resolve(request.result ?? null);
      transaction.onabort = () => reject(transaction.error ?? new Error('Load aborted'));
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

async function writeDatabase(record: Checkpoint, key: string, name = databaseName): Promise<void> {
  const database = await openDatabase(name);
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readwrite');
      transaction.objectStore(storeName).put(record, key);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new Error('Save aborted'));
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export function nextCheckpoint(previous: Checkpoint | null, current: SavedSession): Checkpoint {
  return {
    version: 1,
    revision: (previous?.revision ?? 0) + 1,
    current,
    previous: previous?.current ?? null,
  };
}

export function parseCheckpoint(value: unknown): Checkpoint | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Partial<Checkpoint>;
  if (
    record.version !== 1 ||
    !Number.isSafeInteger(record.revision) ||
    (record.revision ?? 0) < 1 ||
    !record.current
  )
    return null;
  return record as Checkpoint;
}

/** Rank current and backup snapshots by their actual revision, not envelope order. */
export function restoreCheckpoint(
  session: CrewSession,
  candidates: readonly Checkpoint[],
): Checkpoint | null {
  const latestRevision = Math.max(0, ...candidates.map((record) => record.revision));
  const snapshots = candidates
    .flatMap((record) => [
      { record, snapshot: record.current, revision: record.revision, current: true },
      { record, snapshot: record.previous, revision: record.revision - 1, current: false },
    ])
    .sort((a, b) => b.revision - a.revision || Number(b.current) - Number(a.current));
  for (const candidate of snapshots) {
    if (!candidate.snapshot) continue;
    try {
      session.restore(candidate.snapshot);
      return {
        version: 1,
        revision: latestRevision,
        current: session.snapshot(),
        previous: candidate.current ? candidate.record.previous : null,
      };
    } catch {
      // Independent session validation rejects corrupt state before applying it.
    }
  }
  return null;
}

/** Single writer per origin. Journal survives pagehide; IndexedDB commits atomically. */
export class SessionPersistence {
  private record: Checkpoint | null = null;
  private release: (() => void) | undefined;
  private lockTask: Promise<unknown> | undefined;
  private retiring: Promise<void> = Promise.resolve();
  private opening: Promise<boolean> | undefined;
  private timer: number | undefined;
  private pending: Promise<void> = Promise.resolve();
  private owner = false;
  private disposed = false;
  private suspended = false;
  private ready = false;
  private preserveReader = false;
  private listening = false;
  private generation = 0;
  private readonly session: CrewSession;
  private readonly slot: string;
  private readonly journal: string;
  private readonly lock: string;
  private readonly database: string;
  private readonly persistent: boolean;

  constructor(session: CrewSession, persistent = true) {
    this.session = session;
    this.persistent = persistent;
    const suffix =
      (session.mealsEnabled ? ':42e-meals' : '') +
      (session.miningEnabled ? ':phase5-mining' : '') +
      (session.evaEnabled ? ':eva' : '') +
      (session.starterDeck
        ? ':starter-deck-v4'
        : session.layoutId === 'home-v4'
          ? ':modular:bridge-v2'
          : '');
    this.database =
      databaseName +
      (session.mealsEnabled ? '-42e-meals' : '') +
      (session.miningEnabled ? '-phase5-mining' : '') +
      (session.evaEnabled ? '-eva' : '') +
      (session.starterDeck ? '-starter-deck-v4' : '');
    this.slot = slotName + suffix;
    this.journal = journalKey + suffix;
    this.lock = writerLock + suffix;
  }

  get writable(): boolean {
    return this.owner && this.ready && !this.disposed && !this.suspended;
  }

  async open(): Promise<boolean> {
    if (this.disposed || this.suspended || !this.persistent) return false;
    if (this.opening) return this.opening;
    if (this.ready) return false;
    if (!this.listening) {
      window.addEventListener('pagehide', this.onPageHide);
      window.addEventListener('pageshow', this.onPageShow);
      document.addEventListener('visibilitychange', this.onVisibility);
      this.listening = true;
    }
    const opening = this.activate(this.generation);
    this.opening = opening;
    try {
      return await opening;
    } finally {
      if (this.opening === opening) this.opening = undefined;
    }
  }

  private current(generation: number): boolean {
    return !this.disposed && !this.suspended && this.generation === generation;
  }

  private async activate(generation: number): Promise<boolean> {
    // A frozen page can return before its previous database writes and lease finish.
    await this.retiring;
    if (!this.current(generation)) return false;
    if (navigator.locks) {
      await new Promise<void>((resolve) => {
        this.lockTask = navigator.locks
          .request(this.lock, { ifAvailable: true }, async (lock) => {
            if (!lock || !this.current(generation)) {
              resolve();
              return;
            }
            this.owner = true;
            await new Promise<void>((release) => {
              this.release = release;
              resolve();
            });
          })
          .catch(() => {
            resolve();
          });
      });
    }
    if (!this.current(generation)) return false;
    // Readers can play/export their own divergent game. Only adopting a writer lease
    // requires replacing that game with the latest checkpoint from another tab.
    const loaded = this.owner || !this.preserveReader ? await this.load() : false;
    if (!this.current(generation)) return false;
    this.ready = true;
    if (this.writable) {
      this.timer = window.setInterval(() => {
        void this.save().catch(() => {
          /* File export remains available. */
        });
      }, autosaveInterval);
    }
    return loaded;
  }

  private readonly onPageHide = (event: PageTransitionEvent): void => {
    if (!event.persisted) {
      this.dispose();
      return;
    }
    if (this.disposed || this.suspended) return;
    // An unfinished resume must retain the last completed activation's intent.
    if (this.ready) this.preserveReader = !this.owner;
    if (this.writable) {
      // Keep the normal cached-page path synchronous; an active IDB transaction can evict it.
      const { record, journal } = this.capture();
      if (!journal) void this.commit(record).catch(() => {});
    }
    this.suspended = true;
    this.deactivate();
  };
  private readonly onPageShow = (event: PageTransitionEvent): void => {
    if (!event.persisted || this.disposed || !this.suspended) return;
    this.suspended = false;
    // Reacquire ownership and load a newer writer's checkpoint before allowing any save.
    void this.open().catch(() => {});
  };
  private readonly onVisibility = (): void => {
    if (document.hidden && this.writable) {
      void this.save().catch(() => {});
    }
  };

  async load(): Promise<boolean> {
    if (!this.persistent || this.disposed || this.suspended) return false;
    const generation = this.generation;
    const candidates: Checkpoint[] = [];
    try {
      const raw = localStorage.getItem(this.journal);
      const record = raw ? parseCheckpoint(JSON.parse(raw)) : null;
      if (record) candidates.push(record);
    } catch {
      /* Some file and sandbox origins disable persistent storage. */
    }
    try {
      const record = parseCheckpoint(await readDatabase(this.slot, this.database));
      if (record) candidates.push(record);
    } catch {
      /* Journal and file export remain available. */
    }
    if (!candidates.length && this.session.layoutId !== 'home-v4') {
      try {
        const legacy = (await readDatabase('home-v1')) as SavedSession | null;
        if (legacy) candidates.push(nextCheckpoint(null, legacy));
      } catch {
        /* No compatible local checkpoint. */
      }
    }
    if (!this.current(generation)) return false;
    const loaded = restoreCheckpoint(this.session, candidates);
    if (!loaded) return false;
    this.record = loaded;
    return true;
  }

  private capture(): { record: Checkpoint; journal: boolean } {
    const record = nextCheckpoint(this.record, this.session.snapshot());
    let journal = false;
    try {
      // One synchronous setItem: both checkpoint and previous valid checkpoint are replaced together.
      localStorage.setItem(this.journal, JSON.stringify(record));
      journal = true;
    } catch {
      /* Large saves or private contexts can still use IndexedDB. */
    }
    this.record = record;
    return { record, journal };
  }

  async save(): Promise<void> {
    if (!this.writable)
      throw new Error('Local save is locked or unavailable in this tab. Use Save file.');
    const { record, journal } = this.capture();
    try {
      await this.commit(record);
    } catch (error: unknown) {
      if (!journal) throw error;
    }
  }

  private commit(record: Checkpoint): Promise<void> {
    const commit = this.pending
      .catch(() => {})
      .then(() => writeDatabase(record, this.slot, this.database));
    this.pending = commit;
    return commit;
  }

  dispose(): void {
    if (this.disposed) return;
    if (this.writable) {
      // Synchronous final journal: do not depend on a page-close promise finishing.
      this.capture();
    }
    this.disposed = true;
    this.deactivate();
    this.listening = false;
    window.removeEventListener('pagehide', this.onPageHide);
    window.removeEventListener('pageshow', this.onPageShow);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  private deactivate(): void {
    this.generation++;
    this.ready = false;
    this.opening = undefined;
    window.clearInterval(this.timer);
    this.timer = undefined;
    this.owner = false;
    const release = this.release;
    const lockTask = this.lockTask;
    const pending = this.pending;
    this.release = undefined;
    this.lockTask = undefined;
    const retiring = this.retiring;
    this.retiring = (async () => {
      await retiring;
      await pending.catch(() => {});
      // Capture this lease's release; a late completion must never release a new lease.
      release?.();
      await lockTask?.catch(() => {});
    })();
  }
}

/** Portable checkpoint, including on file:// browsers that deny local persistence. */
export function downloadCheckpoint(session: CrewSession): void {
  const blob = new Blob([JSON.stringify(session.snapshot(), null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'idle-space-save-v1.json';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importCheckpoint(session: CrewSession, file: File): Promise<void> {
  if (file.size > maxFileSize) throw new Error('Save file is too large');
  const saved: unknown = JSON.parse(await file.text());
  if (!saved || typeof saved !== 'object' || !('version' in saved) || saved.version !== 1) {
    throw new Error('Unsupported save file');
  }
  session.restore(saved as SavedSession);
}
