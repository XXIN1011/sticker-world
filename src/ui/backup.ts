import type { App } from '../app/application'
import type { Progress } from '../engine/core/rules'
import { decodeBackup, downloadBackup, maxBackupBytes } from '../storage/backup'
import { button, el } from './shared'

export const backupDialog = `<dialog class="restart-dialog backup-dialog" id="backup-dialog" aria-labelledby="backup-title">
  <div class="backup-head"><h2 id="backup-title">本地备份</h2><button class="btn quiet" id="backup-close">关闭</button></div>
  <p id="backup-current"></p>
  <button class="btn secondary" id="backup-export">下载当前进度</button>
  <hr>
  <p>仅在本机读取同套装、同版本的 JSON 备份。</p>
  <div class="backup-picker">
    <label class="btn secondary">选择备份文件<input type="file" accept=".json,application/json" id="backup-file"></label>
    <span id="backup-name"></span>
  </div>
  <p id="backup-preview" role="status"></p>
  <button class="btn primary" id="backup-apply" hidden>确认替换当前进度</button>
</dialog>`

export function wireBackup(ctx: App) {
  const session = ctx.active
  const { kit } = session
  const dialog = el<HTMLDialogElement>('backup-dialog')
  const file = el<HTMLInputElement>('backup-file')
  const preview = el('backup-preview')
  const apply = button('backup-apply')
  const close = button('backup-close')
  let candidate: Progress | undefined
  let generation = 0
  const describe = (p: Progress) => [
    '已贴 ' + p.placed.length + ' / ' + kit.total + ' 片',
    '第 ' + (p.page + 1) + ' 页',
    '可撤销 ' + p.history.length + ' 步',
    p.collectedAt ? '已收藏' : p.completedAt ? '已完成' : '',
    p.updatedAt ? new Date(p.updatedAt).toLocaleString('zh-CN') : '',
  ].filter(Boolean).join(' · ')
  button('backup').onclick = () => {
    generation++
    candidate = undefined
    file.value = ''
    el('backup-name').textContent = ''
    apply.hidden = true
    preview.textContent = ''
    el('backup-current').textContent = kit.name + ' · v' + kit.version + '\n当前进度　' + describe(session.progress)
    dialog.showModal()
  }
  close.onclick = () => dialog.close()
  dialog.oncancel = event => { if (session.replacing) event.preventDefault() }
  button('backup-export').onclick = () => downloadBackup(kit, session.progress)
  file.onchange = async () => {
    const seq = ++generation
    candidate = undefined
    apply.hidden = true
    const selected = file.files?.[0]
    el('backup-name').textContent = selected?.name ?? ''
    preview.textContent = selected ? '正在校验…' : ''
    if (!selected) return
    try {
      if (selected.size > maxBackupBytes) throw new Error('备份不能超过 4 MiB')
      const [scene, text] = await Promise.all([kit.open(), selected.text()])
      if (seq !== generation || !dialog.open) return
      const { progress, legacy, compacted } = decodeBackup(scene, text)
      candidate = progress
      preview.textContent = [
        legacy ? '旧版副本没有校验码，进度结构已验证。' : '校验通过',
        '备份进度　' + describe(progress),
        compacted ? '早期操作已并入起始快照。' : '',
        '将替换本套进度和收藏。建议先下载当前进度。',
      ].filter(Boolean).join('\n')
      apply.hidden = false
      apply.scrollIntoView({ block: 'nearest' })
    } catch (error) {
      if (seq === generation) preview.textContent = error instanceof Error ? error.message : '文件读取失败'
    }
  }
  apply.onclick = async () => {
    if (!candidate || session !== ctx.active || !dialog.open) return
    close.disabled = apply.disabled = file.disabled = true
    try {
      await session.replace(candidate)
      dialog.close()
      if (session === ctx.active && dialog.isConnected) {
        ctx.home(true)
        el('load-message').textContent = '已从备份恢复本套进度。'
      }
    } catch (error) {
      apply.hidden = true
      file.value = ''
      el('backup-name').textContent = ''
      preview.textContent = error instanceof Error ? error.message : '无法恢复备份'
    } finally { close.disabled = apply.disabled = file.disabled = false }
  }
}
