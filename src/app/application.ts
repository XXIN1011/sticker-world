import { kits } from '../content/catalog'
import { loadArt, type Art } from '../content/art'
import type { Desk } from '../engine/desk'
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
  private timers = new Set<number>()

  private fromLocation() {
    const id = new URLSearchParams(location.search).get('kit')
    return this.sessions.find(s => s.kit.id === id) ?? this.sessions[0]
  }

  start() {
    window.addEventListener('popstate', () => this.select(this.fromLocation()))
    for (const session of this.sessions) {
      void session.read().then(loaded => {
        if (this.active === session && this.view === 'home') this.home()
        else if (this.view === 'album' && (this.active === session || loaded?.collectedAt)) this.album()
      })
    }
    this.home()
  }

  select(session: Session, url?: string) {
    if (url) history.pushState(null, '', url)
    this.active = session
    this.home()
  }
  home = (focus = false) => home(this, focus)
  album = () => album(this)
  finished = (art: Art) => finished(this, art)

  later(task: () => void, delay: number) {
    const handle = window.setTimeout(() => { this.timers.delete(handle); task() }, delay)
    this.timers.add(handle)
  }

  navigate = (view: string, html: string) => {
    this.desk?.destroy()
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
    if (session.opening || session.saves.status === 'loading') return
    session.opening = true
    const source = this.app.firstElementChild
    updateSave(this)
    const message = document.getElementById('load-message')
    if (message) message.textContent = '正在展开贴纸页…'
    const loaded = await Promise.all([
        session.kit.open().then(scene => loadArt(scene, progress)),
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
