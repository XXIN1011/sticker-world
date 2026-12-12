import { fresh, type Progress } from '../engine/core/rules'

export type SaveStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'error'
const database = 'sticker-atelier'
const store = 'works'
type Record = { revision: number; progress: Progress }

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(store)
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close()
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Database upgrade blocked'))
  })
}

export class SaveQueue {
  private key: string
  private db?: IDBDatabase
  private revision = 0
  private busy = false
  private queue: Progress[] = []
  status: SaveStatus = 'idle'
  conflict = false

  constructor(private scene: { id: string; version: number }, private notify: () => void,
    private decode: (current: Progress | undefined, previous: (version: number) => Promise<Progress | undefined>) => Promise<Progress>) {
    this.key = `${scene.id}:${scene.version}`
  }

  private flag(status: SaveStatus) {
    this.status = status
    this.notify()
  }

  async read() {
    this.flag('loading')
    try {
      this.db = await open()
      const record = await this.getRecord(this.key)
      this.revision = record?.revision ?? 0
      const prefix = this.scene.id + ':'
      const progress = record || await this.hasPrevious(prefix)
        ? await this.decode(record?.progress, async version => (await this.getRecord(prefix + version))?.progress)
        : undefined
      this.flag(progress ? 'saved' : 'idle')
      return progress ?? fresh()
    } catch {
      this.flag('error')
    }
  }

  private hasPrevious(prefix: string) {
    return new Promise<boolean>((resolve, reject) => {
      const tx = this.db!.transaction(store, 'readonly')
      const req = tx.objectStore(store).count(IDBKeyRange.bound(prefix, prefix + '\uffff'))
      req.onsuccess = () => resolve(req.result > 0)
      tx.onabort = () => reject(tx.error)
    })
  }

  private getRecord(key: string) {
    return new Promise<Record | undefined>((resolve, reject) => {
      const tx = this.db!.transaction(store, 'readonly')
      const req = tx.objectStore(store).get(key)
      req.onsuccess = () => resolve(req.result)
      tx.onabort = () => reject(tx.error)
    })
  }

  enqueue(progress: Progress) {
    this.queue.push(progress)
    if (this.status !== 'error') void this.flush()
  }

  async retry() {
    if (this.queue.length) return this.flush()
    return this.read()
  }

  private async flush() {
    if (this.busy) return
    this.busy = true
    this.flag('saving')
    try {
      this.db ??= await open()
      while (this.queue.length) {
        await this.write(this.queue[0])
        this.queue.shift()
        this.revision++
      }
      this.flag('saved')
    } catch {
      this.flag('error')
    } finally {
      this.busy = false
    }
  }

  private write(progress: Progress): Promise<void> {
    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(store, 'readwrite')
      const records = tx.objectStore(store)
      const read = records.get(this.key)
      read.onsuccess = () => {
        const record = read.result as Record | undefined
        if ((record?.revision ?? 0) !== this.revision) {
          this.conflict = true
          tx.abort()
          return
        }
        records.put({ revision: this.revision + 1, progress }, this.key)
      }
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error ?? new Error('Save aborted'))
    })
  }
}
