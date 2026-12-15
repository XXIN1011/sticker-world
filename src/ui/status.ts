import { downloadBackup } from '../storage/backup'
import type { App } from '../app/application'
import { afterDragControl, button, el } from './shared'
export function updateSave(ctx: App) {
  const { active, view } = ctx
  const session = active
  const { saves } = session
  const status = document.getElementById('save-status')
  const retry = document.getElementById('retry-save') as HTMLButtonElement | null
  const start = document.getElementById('start') as HTMLButtonElement | null
  if (start) start.disabled = session.opening || !saves.writable
  const restart = document.getElementById('restart-kit') as HTMLButtonElement | null
  if (restart) restart.disabled = session.opening || !saves.writable
  if (!status || !retry) return
  const messages = {
    unread: '', 'read-error': '存档读取失败，已暂停写入，原进度已保留。',
    idle: view === 'desk' ? '进度保存在此浏览器' : '',
    loading: '正在读取存档…', saving: '正在保存…', saved: '已保存到此浏览器',
    error: '当前进度尚未保存', conflict: '另一标签页已更新存档，此页的更改尚未保存。',
  }
  status.textContent = messages[saves.status]
  status.dataset.status = saves.status
  const conflict = saves.status === 'conflict'
  retry.hidden = !conflict && saves.status !== 'error' && saves.status !== 'read-error'
  retry.textContent = conflict ? '重新读取' : saves.status === 'read-error' ? '重试读取' : '重试保存'
  for (const control of document.querySelectorAll<HTMLElement>('#desk,.work-actions,#collect,#edit')) {
    control.inert = conflict
  }
  const copy = button('save-copy')
  copy.hidden = !conflict && saves.status !== 'error'
  copy.onclick = () => downloadBackup(session.kit, session.progress)
  const backup = document.getElementById('backup') as HTMLButtonElement | null
  if (backup) backup.disabled = session.opening || !saves.writable || saves.status === 'saving'
  retry.onclick = () => {
    if (conflict) {
      if (window.confirm('重新读取将放弃本页未保存的更改。需要保留时，请先下载副本。')) location.reload()
    } else if (saves.status === 'read-error') void ctx.read(session)
    else void saves.retryWrite()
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
