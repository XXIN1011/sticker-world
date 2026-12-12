import { fresh, restore, commit, undo, type Action, type Progress } from '../engine/core/rules'
import type { Kit, Scene } from '../content/catalog'
import { SaveQueue } from '../storage/queue'

export class Session {
  private state = fresh()
  readonly saves: SaveQueue
  opening = false

  constructor(readonly kit: Kit, notify: () => void) {
    this.saves = new SaveQueue(kit, notify, async (current, previous) => {
      const scene = await kit.open()
      if (!current) {
        for (const upgrade of scene.upgrades) {
          const raw = await previous(upgrade.fromVersion)
          if (raw) return restore(scene, upgrade.migrate(raw))
        }
      }
      return restore(scene, current)
    })
  }

  get progress() { return this.state }
  async read() {
    const loaded = await this.saves.read()
    if (loaded) this.state = loaded
    return loaded
  }
  async retry(prepare: (progress: Progress) => Promise<boolean>) {
    const before = this.state
    const loaded = await this.saves.retry()
    if (loaded && before === this.state) {
      const ready = await prepare(loaded)
      if (before !== this.state) return
      this.state = loaded
      return { ready }
    }
  }
  update(next: Progress) {
    if (next === this.state) return
    this.state = next
    this.saves.enqueue(next)
  }
  act(scene: Scene, action: Action) { this.update(commit(scene, this.state, action)) }
  undo(scene: Scene) { this.update(undo(scene, this.state)) }
  restart() { this.update({ ...fresh(), updatedAt: Date.now() }) }
  collect() { this.update({ ...this.state, collectedAt: Date.now(), updatedAt: Date.now() }) }
}
