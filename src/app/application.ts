import { kits } from '../content/catalog'
import { releaseArt, loadArt, type Art } from '../content/art'
import type { Desk } from '../engine/desk'
import { archive } from '../pages/archive'
import { home } from '../pages/home'
import { finished, album } from '../pages/works'
import { workshop } from '../pages/workshop'
import { updateSave } from '../ui/status'
import { Session } from './session'

export class App {
  readonly app = document.querySelector<HTMLDivElement>('#app')!
  readonly sessions = kits.map(kit => new Session(kit, () => {
    if (this.active.kit === kit) updateSave(this)
  }))
  active = this.fromLocation()
  desk?: Desk
  view = 'home'
  private cleanup?: () => void
  onLeave(cleanup: () => void) { this.cleanup = cleanup }
  private timers = new Set<number>()

  private fromLocation() {
    const id = new URLSearchParams(location.search).get('kit')
    return this.sessions.find(s => s.kit.id === id) ?? this.sessions[0]
  }

  start() {
    window.addEventListener('popstate', () => this.select(this.fromLocation()))
    this.select(this.active)
  }

  select(session: Session, url?: string) {
    if (url) history.pushState(null, '', url)
    this.active = session
    this.home()
  }

  async read(session: Session) {
    await session.read()
    if (this.active !== session) return
    if (this.view === 'home') this.home()
    if (this.view === 'album') this.album()
  }
  home = (focus = false) => {
    const id = new URLSearchParams(location.search).get('kit')
    if (id && !kits.some(kit => kit.id === id)) return archive(this, id)
    if (this.active.saves.status === 'unread') void this.read(this.active)
    home(this, focus)
  }
  album = () => album(this)
  finished = (art: Art) => finished(this, art)

  later(task: () => void, delay: number) {
    const handle = window.setTimeout(() => { this.timers.delete(handle); task() }, delay)
    this.timers.add(handle)
  }

  navigate = (view: string, html: string) => {
    this.cleanup?.()
    this.cleanup = undefined
    this.desk?.destroy()
    if (view === 'home' || view === 'album') releaseArt()
    this.desk = undefined
    this.timers.forEach(handle => clearTimeout(handle))
    this.timers.clear()
    this.view = view
    this.app.innerHTML = html
    window.scrollTo(0, 0)
    updateSave(this)
  }

  enter = async (edit = false) => {
    const session = this.active
    const { progress } = session
    if (session.replacing || session.opening || !session.saves.writable) return
    session.opening = true
    const source = this.app.firstElementChild
    updateSave(this)
    const message = document.getElementById('load-message')
    if (message) message.textContent = '正在展开贴纸页…'
    const loaded = await Promise.all([
        session.kit.open().then(scene => {
          if (session !== this.active || this.app.firstElementChild !== source) throw new Error('已离开')
          return loadArt(scene, progress, !!progress.completedAt && !edit)
        }),
        progress.completedAt && !edit ? undefined : import('../engine/desk'),
    ]).catch(() => undefined)
    try {
      if (this.app.firstElementChild !== source || session !== this.active) return
      if (!loaded) {
        if (message) message.textContent = '贴纸素材加载失败，请再试一次。'
        return
      }
      const [art, module] = loaded
      if (module) workshop(this, art, module.Desk)
      else this.finished(art)
    } finally {
      session.opening = false
      if (this.active === session) updateSave(this)
    }
  }
}
export function start() { new App().start() }
