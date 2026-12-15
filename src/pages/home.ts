import type { App } from '../app/application'
import { icon } from '../icons'
import { wireRestart } from '../ui/status'
import { referenceDialog, referenceMarkup } from '../ui/reference'
import { button, el, saveMarkup, restartDialog, restartMarkup, startLabel, mark, cover } from '../ui/shared'
import { backupDialog, wireBackup } from '../ui/backup'
import { latestProgress } from '../storage/queue'
import { kits } from '../content/catalog'
export function home(ctx: App, focus = false) {
  const { active, sessions, navigate, enter, album, app } = ctx
  const { kit: scene, progress: state } = active
  const count = state.placed.length
  const total = scene.total
  const canRestart = scene.restart && count > 0
  navigate('home', `
    <header class="masthead"><div class="site-width mast-inner">
      <a class="brand" href="./">${mark}<span>造景贴纸</span></a>
      <div class="home-tools"><button class="btn quiet" id="backup" disabled>备份与恢复</button>
      <button class="btn secondary" id="album">${icon('album')}<span>贴纸册</span></button></div>
    </div></header>
    <main class="site-width home" data-kit="${scene.id}" data-format="${scene.format}">
      <nav class="kit-picker" aria-label="选择套装">
        ${kits.map(kit => `<a class="kit-link" href="?kit=${kit.id}"${kit === scene ? ' aria-current="page"' : ''}>${kit.name}</a>`).join('')}
      </nav>
      <button class="btn quiet" id="resume-last" hidden></button>
      <section class="hero" aria-labelledby="title">
        <div class="intro${scene.title[1]?.length > 3 ? ' intro-long' : ''}">
          <h1 id="title" aria-label="${scene.name}">${scene.title.join(scene.compactTitle ? '<br class="compact-title-break">' : '<br class="title-break">')}</h1>
          <p class="lede">${scene.description}</p>
          <div class="kit-meta">${icon('stickers')}<span>${total} 片贴纸</span><span class="meta-divider"></span><span>${scene.pageCount} 页</span></div>
          <div class="intro-action"><button class="btn primary" id="start">${active.saves.status === 'read-error' ? '等待读取' : startLabel(state)}${icon('arrow')}</button>
            ${canRestart ? restartMarkup : ''}
            <span class="resume-text">${count ? `已贴 ${count} / ${total} 片` : ''}</span></div>
          <p class="home-message" aria-live="polite" id="load-message"></p>
          ${saveMarkup}
        </div>
        <figure class="cover-print">
          ${scene.inspect
            ? `<button type="button" class="print-aperture inspect-print" id="reference" aria-label="放大成品预览">${cover(scene)}</button>`
            : `<div class="print-aperture">${cover(scene)}</div>`}
          <figcaption><span>${icon('image')} ${scene.inspect ? '点图放大' : '成品预览'}</span><i>${scene.subtitle}</i></figcaption>
        </figure>
      </section>
      <section class="instructions" aria-label="怎么玩">
        <div><span class="step-icon">${icon('image')}</span><p><strong>看一看</strong><small>对照成品，选一片想贴的零件</small></p></div>
        <div><span class="step-icon">${icon('tools')}</span><p><strong>揭起来</strong><small>从贴纸页拖到画板上</small></p></div>
        <div><span class="step-icon">${icon('layers')}</span><p><strong>对准贴好</strong><small>慢慢比对，贴偏了还能调整</small></p></div>
      </section>
    </main>${backupDialog}${canRestart ? restartDialog : ''}${scene.inspect ? referenceMarkup(scene) : ''}`)
  if (scene.inspect) referenceDialog(scene)
  button('start').onclick = () => void enter()
  button('album').onclick = album
  wireRestart(ctx)
  wireBackup(ctx)
  const resume = button('resume-last')
  if (!new URLSearchParams(location.search).has('kit')) {
    void latestProgress(kits).then(recent => {
      if (!resume.isConnected || !recent || recent.kit.id === scene.id) return
      const target = sessions.find(s => s.kit.id === recent.kit.id)!
      resume.textContent = '继续上次 · ' + target.kit.name + '　' + recent.count + ' / ' + target.kit.total + ' →'
      resume.hidden = false
      resume.onclick = async () => {
        resume.disabled = true
        if (target.saves.status === 'unread') await target.read()
        if (!resume.isConnected) return
        ctx.select(target, '?kit=' + target.kit.id)
        await ctx.enter()
      }
    }).catch(() => { /* An optional shortcut should not block the selected kit. */ })
  }
  app.querySelectorAll<HTMLAnchorElement>('.kit-link').forEach((link, i) => {
    link.onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      if (sessions[i] === active) return
      ctx.select(sessions[i], link.href)
      app.querySelector<HTMLAnchorElement>('.kit-link[aria-current]')?.focus({ preventScroll: true })
    }
  })
  if (focus) button('start').focus({ preventScroll: true })
}
