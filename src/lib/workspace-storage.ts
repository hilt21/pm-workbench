import { replay } from '../../engine/playbook.ts';
import type { Backup, WorkspaceEvent } from '../../schemas/workspace.ts';

type WorkspaceRow = Backup['workspace'] & { revision: number };
type EventRow = WorkspaceEvent & { workspaceId: string };
const storeNames = ['workspaces', 'runs', 'artifacts', 'events', 'meta'];

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('pmw-workbench', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore('workspaces', { keyPath: 'id' });
      db.createObjectStore('runs', { keyPath: 'workspaceId' });
      for (const name of ['artifacts', 'events']) {
        db.createObjectStore(name, { keyPath: ['workspaceId', 'revision'] }).createIndex('workspaceId', 'workspaceId');
      }
      db.createObjectStore('meta').put('1.0.0', 'schemaVersion');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('请关闭正在阻止存储升级的其他标签页。'));
  });
}

async function transaction<T>(
  stores: string[], mode: IDBTransactionMode, operate: (tx: IDBTransaction, result: (value: T) => void, fail: (error: Error) => void) => void,
) {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      let value: T;
      let failure: Error | undefined;
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(failure ?? tx.error ?? new Error('浏览器事务已回滚。'));
      const fail = (error: Error) => {
        failure = error;
        tx.abort();
      };
      try {
        operate(tx, result => { value = result; }, fail);
      } catch (error) {
        fail(error instanceof Error ? error : new Error(String(error)));
      }
    });
  } finally {
    db.close();
  }
}

export function listWorkspaces() {
  return transaction<WorkspaceRow[]>(['workspaces'], 'readonly', (tx, result) => {
    const request = tx.objectStore('workspaces').getAll();
    request.onsuccess = () => result(request.result);
  });
}

export function openWorkspace(id: string) {
  return transaction<Backup | undefined>(['workspaces', 'events'], 'readonly', (tx, result) => {
    const workspace = tx.objectStore('workspaces').get(id);
    const events = tx.objectStore('events').index('workspaceId').getAll(id);
    events.onsuccess = () => {
      if (!workspace.result) return result(undefined);
      const { revision, ...data } = workspace.result as WorkspaceRow;
      result({
        schemaVersion: '1.0.0', workspace: data,
        events: (events.result as EventRow[]).map(({ workspaceId, ...event }) => event),
      });
    };
  });
}

export function saveWorkspace(backup: Backup, expectedRevision: number | null) {
  const state = replay(backup);
  const id = backup.workspace.id;
  return transaction<void>(storeNames, 'readwrite', (tx, _result, fail) => {
    const workspaces = tx.objectStore('workspaces');
    const request = workspaces.get(id);
    request.onsuccess = () => {
      const before = request.result as WorkspaceRow | undefined;
      if ((before?.revision ?? null) !== expectedRevision) {
        return fail(new Error('工作区已变化。请重新打开并核对当前修订。'));
      }
      const initialRevision = expectedRevision ?? -1;
      workspaces.put({ ...backup.workspace, revision: state.revision });
      tx.objectStore('runs').put({
        workspaceId: id, playbookId: backup.workspace.playbookId,
        revision: state.revision, status: state.status, checks: state.checks,
      });
      for (const artifact of state.artifacts.filter(artifact => artifact.revision > initialRevision)) {
        tx.objectStore('artifacts').add({ workspaceId: id, ...artifact });
      }
      for (const event of backup.events.filter(event => event.revision > initialRevision)) {
        tx.objectStore('events').add({ workspaceId: id, ...event });
      }
    };
  });
}

export function deleteWorkspace(id: string, expectedRevision: number) {
  return transaction<void>(storeNames, 'readwrite', (tx, _result, fail) => {
    const workspaces = tx.objectStore('workspaces');
    const snapshot = workspaces.get(id);
    snapshot.onsuccess = () => {
      if (snapshot.result?.revision !== expectedRevision) {
        return fail(new Error('工作区已变化。请重新打开并核对当前修订。'));
      }
      workspaces.delete(id);
      tx.objectStore('runs').delete(id);
      for (const name of ['artifacts', 'events']) {
        const cursor = tx.objectStore(name).index('workspaceId').openCursor(id);
        cursor.onsuccess = () => {
          if (!cursor.result) return;
          cursor.result.delete();
          cursor.result.continue();
        };
      }
    };
  });
}
