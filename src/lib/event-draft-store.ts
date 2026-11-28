/**
 * Unfinished "new event" forms, kept in this browser's IndexedDB so a refresh or a closed tab
 * doesn't lose them. Images are kept as files. Everything is best effort: private windows or
 * blocked storage simply mean no draft.
 */
export type EventDraft = {
  savedAt: number;
  step: number;
  fields: Record<string, string>;
  files: Record<string, File>;
};

const DB = "geek-space-drafts";
const STORE = "new-event";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function loadEventDraft(key: string): Promise<EventDraft | null> {
  try {
    const value = await run<EventDraft | undefined>("readonly", (s) => s.get(key));
    return value && typeof value.savedAt === "number" ? value : null;
  } catch {
    return null;
  }
}

export async function saveEventDraft(key: string, draft: EventDraft): Promise<boolean> {
  try {
    await run("readwrite", (s) => s.put(draft, key));
    return true;
  } catch {
    return false;
  }
}

export async function deleteEventDraft(key: string): Promise<void> {
  try {
    await run("readwrite", (s) => s.delete(key));
  } catch {
    // Nothing to clean up.
  }
}
