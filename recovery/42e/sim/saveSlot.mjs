const databaseName = 'idle-space-game-42e-meals';
const storeName = 'sessions';
const slotName = 'home-checkpoint-v1';
const journalKey = 'idle-space-game:42e-meals:home-checkpoint-v1';
const writerLock = 'idle-space-game:42e-meals:home-writer';
const autosaveInterval = 5000;
const maxFileSize = 5_000_000;
function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(databaseName, 1);
        request.onupgradeneeded = () => {
            const database = request.result;
            if (!database.objectStoreNames.contains(storeName))
                database.createObjectStore(storeName);
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Save database blocked by another tab'));
    });
}
async function readDatabase(key) {
    const database = await openDatabase();
    try {
        return await new Promise((resolve, reject) => {
            const transaction = database.transaction(storeName, 'readonly');
            const request = transaction.objectStore(storeName).get(key);
            transaction.oncomplete = () => resolve(request.result ?? null);
            transaction.onabort = () => reject(transaction.error ?? new Error('Load aborted'));
            transaction.onerror = () => reject(transaction.error);
        });
    }
    finally {
        database.close();
    }
}
async function writeDatabase(record, key) {
    const database = await openDatabase();
    try {
        await new Promise((resolve, reject) => {
            const transaction = database.transaction(storeName, 'readwrite');
            transaction.objectStore(storeName).put(record, key);
            transaction.oncomplete = () => resolve();
            transaction.onabort = () => reject(transaction.error ?? new Error('Save aborted'));
            transaction.onerror = () => reject(transaction.error);
        });
    }
    finally {
        database.close();
    }
}
export function nextCheckpoint(previous, current) {
    return {
        version: 1,
        revision: (previous?.revision ?? 0) + 1,
        current,
        previous: previous?.current ?? null,
    };
}
export function parseCheckpoint(value) {
    if (!value || typeof value !== 'object')
        return null;
    const record = value;
    if (record.version !== 1 || !Number.isSafeInteger(record.revision) || (record.revision ?? 0) < 1 || !record.current)
        return null;
    return record;
}
/** Try newest current checkpoint, then its backup, without changing a running game on failure. */
export function restoreCheckpoint(session, candidates) {
    for (const candidate of [...candidates].sort((a, b) => b.revision - a.revision)) {
        for (const snapshot of [candidate.current, candidate.previous]) {
            if (!snapshot)
                continue;
            try {
                session.restore(snapshot);
                return { ...candidate, current: session.snapshot(), previous: null };
            }
            catch {
                // The independent session validation rejects corrupt state before applying it.
            }
        }
    }
    return null;
}
/** Single writer per origin. Journal survives pagehide; IndexedDB commits atomically. */
export class SessionPersistence {
    record = null;
    release;
    lockTask;
    timer;
    pending = Promise.resolve();
    owner = false;
    disposed = false;
    automatic = false;
    session;
    slot;
    journal;
    lock;
    constructor(session) {
        this.session = session;
        const suffix = session.layoutId === 'home-v4' ? ':modular' : '';
        this.slot = slotName + suffix;
        this.journal = journalKey + suffix;
        this.lock = writerLock + suffix;
    }
    get writable() { return this.owner && !this.disposed; }
    async open() {
        if (this.disposed)
            return false;
        if (navigator.locks) {
            await new Promise((resolve) => {
                this.lockTask = navigator.locks.request(this.lock, { ifAvailable: true }, async (lock) => {
                    if (!lock || this.disposed) {
                        resolve();
                        return;
                    }
                    this.owner = true;
                    await new Promise((release) => {
                        this.release = release;
                        resolve();
                    });
                }).catch(() => { resolve(); });
            });
        }
        const loaded = await this.load();
        if (this.writable) {
            this.automatic = true;
            this.timer = window.setInterval(() => {
                void this.save().catch(() => { });
            }, autosaveInterval);
            window.addEventListener('pagehide', this.onPageHide);
            document.addEventListener('visibilitychange', this.onVisibility);
        }
        return loaded;
    }
    onPageHide = () => { this.dispose(); };
    onVisibility = () => {
        if (document.hidden && this.automatic && this.writable) {
            void this.save().catch(() => { });
        }
    };
    async load() {
        const candidates = [];
        try {
            const raw = localStorage.getItem(this.journal);
            const record = raw ? parseCheckpoint(JSON.parse(raw)) : null;
            if (record)
                candidates.push(record);
        }
        catch { /* Some file and sandbox origins disable persistent storage. */ }
        try {
            const record = parseCheckpoint(await readDatabase(this.slot));
            if (record)
                candidates.push(record);
        }
        catch { /* Journal and file export remain available. */ }
        if (!candidates.length && this.session.layoutId !== 'home-v4') {
            try {
                const legacy = await readDatabase('home-v1');
                if (legacy)
                    candidates.push(nextCheckpoint(null, legacy));
            }
            catch { /* No compatible local checkpoint. */ }
        }
        const loaded = restoreCheckpoint(this.session, candidates);
        if (!loaded)
            return false;
        this.record = loaded;
        return true;
    }
    capture() {
        const record = nextCheckpoint(this.record, this.session.snapshot());
        let journal = false;
        try {
            // One synchronous setItem: both checkpoint and previous valid checkpoint are replaced together.
            localStorage.setItem(this.journal, JSON.stringify(record));
            journal = true;
        }
        catch { /* Large saves or private contexts can still use IndexedDB. */ }
        this.record = record;
        return { record, journal };
    }
    async save() {
        if (!this.writable)
            throw new Error('Local save is locked or unavailable in this tab. Use Save file.');
        const { record, journal } = this.capture();
        const commit = this.pending.catch(() => { }).then(() => writeDatabase(record, this.slot));
        this.pending = commit;
        try {
            await commit;
        }
        catch (error) {
            if (!journal)
                throw error;
        }
    }
    dispose() {
        if (this.disposed)
            return;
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
        void this.pending.catch(() => { }).finally(() => this.release?.());
        void this.lockTask;
    }
}
/** Portable checkpoint, including on file:// browsers that deny local persistence. */
export function downloadCheckpoint(session) {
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
export async function importCheckpoint(session, file) {
    if (file.size > maxFileSize)
        throw new Error('Save file is too large');
    const saved = JSON.parse(await file.text());
    if (!saved || typeof saved !== 'object' || !('version' in saved) || saved.version !== 1) {
        throw new Error('Unsupported save file');
    }
    session.restore(saved);
}
