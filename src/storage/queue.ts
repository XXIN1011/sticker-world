import { fresh, type Progress } from '../engine/core/rules'

export type SaveStatus = 'unread' | 'loading' | 'read-error' | 'idle' | 'saving' | 'saved' | 'error' | 'conflict'
const store = 'works'
type Save = { revision: number; progress: Progress }
type Identity = { id: string; version: number }
export const keyFor = (kit: Identity) => kit.id + ':' + kit.version
type Summary = Pick<Progress, 'collectedAt' | 'completedAt' | 'updatedAt'> & { count: number }
export const summarize = (state: Progress): Summary => ({
  updatedAt: state.updatedAt, count: state.placed.length, completedAt: state.completedAt, collectedAt: state.collectedAt,
})

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('sticker-atelier', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(store)
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close()
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Database upgrade blocked'))
  })
}

async function database<T>(task: (db: IDBDatabase) => Promise<T>) {
  const db = await open()
  try { return await task(db) } finally { db.close() }
}

// A successful request alone is insufficient. The transaction can still abort.
function read<T>(db: IDBDatabase, query: (records: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(store, 'readonly')
    const req = query(tx.objectStore(store))
    tx.oncomplete = () => resolve(req.result)
    tx.onabort = () => reject(tx.error ?? new Error('Read aborted'))
  })
}

async function recordFor(db: IDBDatabase, key: string): Promise<Save | undefined> {
  const saved = await read(db, records => records.get(key))
  if (saved === undefined) return
  if (!Number.isSafeInteger(saved?.revision) || saved.revision < 0 ||
      !Array.isArray(saved.progress?.placed) || !Array.isArray(saved.progress.history)) {
    throw new Error('无法识别存档 ' + key)
  }
  return saved
}

// Old clients wrote only the primary record. Never run scene imports for album indexing.
export function albumIndex(ids: string[]) {
  return database(async db => {
    const keys = await read(db, records => records.getAllKeys())
    const allowed = new Set(ids)
    const index = new Map<string, Summary>()
    await Promise.all(keys.map(async key => {
      if (typeof key !== 'string' || !allowed.has(key.split(':')[0]) || !/^[a-z0-9-]+:\d+$/.test(key)) return
      const summary = await read(db, records => records.get('@summary:' + key))
      if (summary) index.set(key, summary)
      else {
        const saved = await recordFor(db, key)
        if (saved) index.set(key, summarize(saved.progress))
      }
    }))
    return index
  })
}

export function latestProgress(kits: (Identity & {total: number})[]) {
  return database(async db => {
    const rows = await Promise.all(kits.map(async kit => {
      const summary: Summary | undefined = await read(db, records => records.get('@summary:' + keyFor(kit)))
      return { kit, count: summary?.count ?? 0, time: summary?.updatedAt ?? 0 }
    }))
    return rows.filter(r => r.time && r.count > 0 && r.count < r.kit.total).sort((a,b) => b.time - a.time)[0]
  })
}

export function thumbnail(key: string, stamp: number) {
  return database(async db => {
    const item = await read(db, records => records.get('@preview:' + key))
    return item?.stamp === stamp && item.blob instanceof Blob ? item.blob as Blob : undefined
  })
}

// Previews are disposable. A quota error here must never abort a progress write.
export function cacheThumbnail(key: string, stamp: number, blob: Blob) {
  return database(db => new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite')
    const records = tx.objectStore(store)
    const request = records.get(key)
    request.onsuccess = () => {
      if (request.result?.progress?.collectedAt === stamp) records.put({ stamp, blob }, '@preview:' + key)
    }
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  }))
}

export class SaveQueue {
  private revision = 0
  private pending?: Progress
  private preview?: Promise<Blob | null>
  status: SaveStatus = 'unread'
  get writable() { return ['idle','saved','saving','error'].includes(this.status) }

  constructor(private scene: Identity, private notify: () => void,
    private decode: (current: Progress | undefined, previous: (version: number) => Promise<Progress | undefined>) => Promise<Progress>) {}

  private flag(status: SaveStatus) {
    this.status = status
    this.notify()
  }

  async read() {
    if (this.status !== 'unread' && this.status !== 'read-error') return
    this.flag('loading')
    try {
      const key = keyFor(this.scene)
      const { progress, revision } = await database(async db => {
        const saved = await recordFor(db, key)
        const prefix = this.scene.id + ':'
        const exists = saved || await read(db, records => records.count(IDBKeyRange.bound(prefix, prefix + '\uffff')))
        const progress = exists
          ? await this.decode(saved?.progress, async version => (await recordFor(db, prefix + version))?.progress)
          : undefined
        return { progress, revision: saved?.revision ?? 0 }
      })
      this.revision = revision
      this.flag(progress ? 'saved' : 'idle')
      return progress ?? fresh()
    } catch {
      this.flag('read-error')
    }
  }

  enqueue(progress: Progress, preview?: Promise<Blob | null>) {
    if (!this.writable) return
    // Every snapshot contains all confirmed changes. Keep only the latest behind an in-flight write.
    if (!progress.collectedAt || preview) this.preview = preview
    this.pending = progress
    if (this.status !== 'error') void this.flush()
  }

  async retryWrite() {
    if (this.status === 'error') await this.flush()
  }

  // Imports only take effect after the revision check and transaction commit.
  async replace(progress: Progress) {
    if (this.status !== 'idle' && this.status !== 'saved') throw new Error('请先处理当前的存档状态')
    const previous = this.status
    this.flag('saving')
    try {
      await database(db => this.write(db, progress, true))
      this.revision++
      this.flag('saved')
    } catch (error) {
      const conflict = error instanceof Conflict
      this.flag(conflict ? 'conflict' : previous)
      throw new Error(conflict ? '另一标签页已更新进度，请重读后再恢复' : '恢复失败，原进度未改变')
    }
  }

  private async flush() {
    if (!this.writable || this.status === 'saving' || !this.pending) return
    this.flag('saving')
    try {
      let snapshotTime: number | null = null
      while (this.pending) {
        const snapshot: Progress = this.pending
        await database(db => this.write(db, snapshot))
        if (this.pending === snapshot) this.pending = undefined
        snapshotTime = snapshot.collectedAt
        this.revision++
      }
      const preview = this.preview
      this.preview = undefined
      const stamp = snapshotTime
      if (preview && stamp) void preview.then(blob => blob && cacheThumbnail(keyFor(this.scene), stamp, blob)).catch(() => {})
      this.flag('saved')
    } catch (err) {
      this.flag(err instanceof Conflict ? 'conflict' : 'error')
    }
  }

  private write(db: IDBDatabase, progress: Progress, importing = false): Promise<void> {
    return new Promise((resolve, reject) => {
      const key = keyFor(this.scene)
      const tx = db.transaction(store, 'readwrite')
      const records = tx.objectStore(store)
      const request = records.get(key)
      let conflict = false
      request.onsuccess = () => {
        if ((request.result?.revision ?? 0) !== this.revision) {
          conflict = true
          tx.abort()
          return
        }
        try {
          records.put({ revision: this.revision + 1, progress }, key)
          records.put(summarize(progress), '@summary:' + key)
          if (importing || (!progress.collectedAt && !progress.history.some(step => step.before?.collectedAt))) {
            records.delete('@preview:' + key)
          }
        } catch (error) {
          try { tx.abort() } catch { /* already aborted */ }
          reject(error)
        }
      }
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(conflict ? new Conflict() : tx.error)
    })
  }
}
class Conflict extends Error {}
