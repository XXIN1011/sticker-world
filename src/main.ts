import './style.css'
import type { BoardNotice, Desk } from './desk'
import { icon } from './icons'
import { kits } from './kits'
import { paintScene } from './painter'
import { loadArt, loadStickerPage, type Art } from './pixels'
import { commit, fresh, undo, type Progress, type Scene } from './scene'
import { SaveQueue } from './storage'

const app = document.querySelector<HTMLDivElement>('#app')!
const mark = `<img width="38" height="38" src="${import.meta.env.BASE_URL}sticker-mark.svg" alt="">`
const cover = (scene: Scene) => `<img src="${scene.asset(scene.cover)}" width="${scene.width}" height="${scene.height}" decoding="async" alt="成品图：${scene.coverAlt}">`
let desk: Desk | undefined
let view = 'home'
const sessions = kits.map(scene => ({
  scene, progress: fresh(), opening: false, saves: new SaveQueue(scene, () => {
    if (active.scene === scene) updateSave()
  }),
}))
function fromLocation() {
  const id = new URLSearchParams(location.search).get('kit')
  return sessions.find(session => session.scene.id === id) ?? sessions[0]
}
let active = fromLocation()
const kitUrl = (scene: Scene) => `?kit=${scene.id}`

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const button = (id: string) => el<HTMLButtonElement>(id)
const saveMarkup = `<div class="save-feedback"><span id="save-status" role="status"></span><button class="btn quiet retry" id="retry-save" hidden>重试保存</button></div>`
const restartMarkup = `<button class="btn quiet restart-kit" id="restart-kit">${icon('restart')}<span>重新贴</span></button>`
const restartDialog = `<dialog id="restart-dialog" class="restart-dialog" aria-labelledby="restart-title" aria-describedby="restart-note">
  <h2 id="restart-title">清空杂货铺进度？</h2>
  <p id="restart-note">这套的贴纸会全部回到素材页，当前作品和撤销记录也会清空。</p>
  <form method="dialog" class="restart-actions">
    <button class="btn secondary" value="cancel" autofocus>取消</button>
    <button class="btn primary" value="restart">清空并重新贴</button>
  </form>
</dialog>`

// A touch after a captured drag can reach pointerup without a browser click.
function afterDragControl(control: HTMLButtonElement, activate: () => void) {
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

function updateSave() {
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
    const before = session.progress
    const loaded = await saves.retry()
    if (loaded && session.progress === before) {
      const ready = active !== session || !desk || await loadArt(session.scene, loaded).catch(() => undefined)
      if (session.progress !== before) return
      session.progress = loaded
      if (active !== session) return
      if (view === 'album') album()
      else if (view === 'home' || !ready) home()
      else desk?.sync()
    }
  }
}

function setState(progress: Progress) {
  if (active.progress === progress) return
  active.progress = progress
  active.saves.enqueue(progress)
}

function wireRestart() {
  const dialog = document.querySelector<HTMLDialogElement>('#restart-dialog')
  if (!dialog) return
  const session = active
  el('restart-title').textContent = session.scene.id === 'grocery' ? '清空杂货铺进度？' : `清空${session.scene.name}进度？`
  afterDragControl(button('restart-kit'), () => {
    if (dialog.open) return
    desk?.beforeDialog()
    dialog.returnValue = ''
    dialog.showModal()
  })
  dialog.onclose = () => {
    if (dialog.returnValue !== 'restart' || active !== session || !dialog.isConnected) return
    // Save the blank state as the current version so a refresh cannot restore
    // one of the older saves from the version-migration fallback.
    setState({ ...fresh(), updatedAt: Date.now() })
    home()
    void enter()
  }
}

function startLabel(state: Progress) {
  return state.completedAt ? '查看作品' : state.placed.length ? '继续贴' : '开始贴'
}

function savingData() {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
}

function navigate(next: string, html: string) {
  desk?.destroy()
  desk = undefined
  view = next
  app.innerHTML = html
  window.scrollTo(0, 0)
  updateSave()
}

function home(focus = false) {
  const { scene, progress: state } = active
  const count = state.placed.length
  const total = scene.pieces.length
  const canRestart = !!scene.regions && count > 0
  navigate('home', `
    <header class="masthead"><div class="site-width mast-inner">
      <a class="brand" href="./">${mark}<span>造景贴纸</span></a>
      <button class="btn secondary" id="album">${icon('album')}<span>贴纸册</span></button>
    </div></header>
    <main class="site-width home" data-kit="${scene.id}">
      <nav class="kit-picker" aria-label="选择套装">
        ${kits.map(kit => `<a class="kit-link" href="${kitUrl(kit)}"${kit === scene ? ' aria-current="page"' : ''}>${kit.name}</a>`).join('')}
      </nav>
      <section class="hero" aria-labelledby="title">
        <div class="intro${scene.title[1].length > 3 ? ' intro-long' : ''}">
          <h1 id="title" aria-label="${scene.name}">${scene.title.join(scene.regions ? '<br class="grocery-title-break">' : '<br class="title-break">')}</h1>
          <p class="lede">${scene.description}</p>
          <div class="kit-meta">${icon('stickers')}<span>${total} 片贴纸</span><span class="meta-divider"></span><span>${scene.pages.length} 页</span></div>
          <div class="intro-action"><button class="btn primary" id="start">${startLabel(state)}${icon('arrow')}</button>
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
    </main>${canRestart ? restartDialog : ''}${scene.inspect ? referenceMarkup(scene) : ''}`)
  if (scene.inspect) referenceDialog(scene)
  button('start').onclick = () => void enter()
  button('album').onclick = album
  wireRestart()
  app.querySelectorAll<HTMLAnchorElement>('.kit-link').forEach((link, i) => {
    link.onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      if (sessions[i] === active) return
      history.pushState(null, '', link.href)
      active = sessions[i]
      home()
      app.querySelector<HTMLAnchorElement>('.kit-link[aria-current]')?.focus({ preventScroll: true })
    }
  })
  const preview = app.querySelector<HTMLImageElement>('.print-aperture img')
  const session = active
  if (preview && !savingData()) void preview.decode().then(() => {
    if (preview.isConnected && !session.opening && session.saves.status !== 'loading' && !session.progress.completedAt) {
      void loadArt(scene, session.progress).catch(() => {})
      void import('./desk').catch(() => {})
    }
  }).catch(() => {})
  if (focus) button('start').focus({ preventScroll: true })
}

async function enter(edit = false) {
  const session = active
  const { scene, progress } = session
  if (session.opening || session.saves.status === 'loading') return
  session.opening = true
  const source = app.firstElementChild
  updateSave()
  if (document.getElementById('load-message')) el('load-message').textContent = '正在展开贴纸页…'
  try {
    const [art, module] = await Promise.all([
      loadArt(scene, progress), progress.completedAt && !edit ? undefined : import('./desk'),
    ])
    if (app.firstElementChild !== source) return
    if (module) workshop(art, module.Desk)
    else finished(art)
  } catch {
    const message = app.firstElementChild === source ? document.getElementById('load-message') : null
    if (message) message.textContent = '贴纸素材加载失败，请再试一次。'
  } finally {
    session.opening = false
    if (active === session) updateSave()
  }
}

function workshop(art: Art, DeskClass: typeof Desk) {
  const session = active
  const { scene } = session
  const total = scene.pieces.length
  const regions = scene.regions
  const canRestart = !!scene.regions
  const sections = scene.groupedSheets ? scene.pages.flatMap((_, page) =>
    regions!.filter(r => scene.pieces.some(p => p.page === page && p.region === r.id))
      .map(r => ({ page, id: r.id, label: r.label }))) : []
  const sectionIndex = (state: Progress) => sections.findIndex(s => s.page === state.page && s.id === state.section)
  const pageOptions = scene.pages.map((entry, i) => `<option value="${i}">${i + 1}. ${entry.label}</option>`).join('')
  const sectionOptions = sections.map((entry, i) => `<option value="${i}">第 ${entry.page + 1} 页 · ${entry.label}</option>`).join('')
  let changingPage = false
  navigate('desk', `
    <main class="workbench" data-kit="${scene.id}">
      <header class="work-head">
        <div class="work-nav"><button class="btn quiet back-btn" id="back" aria-label="回到套装">${icon('back')}<span>套装</span></button><h1>${scene.name}</h1></div>
        <div class="progress"><div class="progress-data"><span>贴纸进度</span><b id="count"></b></div><progress id="progress" max="${total}" aria-label="贴纸进度"></progress></div>
        <button class="btn secondary reference-btn" id="reference">${icon('image')}<span>查看成品</span></button>
      </header>
      <div class="desk" id="desk">
        <section class="board-panel" aria-label="底卡">
          <div class="panel-head">${regions ? `<select class="work-select" id="region-select" aria-label="前往底卡区域"><option value="">${scene.groupedSheets ? '野餐全景' : scene.inspect ? '街区全景' : '商店全景'}</option>${regions.map(region => `<option value="${region.id}">${region.label}</option>`).join('')}</select>` : '<h2>造景底卡</h2>'}<div class="zoom-tools" aria-label="底卡缩放">
            <button class="icon-btn" id="zoom-out" aria-label="缩小底卡">${icon('minus')}</button>
            <button class="zoom-reset" id="zoom-reset" aria-label="重置底卡缩放">100%</button>
            <button class="icon-btn" id="zoom-in" aria-label="放大底卡">${icon('plus')}</button>
          </div></div>
          <div class="board-mat"><div class="board-window" id="board-window"></div>
            <div class="board-feedback" id="board-feedback" aria-hidden="true" hidden>
              ${icon('notice')}<div><strong id="board-feedback-title"></strong><span id="board-feedback-detail"></span></div>
            </div>
          </div>
        </section>
        <section class="sheet-panel${regions ? ' large-kit-sheet' : ''}" aria-label="贴纸页">
          <div class="panel-head">${regions ? `<select class="work-select" id="sheet-select" aria-label="跳转到贴纸页">${pageOptions}</select>` : '<h2>贴纸页 <span id="sheet-name"></span></h2>'}
            <div class="page-controls">
              ${scene.groupedSheets ? '<button class="sheet-detail" id="sections">分区放大</button>' : scene.inspect ? '<button class="sheet-detail" id="sheet-detail" aria-label="放大贴纸页">放大</button>' : ''}
              <button class="icon-btn" id="previous" aria-label="上一页">${icon('left')}</button>
              <span id="page-number"></span>
              <button class="icon-btn" id="next" aria-label="下一页">${icon('right')}</button>
            </div>
          </div>
          <div class="sheet-paper"><div class="sheet-window" id="sheet-window"></div></div>
        </section>
        <div id="stage" aria-hidden="true"></div>
      </div>
      <div class="work-footer">
        <div class="work-actions">
          <button class="btn quiet" id="hint">${icon('hint')}<span>提示</span></button>
          <button class="btn quiet" id="undo">${icon('undo')}<span>撤销</span></button>
          ${canRestart ? restartMarkup : ''}
          <button class="btn quiet" id="return" hidden>${icon('return')}<span>放回贴纸页</span></button>
          <button class="btn quiet" id="finish-edit" hidden>${icon('check')}<span>查看已完成作品</span></button>
        </div>
        <p class="work-note" role="status" id="work-note">${scene.groupedSheets ? '点「分区放大」挑选小贴纸，拖到底卡上对准虚线。' : regions ? '选择区域和贴纸页，拖起贴纸后对准虚线。' : '从贴纸页拖起一片，对准底卡上的虚线轮廓再松手。'}</p>
        ${saveMarkup}
      </div>
    </main>
    ${referenceMarkup(scene, !!regions)}${canRestart ? restartDialog : ''}`)
  const change = () => {
    const state = session.progress
    const count = state.placed.length
    const zoom = desk?.magnification ?? 1
    el<HTMLProgressElement>('progress').value = count
    el('count').textContent = `${count} / ${total}`
    const grouped = !!state.section
    const position = grouped ? sectionIndex(state) : state.page
    const length = grouped ? sections.length : scene.pages.length
    if (regions) {
      el<HTMLSelectElement>('region-select').value = desk?.area ?? ''
      const select = el<HTMLSelectElement>('sheet-select')
      if (scene.groupedSheets) {
        const toggle = button('sections')
        toggle.disabled = changingPage
        toggle.textContent = grouped ? '整页' : '分区放大'
        toggle.setAttribute('aria-pressed', String(grouped))
        if (select.dataset.grouped !== String(grouped)) {
          select.innerHTML = grouped ? sectionOptions : pageOptions
          select.dataset.grouped = String(grouped)
          select.setAttribute('aria-label', grouped ? '选择贴纸分区' : '跳转到贴纸页')
        }
        el('sheet-window').dataset.page = String(state.page)
      }
      select.value = String(position)
      select.disabled = changingPage
    } else el('sheet-name').textContent = scene.pages[state.page].label
    el('page-number').textContent = `${position + 1} / ${length}`
    button('previous').disabled = changingPage || position === 0
    if (scene.inspect && !scene.groupedSheets) button('sheet-detail').disabled = changingPage
    button('next').disabled = changingPage || position === length - 1
    button('undo').disabled = !state.history.length
    button('return').hidden = !desk?.loose
    button('finish-edit').hidden = !state.completedAt
    button('zoom-out').disabled = zoom <= 1
    button('zoom-in').disabled = zoom >= scene.maxZoom
    el('zoom-reset').textContent = `${Math.round(zoom * 100)}%`
  }
  const tell = (message: string, notice?: BoardNotice) => {
    if (view !== 'desk') return
    el('work-note').textContent = message
    el('board-feedback').hidden = !notice
    if (notice) {
      el('board-feedback').dataset.edge = notice.edge ?? 'bottom'
      el('board-feedback-title').textContent = notice.title
      el('board-feedback-detail').textContent = notice.detail
    }
  }
  const currentDesk = new DeskClass(el('desk'), el('board-window'), el('sheet-window'), el<HTMLDivElement>('stage'), art, {
    progress: () => session.progress,
    act: action => {
      const wasDone = session.progress.completedAt
      setState(commit(scene, session.progress, action))
      desk?.sync()
      if (session.progress.completedAt && !wasDone) setTimeout(() => {
        if (desk === currentDesk && session.progress.completedAt && !currentDesk.loose) finished(art)
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 210)
    },
    rememberCamera: camera => {
      if (active !== session) return
      const previous = session.progress.camera
      if (previous && previous.x === camera.x && previous.y === camera.y && previous.scale === camera.scale && previous.region === camera.region) return
      setState({ ...session.progress, camera, updatedAt: Date.now() })
    },
    tell, change,
  })
  desk = currentDesk
  change()
  button('back').onclick = () => home(true)
  button('hint').onclick = () => desk?.hint()
  afterDragControl(button('return'), () => { if (currentDesk.loose) currentDesk.returnPiece() })
  button('finish-edit').onclick = () => finished(art)
  afterDragControl(button('undo'), () => {
    desk?.returnPiece()
    setState(undo(scene, session.progress))
    desk?.sync()
    tell('已撤销上一次落贴或揭回。')
  })
  const page = async (next: number, section?: string) => {
    if (changingPage || next < 0 || next >= scene.pages.length) return
    changingPage = true
    currentDesk.interrupt()
    change()
    el('page-number').setAttribute('aria-busy', 'true')
    try {
      await loadStickerPage(scene, next, 'high')
      if (desk !== currentDesk) return
      currentDesk.interrupt()
      const previousRegion = scene.pages[session.progress.page].region
      const nextRegion = section ?? scene.pages[next].region
      const focus = !!section || (nextRegion && previousRegion !== nextRegion && currentDesk.area !== nextRegion)
      if (scene.groupedSheets && !section) currentDesk.focusArea('', false)
      if (focus && nextRegion) currentDesk.focusArea(nextRegion, false)
      if (next !== session.progress.page || scene.groupedSheets) setState({ ...session.progress, page: next, section, updatedAt: Date.now(),
        ...((focus || scene.groupedSheets) && { camera: currentDesk.camera }),
      })
      currentDesk.sync()
      const loose = currentDesk.loose
      if (loose) el('work-note').textContent = `${loose.name}已暂放，拖向虚线轮廓即可调整。`
      else if (section) tell(`已放大${regions?.find(r => r.id === section)?.label}，拖起贴纸试试。`)
      else tell(`已翻到第 ${next + 1} 页。`)
    } catch {
      if (desk === currentDesk) tell('贴纸页加载失败，请再翻一次。', {
        title: '贴纸页暂时打不开', detail: '请再试一次翻页。',
      })
    } finally {
      changingPage = false
      if (desk === currentDesk) {
        el('page-number').removeAttribute('aria-busy')
        change()
      }
    }
  }
  const goTo = (index: number) => {
    if (!session.progress.section) return void page(index)
    const entry = sections[index]
    if (entry) void page(entry.page, entry.id)
  }
  const position = () => session.progress.section ? sectionIndex(session.progress) : session.progress.page
  if (scene.groupedSheets) button('sections').onclick = () => {
    const state = session.progress
    const available = scene.pieces.filter(p => p.page === state.page && !state.placed.includes(p.id))
    const entry = available.find(p => p.region === currentDesk.area) ?? available[0] ?? scene.pieces.find(p => p.page === state.page)
    void page(state.page, state.section ? undefined : entry?.region)
  }
  button('previous').onclick = () => goTo(position() - 1)
  if (scene.inspect && !scene.groupedSheets) button('sheet-detail').onclick = () => {
    currentDesk.beforeDialog()
    showSheet(art, session.progress.page)
  }
  button('next').onclick = () => goTo(position() + 1)
  if (regions) {
    const areas = el<HTMLSelectElement>('region-select')
    areas.onchange = () => currentDesk.focusArea(areas.value)
    const sheets = el<HTMLSelectElement>('sheet-select')
    sheets.onchange = () => goTo(Number(sheets.value))
  }
  button('zoom-in').onclick = () => desk?.changeZoom(1)
  button('zoom-out').onclick = () => desk?.changeZoom(-1)
  button('zoom-reset').onclick = () => desk?.changeZoom(0)
  referenceDialog(scene)
  wireRestart()
  if (!savingData()) window.setTimeout(() => {
    if (desk !== currentDesk) return
    const state = session.progress
    const next = state.page + 1 < scene.pages.length ? state.page + 1 : state.page - 1
    if (next >= 0) void loadStickerPage(scene, next, 'low').catch(() => {})
  }, 550)
}

function showSheet(art: Art, page: number) {
  const dialog = document.createElement('dialog')
  dialog.className = 'reference-dialog sheet-view'
  dialog.setAttribute('aria-labelledby', 'sheet-title')
  dialog.innerHTML = `<div class="dialog-head"><h2 id="sheet-title">${page + 1}. ${art.scene.pages[page].label}</h2>
    <button class="icon-btn" aria-label="关闭贴纸大图">${icon('close')}</button></div><div class="sheet-grid"></div>`
  const grid = dialog.querySelector('.sheet-grid')!
  for (const p of art.scene.pieces.filter(p => p.page === page)) {
    const { atlas, x, y, width, height } = art.stickers.get(p.id)!
    const card = document.createElement('button')
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d')!.drawImage(atlas, x, y, width, height, 0, 0, width, height)
    card.append(canvas, p.name)
    card.setAttribute('aria-expanded', 'false')
    card.onclick = () => {
      const expanding = card.getAttribute('aria-expanded') === 'false'
      card.setAttribute('aria-expanded', String(expanding))
      grid.classList.toggle('single', expanding)
      card.scrollIntoView({ block: 'nearest' })
    }
    grid.append(card)
  }
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclick = event => { if (event.target === dialog) dialog.close() }
  dialog.onclose = () => dialog.remove()
  el('desk').parentElement!.append(dialog)
  dialog.showModal()
}

function referenceMarkup(scene: Scene, regions = false) {
  return `<dialog id="reference-dialog" class="reference-dialog" data-kit="${scene.id}" aria-labelledby="reference-title">
      <div class="dialog-head"><h2 id="reference-title">成品参考</h2>
        <div class="zoom-tools">
          ${regions ? '<button class="btn quiet reference-region" id="reference-region">当前区域</button>' : ''}
          <button class="icon-btn" id="reference-out" aria-label="缩小参考图">${icon('minus')}</button>
          <span id="reference-zoom">100%</span>
          <button class="icon-btn" id="reference-in" aria-label="放大参考图">${icon('plus')}</button>
          <button class="icon-btn dialog-close" id="reference-close" aria-label="关闭成品参考">${icon('close')}</button>
        </div>
      </div>
      <div class="reference-scroll" id="reference-scroll" tabindex="0" aria-label="可滚动浏览的成品图">${cover(scene)}</div>
    </dialog>`
}

function referenceDialog(scene: Scene, work?: HTMLCanvasElement) {
  const dialog = el<HTMLDialogElement>('reference-dialog')
  const scroll = el('reference-scroll')
  const img = scroll.querySelector('img')!
  let zoom = 1
  let sharper = !!work
  const maxZoom = scene.regions ? 7 : 3
  let pan: { id: number; x: number; y: number; left: number; top: number } | undefined
  img.draggable = false

  const finishPan = (event?: PointerEvent) => {
    if (!pan || (event && event.pointerId !== pan.id)) return
    const { id } = pan
    pan = undefined
    scroll.classList.remove('reference-panning')
    if (scroll.hasPointerCapture(id)) scroll.releasePointerCapture(id)
  }
  img.onpointerdown = event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || zoom === 1) return
    if (scroll.scrollWidth <= scroll.clientWidth && scroll.scrollHeight <= scroll.clientHeight) return
    event.preventDefault()
    scroll.focus({ preventScroll: true })
    pan = { id: event.pointerId, x: event.clientX, y: event.clientY, left: scroll.scrollLeft, top: scroll.scrollTop }
    scroll.setPointerCapture(event.pointerId)
    scroll.classList.add('reference-panning')
  }
  scroll.onpointermove = event => {
    if (!pan || pan.id !== event.pointerId) return
    scroll.scrollLeft = pan.left + pan.x - event.clientX
    scroll.scrollTop = pan.top + pan.y - event.clientY
  }
  scroll.onpointerup = finishPan
  scroll.onpointercancel = finishPan
  scroll.onlostpointercapture = finishPan
  dialog.addEventListener('close', () => finishPan())

  const change = (next: number, focus?: { x: number; y: number }) => {
    finishPan()
    const x = (scroll.scrollLeft + scroll.clientWidth / 2) / zoom
    const y = (scroll.scrollTop + scroll.clientHeight / 2) / zoom
    zoom = Math.max(1, Math.min(next, maxZoom))
    if (zoom > 1 && !sharper) {
      sharper = true
      const full = new Image()
      full.src = scene.asset(scene.reference)
      void full.decode().then(() => { if (img.isConnected) img.src = full.src }).catch(() => { sharper = false })
    }
    img.style.width = `${zoom * 100}%`
    scroll.classList.toggle('reference-zoomed', zoom > 1)
    scroll.scrollLeft = (focus ? img.clientWidth * focus.x : x * zoom) - scroll.clientWidth / 2
    scroll.scrollTop = (focus ? img.clientHeight * focus.y : y * zoom) - scroll.clientHeight / 2
    el('reference-zoom').textContent = `${Math.round(zoom * 100)}%`
    button('reference-out').disabled = zoom === 1
    button('reference-in').disabled = zoom === maxZoom
  }
  button('reference').onclick = () => {
    desk?.beforeDialog()
    if (work && !img.src.startsWith('data:')) img.src = work.toDataURL()
    dialog.showModal()
    if (desk && scene.regions) button('reference-region').disabled = !desk?.area
    change(zoom)
    button('reference-close').focus()
  }
  button('reference-in').onclick = () => change(zoom + .5)
  button('reference-out').onclick = () => change(zoom - .5)
  if (desk && scene.regions) button('reference-region').onclick = () => {
    const area = scene.regions?.find(region => region.id === desk?.area)?.bounds
    if (!area) return
    change(Math.min(scene.width / area.width, scene.height / area.height) * .87, {
      x: (area.x + area.width / 2) / scene.width, y: (area.y + area.height / 2) / scene.height,
    })
  }
  button('reference-close').onclick = () => dialog.close()
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
}

function drawWork(canvas: HTMLCanvasElement, art: Art, state: Progress) {
  const context = canvas.getContext('2d')!
  context.scale(2, 2)
  paintScene(context, art, new Set(state.placed))
}

function workInFrame(scene: Scene, canvasId = 'actual-work') {
  return `<figure class="cover-print complete-print"><div class="print-aperture">
    <canvas id="${canvasId}" width="${scene.width * 2}" height="${scene.height * 2}" role="img" aria-label="用已贴零件合成的作品：${scene.name}"></canvas>
    </div><figcaption><span>${icon('check')} ${scene.name}</span><i>${scene.subtitle}</i></figcaption></figure>`
}

function finished(art: Art) {
  const { scene, progress: state } = active
  const canRestart = !!scene.regions
  navigate('finished', `
    <header class="masthead"><div class="site-width mast-inner">
      <button class="btn quiet" id="back">${icon('back')}<span>套装</span></button>
      <button class="btn secondary" id="album">${icon('album')}<span>贴纸册</span></button>
    </div></header>
    <main class="site-width finished" data-kit="${scene.id}">
      ${workInFrame(scene)}
      <div class="finish-copy"><h1 tabindex="-1" id="finish-title">${scene.finishTitle}</h1><p>你贴好了全部 ${scene.pieces.length} 片贴纸。</p>
        <button class="btn primary" id="collect">${icon('album')}${state.collectedAt ? '打开贴纸册' : '收进贴纸册'}</button>
        ${scene.inspect ? `<button class="btn secondary" id="reference">${icon('image')}放大作品</button>` : ''}<button class="btn quiet" id="edit">继续调整</button>
        ${canRestart ? restartMarkup : ''}
        ${saveMarkup}
      </div>
    </main>${canRestart ? restartDialog : ''}${scene.inspect ? referenceMarkup(scene) : ''}`)
  const work = el<HTMLCanvasElement>('actual-work')
  drawWork(work, art, state)
  if (scene.inspect) referenceDialog(scene, work)
  button('back').onclick = () => home(true)
  button('album').onclick = album
  button('edit').onclick = () => void enter(true)
  wireRestart()
  button('collect').onclick = () => {
    if (!state.collectedAt) setState({ ...state, collectedAt: Date.now(), updatedAt: Date.now() })
    album()
  }
  el('finish-title').focus({ preventScroll: true })
}

function album() {
  const works = sessions.filter(session => session.progress.collectedAt)
  const canvasId = (i: number) => i === 0 ? 'actual-work' : `actual-work-${i}`
  navigate('album', `
    <header class="masthead"><div class="site-width mast-inner"><button class="btn quiet" id="back">${icon('back')}<span>套装</span></button></div></header>
    <main class="site-width album"><h1>我的贴纸册</h1>
      ${works.length ? `<div class="album-works">${works.map(({ scene }, i) => workInFrame(scene, canvasId(i))).join('')}</div>` :
      `<div class="empty-album">${icon('album')}<p>贴好一整套，再把它收进这里。</p><button class="btn primary" id="start">${startLabel(active.progress)}${icon('arrow')}</button></div>`}
      <p class="home-message" id="load-message" aria-live="polite"></p>
      ${saveMarkup}
    </main>`)
  button('back').onclick = () => home(true)
  if (!works.length) button('start').onclick = () => void enter()
  works.forEach(({ scene, progress }, i) => {
    const canvas = el<HTMLCanvasElement>(canvasId(i))
    void loadArt(scene, progress).then(art => {
      if (canvas.isConnected) drawWork(canvas, art, progress)
    }).catch(() => {
      if (canvas.isConnected) el('load-message').textContent = '作品素材加载失败，返回套装后可重新打开贴纸册。'
    })
  })
}

window.addEventListener('popstate', () => {
  active = fromLocation()
  home()
})
for (const session of sessions) {
  void session.saves.read().then(loaded => {
    if (loaded) session.progress = loaded
    if (active === session && view === 'home') home()
    else if (view === 'album' && (active === session || loaded?.collectedAt)) album()
  })
}
home()
