type Snapshot = { schemaVersion: string; input: unknown };

function openToolStorage() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('pmw-tool-inputs', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('inputs');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Storage is blocked by another tab'));
  });
}

async function withSnapshot<T>(mode: IDBTransactionMode, change: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openToolStorage();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('inputs', mode);
      const request = change(tx.objectStore('inputs'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function saveToolInput(toolId: string, schemaVersion: string, input: unknown) {
  return withSnapshot('readwrite', store => store.put({ schemaVersion, input }, toolId));
}

export function readToolInput(toolId: string): Promise<Snapshot | undefined> {
  return withSnapshot('readonly', store => store.get(toolId));
}

export function deleteToolInput(toolId: string) {
  return withSnapshot('readwrite', store => store.delete(toolId));
}
