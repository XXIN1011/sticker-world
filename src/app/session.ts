import { fresh, restore, commit, undo, type Action, type Progress } from '../engine/core/rules'
import type { Kit, Scene } from '../content/catalog'
import { SaveQueue } from '../storage/queue'

export class Session {
  private state = fresh()
  readonly saves: SaveQueue
  opening = false
  replacing = false

  constructor(readonly kit: Kit, notify: () => void) {
    this.saves = new SaveQueue(kit, notify, async (current, previous) => {
      const scene = await kit.open()
      if (!current) {
        for (const upgrade of scene.upgrades) {
          const raw = await previous(upgrade.fromVersion)
          if (raw) {
            const migrated = upgrade.migrate(raw)
            if (!Array.isArray(migrated?.placed)) throw new Error('迁移未返回有效快照')
            return restore(scene, migrated, true)
          }
        }
      }
      const restored = restore(scene, current)
      if (current && restored.placed.length !== current.placed.length) throw new Error('存档与当前套装不匹配')
      return restored
    })
  }

  get progress() { return this.state }
  async read() {
    const loaded = await this.saves.read()
    if (loaded) this.state = loaded
    return loaded
  }
  // Default framing is not a player action. Do not create a save on first open.
  initialView(view: Pick<Progress, 'section' | 'sectionPart' | 'camera'>) {
    if (this.saves.writable) this.state = { ...this.state, ...view }
  }
  update(next: Progress, preview?: Promise<Blob | null>) {
    if (this.replacing || !this.saves.writable || next === this.state) return
    this.state = next
    this.saves.enqueue(next, preview)
  }
  async replace(progress: Progress) {
    if (this.opening || this.replacing) throw new Error('正在处理当前进度')
    this.replacing = true
    try {
      await this.saves.replace(progress)
      this.state = progress
    } finally { this.replacing = false }
  }
  act(scene: Scene, action: Action) { this.update(commit(scene, this.state, action)) }
  undo(scene: Scene) { this.update(undo(scene, this.state)) }
  restart() { this.update({ ...fresh(), updatedAt: Date.now() }) }
  collect(preview: Promise<Blob | null>) {
    this.update({ ...this.state, collectedAt: Date.now(), updatedAt: Date.now() }, preview)
  }
}
