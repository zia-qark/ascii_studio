import { ProjectSchema, type StoredProject } from "@/types/settings";

const DB_NAME = "ascii-studio-db";
const DB_VERSION = 1;
const STORE_PROJECTS = "projects";

export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageError";
  }
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(
      new StorageError("IndexedDB is unavailable in this environment.")
    );
  }

  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        const store = db.createObjectStore(STORE_PROJECTS, { keyPath: "id" });
        store.createIndex("updatedAt", "updatedAt", { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(
        new StorageError(
          req.error?.message || "Failed to open project database."
        )
      );
  });
}

function wrapDbError(err: unknown): StorageError {
  if (err instanceof StorageError) return err;
  if (err instanceof DOMException && err.name === "QuotaExceededError") {
    return new StorageError(
      "Storage quota exceeded. Please delete unused projects or export your configuration."
    );
  }
  return new StorageError(
    err instanceof Error ? err.message : "Database operation failed."
  );
}

export async function saveProject(project: StoredProject): Promise<void> {
  const validated = ProjectSchema.parse(project);
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, "readwrite");
      const store = tx.objectStore(STORE_PROJECTS);
      store.put(validated);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(wrapDbError(tx.error));
      };
    } catch (err) {
      db.close();
      reject(wrapDbError(err));
    }
  });
}

export async function getProject(id: string): Promise<StoredProject | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, "readonly");
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.get(id);
      req.onsuccess = () => {
        db.close();
        if (!req.result) {
          resolve(null);
          return;
        }
        const parsed = ProjectSchema.safeParse(req.result);
        resolve(parsed.success ? parsed.data : null);
      };
      req.onerror = () => {
        db.close();
        reject(wrapDbError(req.error));
      };
    } catch (err) {
      db.close();
      reject(wrapDbError(err));
    }
  });
}

export async function listProjects(): Promise<StoredProject[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, "readonly");
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        const items: StoredProject[] = [];
        for (const raw of req.result ?? []) {
          const parsed = ProjectSchema.safeParse(raw);
          if (parsed.success) items.push(parsed.data);
        }
        items.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(items);
      };
      req.onerror = () => {
        db.close();
        reject(wrapDbError(req.error));
      };
    } catch (err) {
      db.close();
      reject(wrapDbError(err));
    }
  });
}

export async function renameProject(id: string, name: string): Promise<StoredProject> {
  const existing = await getProject(id);
  if (!existing) {
    throw new StorageError("Project not found.");
  }
  const updated: StoredProject = {
    ...existing,
    name: name.trim() || existing.name,
    updatedAt: Date.now(),
  };
  await saveProject(updated);
  return updated;
}

export async function duplicateProject(id: string): Promise<StoredProject> {
  const existing = await getProject(id);
  if (!existing) {
    throw new StorageError("Project not found.");
  }
  const now = Date.now();
  const copy: StoredProject = {
    ...existing,
    id: crypto.randomUUID ? crypto.randomUUID() : `proj-${now}-${Math.random().toString(36).slice(2, 8)}`,
    name: `${existing.name} (Copy)`,
    createdAt: now,
    updatedAt: now,
  };
  await saveProject(copy);
  return copy;
}

export async function deleteProject(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, "readwrite");
      const store = tx.objectStore(STORE_PROJECTS);
      store.delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(wrapDbError(tx.error));
      };
    } catch (err) {
      db.close();
      reject(wrapDbError(err));
    }
  });
}

export function serializeProjectConfig(project: StoredProject): string {
  return JSON.stringify(project, null, 2);
}

export function deserializeProjectConfig(json: string): StoredProject {
  const raw = JSON.parse(json);
  const parsed = ProjectSchema.safeParse(raw);
  if (!parsed.success) {
    throw new StorageError(
      `Invalid project file: ${parsed.error.issues[0]?.message ?? "schema mismatch"}`
    );
  }
  return parsed.data;
}
