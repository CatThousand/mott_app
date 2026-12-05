import { Injectable } from '@angular/core';

import { parseManifest, sameIds } from '../studio/studio-queue';

const DB_NAME = 'mott.studio';
const STORE = 'kv';
const DIR_KEY = 'audio-directory';

declare global {
  interface FileSystemHandle {
    queryPermission(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>;
    requestPermission(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>;
  }

  interface Window {
    showDirectoryPicker?: (options?: {
      id?: string;
      mode?: 'read' | 'readwrite';
    }) => Promise<FileSystemDirectoryHandle>;
  }
}

const WRITE: { mode: 'readwrite' } = { mode: 'readwrite' };

@Injectable({ providedIn: 'root' })
export class StudioStorageService {
  async storedDirectory(): Promise<FileSystemDirectoryHandle | null> {
    const value = await this.idbGet(DIR_KEY);
    return isDirectoryHandle(value) ? value : null;
  }

  async remember(directory: FileSystemDirectoryHandle): Promise<void> {
    await this.idbSet(DIR_KEY, directory);
  }

  async permission(directory: FileSystemDirectoryHandle): Promise<PermissionState> {
    try {
      return await directory.queryPermission(WRITE);
    } catch {
      return 'prompt';
    }
  }

  requestPermission(directory: FileSystemDirectoryHandle): Promise<PermissionState> {
    return directory.requestPermission(WRITE);
  }

  pickDirectory(): Promise<FileSystemDirectoryHandle> {
    if (typeof window.showDirectoryPicker !== 'function') {
      return Promise.reject(new Error('unsupported'));
    }
    return window.showDirectoryPicker({ id: 'mott-audio', mode: 'readwrite' });
  }

  async clipIds(directory: FileSystemDirectoryHandle): Promise<Set<string>> {
    const ids = new Set<string>();
    for await (const [name, handle] of directory.entries()) {
      if (handle.kind === 'file' && name.endsWith('.webm')) {
        ids.add(name.slice(0, -'.webm'.length));
      }
    }
    return ids;
  }

  async readManifest(directory: FileSystemDirectoryHandle): Promise<string[] | null> {
    try {
      const handle = await directory.getFileHandle('manifest.json');
      const file = await handle.getFile();
      const data: unknown = JSON.parse(await file.text());
      return parseManifest(data);
    } catch {
      return null;
    }
  }

  async writeClip(directory: FileSystemDirectoryHandle, id: string, blob: Blob, ids: readonly string[]): Promise<void> {
    await writeFile(directory, `${id}.webm`, blob);
    const existing = await this.readManifest(directory);
    if (!existing || !sameIds(existing, ids)) {
      await this.writeManifest(directory, ids);
    }
  }

  writeManifest(directory: FileSystemDirectoryHandle, ids: readonly string[]): Promise<void> {
    return writeFile(directory, 'manifest.json', `${JSON.stringify({ ids }, null, 2)}\n`);
  }

  private async idbGet(key: string): Promise<unknown> {
    const db = await openDb();
    try {
      return await requestToPromise(db.transaction(STORE, 'readonly').objectStore(STORE).get(key));
    } finally {
      db.close();
    }
  }

  private async idbSet(key: string, value: unknown): Promise<void> {
    const db = await openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('indexedDB'));
        tx.onabort = () => reject(tx.error ?? new Error('indexedDB'));
        tx.objectStore(STORE).put(value, key);
      });
    } finally {
      db.close();
    }
  }
}

function isDirectoryHandle(value: unknown): value is FileSystemDirectoryHandle {
  return typeof value === 'object' && value !== null && 'kind' in value && value.kind === 'directory';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('indexedDB'));
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('indexedDB'));
  });
}

async function writeFile(directory: FileSystemDirectoryHandle, name: string, data: Blob | string): Promise<void> {
  const handle = await directory.getFileHandle(name, { create: true });
  const writable = await handle.createWritable();
  try {
    await writable.write(data);
    await writable.close();
  } catch (error) {
    await writable.abort().catch(() => undefined);
    throw error;
  }
}
