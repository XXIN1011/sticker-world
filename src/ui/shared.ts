import type { Kit } from '../content/catalog'
import type { Progress } from '../engine/core/rules'
import { icon } from '../icons'
export const mark = `<img width="38" height="38" src="${import.meta.env.BASE_URL}sticker-mark.svg" alt="">`
export const cover = (scene: Kit) => `<img src="${scene.asset(scene.cover)}" width="${scene.width}" height="${scene.height}" decoding="async" alt="成品图：${scene.coverAlt}">`
export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const button = (id: string) => el<HTMLButtonElement>(id)
export const saveMarkup = `<div class="save-feedback"><span id="save-status" role="status"></span><button class="btn quiet retry" id="retry-save" hidden>重试保存</button><button class="btn quiet retry" id="save-copy" hidden>下载本页副本</button></div>`
export const restartMarkup = `<button class="btn quiet restart-kit" id="restart-kit">${icon('restart')}<span>重新贴</span></button>`
export const restartDialog = `<dialog id="restart-dialog" class="restart-dialog" aria-labelledby="restart-title" aria-describedby="restart-note">
  <h2 id="restart-title">清空进度？</h2>
  <p id="restart-note">这套的贴纸会全部回到素材页，当前作品和撤销记录也会清空。</p>
  <form method="dialog" class="restart-actions">
    <button class="btn secondary" value="cancel" autofocus>取消</button>
    <button class="btn primary" value="restart">清空并重新贴</button>
  </form>
</dialog>`

// A touch after a captured drag can reach pointerup without a browser click.
export function afterDragControl(control: HTMLButtonElement, activate: () => void) {
  let press: { id: number; x: number; y: number } | undefined
  let tappedAt = -Infinity
  control.onpointerdown = event => {
    tappedAt = -Infinity
    press = event.pointerType === 'touch' && event.isPrimary ? { id: event.pointerId, x: event.clientX, y: event.clientY } : undefined
  }
  control.onpointercancel = () => { press = undefined }
  control.onpointerup = event => {
    const start = press
    press = undefined
    if (start?.id !== event.pointerId || Math.hypot(start.x - event.clientX, start.y - event.clientY) >= 10) return
    const { left, right, top, bottom } = control.getBoundingClientRect()
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) return
    tappedAt = performance.now()
    activate()
  }
  control.onclick = event => {
    if (event.detail && performance.now() - tappedAt < 400) return
    activate()
  }
}

export function startLabel(state: Progress) {
  return state.completedAt ? '查看作品' : state.placed.length ? '继续贴' : '开始贴'
}

export function savingData() {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
}
