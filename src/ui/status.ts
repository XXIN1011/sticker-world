import type { App } from '../app/application'
import { loadArt } from '../content/art'
import { afterDragControl, button, el } from './shared'
export function updateSave(ctx: App) {
  const { active, view } = ctx
  const session = active
  const { saves } = session
  const status = document.getElementById('save-status')
  const retry = document.getElementById('retry-save') as HTMLButtonElement | null
  const start = document.getElementById('start') as HTMLButtonElement | null
  if (start) start.disabled = session.opening || saves.status === 'loading'
  const restart = document.getElementById('restart-kit') as HTMLButtonElement | null
  if (restart) restart.disabled = session.opening || saves.status === 'loading'
  if (!status || !retry) return
  const messages = {
    idle: view === 'desk' ? '进度保存在此浏览器' : '',
    loading: '正在读取存档…', saving: '正在保存…', saved: '已保存到此浏览器',
    error: saves.conflict ? '另一标签页已更新存档，此页的更改尚未保存。' : '当前进度尚未保存',
  }
  status.textContent = messages[saves.status]
  status.dataset.status = saves.status
  retry.hidden = saves.status !== 'error' || saves.conflict
  retry.onclick = async () => {
    const result = await session.retry(async loaded => {
      if (ctx.active !== session || !ctx.desk) return true
      return session.kit.open().then(scene => loadArt(scene, loaded)).then(() => true, () => false)
    })
    if (!result || ctx.active !== session) return
    if (ctx.view === 'album') ctx.album()
    else if (ctx.view === 'home' || !result.ready) ctx.home()
    else ctx.desk?.sync()
  }
}

export function wireRestart(ctx: App) {
  const dialog = document.querySelector<HTMLDialogElement>('#restart-dialog')
  if (!dialog) return
  const session = ctx.active
  el('restart-title').textContent = `清空${session.kit.restartName}进度？`
  afterDragControl(button('restart-kit'), () => {
    if (dialog.open) return
    ctx.desk?.beforeDialog()
    dialog.returnValue = ''
    dialog.showModal()
  })
  dialog.onclose = () => {
    if (dialog.returnValue !== 'restart' || ctx.active !== session || !dialog.isConnected) return
    // Save the blank state as the current version so a refresh cannot restore
    // one of the older saves from the version-migration fallback.
    session.restart()
    ctx.home()
    void ctx.enter()
  }
}

