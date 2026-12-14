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
  private timer: number | undefined;
  private pending: Promise<void> = Promise.resolve();
  private owner = false;
  private disposed = false;
  private automatic = false;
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
    return this.owner && !this.disposed;
  }

  async open(): Promise<boolean> {
    if (this.disposed || !this.persistent) return false;
    if (navigator.locks) {
      await new Promise<void>((resolve) => {
        this.lockTask = navigator.locks
          .request(this.lock, { ifAvailable: true }, async (lock) => {
            if (!lock || this.disposed) {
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
    const loaded = await this.load();
    if (this.writable) {
      this.automatic = true;
      this.timer = window.setInterval(() => {
        void this.save().catch(() => {
          /* File export remains available. */
        });
      }, autosaveInterval);
      window.addEventListener('pagehide', this.onPageHide);
      document.addEventListener('visibilitychange', this.onVisibility);
    }
    return loaded;
  }

  private readonly onPageHide = (): void => {
    this.dispose();
  };
  private readonly onVisibility = (): void => {
    if (document.hidden && this.automatic && this.writable) {
      void this.save().catch(() => {});
    }
  };

  async load(): Promise<boolean> {
    if (!this.persistent) return false;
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
    const commit = this.pending
      .catch(() => {})
      .then(() => writeDatabase(record, this.slot, this.database));
    this.pending = commit;
    try {
      await commit;
    } catch (error: unknown) {
      if (!journal) throw error;
    }
  }

  dispose(): void {
    if (this.disposed) return;
    if (this.writable) {
      // Synchronous final journal: do not depend on a page-close promise finishing.
      this.capture();
    }
    this.disposed = true;
    this.automatic = false;
    window.clearInterval(this.timer);
    window.removeEventListener('pagehide', this.onPageHide);
    document.removeEventListener('visibilitychange', this.onVisibility);
    // Keep the lease until in-flight database writes are done. The browser also releases it on close.
    void this.pending.catch(() => {}).finally(() => this.release?.());
    void this.lockTask;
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
