/** Storage adapters: IndexedDB (preferred) → localStorage → in-memory. All data stays on this device. */
export interface StorageAdapter {
  readonly kind: 'indexeddb' | 'localstorage' | 'memory';
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export class MemoryStorage implements StorageAdapter {
  readonly kind = 'memory' as const;
  private map = new Map<string, string>();
  async getItem(key: string) { return this.map.has(key) ? this.map.get(key)! : null; }
  async setItem(key: string, value: string) { this.map.set(key, value); }
  async removeItem(key: string) { this.map.delete(key); }
}

export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = 'localstorage' as const;
  constructor(private storage: Storage = window.localStorage) {}
  async getItem(key: string) { try { return this.storage.getItem(key); } catch { return null; } }
  async setItem(key: string, value: string) { this.storage.setItem(key, value); }
  async removeItem(key: string) { this.storage.removeItem(key); }
}

export class IndexedDbAdapter implements StorageAdapter {
  readonly kind = 'indexeddb' as const;
  constructor(private db: IDBDatabase) {}
  static async open(dbName = 'xuanxuan-starling-world', storeName = 'kv'): Promise<IndexedDbAdapter> {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(storeName)) req.result.createObjectStore(storeName); };
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error ?? new Error('indexedDB open failed'));
    });
    return new IndexedDbAdapter(db);
  }
  private tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      try {
        const tx = this.db.transaction('kv', mode); const req = fn(tx.objectStore('kv'));
        req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error ?? new Error('indexedDB request failed'));
      } catch (e) { reject(e); }
    });
  }
  async getItem(key: string) { const v = await this.tx<unknown>('readonly', s => s.get(key)); return typeof v === 'string' ? v : null; }
  async setItem(key: string, value: string) { await this.tx('readwrite', s => s.put(value, key)); }
  async removeItem(key: string) { await this.tx('readwrite', s => s.delete(key)); }
}

/** Resolve the best storage available in this browser. Never throws: falls back to memory. */
export async function detectStorage(): Promise<StorageAdapter> {
  if (typeof indexedDB !== 'undefined') { try { return await IndexedDbAdapter.open(); } catch { /* try localStorage */ } }
  try { if (typeof window !== 'undefined') { const probe = '__xx_probe__'; window.localStorage.setItem(probe, '1'); window.localStorage.removeItem(probe); return new LocalStorageAdapter(); } } catch { /* fall through */ }
  return new MemoryStorage();
}
