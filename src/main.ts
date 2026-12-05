import './style.css'
import type { BoardNotice, Desk } from './desk'
import { icon } from './icons'
import { paintScene } from './painter'
import { loadArt, loadStickerPage, type Art } from './pixels'
import { asset, commit, fresh, scene, undo, type Progress } from './scene'
import { SaveQueue } from './storage'

const app = document.querySelector<HTMLDivElement>('#app')!
const mark = `<img width="38" height="38" src="${import.meta.env.BASE_URL}sticker-mark.svg" alt="">`
const cover = `<img src="${asset(scene.cover)}" width="${scene.width}" height="${scene.height}" decoding="async" alt="成品图：开着绿窗、摆好面包的街角面包店">`
let state: Progress = fresh()
let desk: Desk | undefined
let opening = false
let view = 'home'
const saves = new SaveQueue(updateSave)

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const button = (id: string) => el<HTMLButtonElement>(id)
const saveMarkup = `<div class="save-feedback"><span id="save-status" role="status"></span><button class="btn quiet retry" id="retry-save" hidden>重试保存</button></div>`

function updateSave() {
  const status = document.getElementById('save-status')
  const retry = document.getElementById('retry-save') as HTMLButtonElement | null
  const start = document.getElementById('start') as HTMLButtonElement | null
  if (start) start.disabled = opening || saves.status === 'loading'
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
    const before = state
    const loaded = await saves.retry()
    if (loaded && state === before) {
      const ready = !desk || await loadArt(loaded).catch(() => undefined)
      if (state !== before) return
      state = loaded
      if (view === 'home' || !ready) home()
      else desk?.sync()
    }
  }
}

function setState(progress: Progress) {
  if (state === progress) return
  state = progress
  saves.enqueue(state)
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
  const count = state.placed.length
  const total = scene.pieces.length
  navigate('home', `
    <header class="masthead"><div class="site-width mast-inner">
      <a class="brand" href="./">${mark}<span>造景贴纸</span></a>
      <button class="btn secondary" id="album">${icon('album')}<span>贴纸册</span></button>
    </div></header>
    <main class="site-width home">
      <section class="hero" aria-labelledby="title">
        <div class="intro">
          <h1 id="title" aria-label="街角面包店">街角<br class="title-break">面包店</h1>
          <p class="lede">掀起格纹窗帘，把刚出炉的面包摆进橱窗。用贴纸亲手布置街角的小店。</p>
          <div class="kit-meta">${icon('stickers')}<span>${total} 片贴纸</span><span class="meta-divider"></span><span>${scene.pages.length} 页</span></div>
          <div class="intro-action"><button class="btn primary" id="start">${!count ? '开始贴' : state.completedAt ? '查看作品' : '继续贴'}${icon('arrow')}</button>
            <span class="resume-text">${count ? `已贴 ${count} / ${total} 片` : ''}</span></div>
          <p class="home-message" aria-live="polite" id="load-message"></p>
          ${saveMarkup}
        </div>
        <figure class="cover-print">
          <div class="print-aperture">${cover}</div>
          <figcaption><span>${icon('image')} 成品预览</span><i>Corner Bakery</i></figcaption>
        </figure>
      </section>
      <section class="instructions" aria-label="怎么玩">
        <div><span class="step-icon">${icon('image')}</span><p><strong>看一看</strong><small>对照成品，选一片想贴的零件</small></p></div>
        <div><span class="step-icon">${icon('tools')}</span><p><strong>揭起来</strong><small>从贴纸页拖到画板上</small></p></div>
        <div><span class="step-icon">${icon('layers')}</span><p><strong>对准贴好</strong><small>慢慢比对，贴偏了还能调整</small></p></div>
      </section>
    </main>`)
  button('start').onclick = () => void enter()
  button('album').onclick = () => void album()
  if (focus) button('start').focus({ preventScroll: true })
}

async function enter(edit = false) {
  if (opening) return
  opening = true
  const source = app.firstElementChild
  updateSave()
  if (document.getElementById('load-message')) el('load-message').textContent = '正在展开贴纸页…'
  try {
    const [art, module] = await Promise.all([
      loadArt(state), state.completedAt && !edit ? undefined : import('./desk'),
    ])
    if (app.firstElementChild !== source) return
    if (module) workshop(art, module.Desk)
    else finished(art)
  } catch {
    const message = document.getElementById('load-message')
    if (message) message.textContent = '贴纸素材加载失败，请再试一次。'
  } finally {
    opening = false
    updateSave()
  }
}

function workshop(art: Art, DeskClass: typeof Desk) {
  const total = scene.pieces.length
  let changingPage = false
  navigate('desk', `
    <main class="workbench">
      <header class="work-head">
        <div class="work-nav"><button class="btn quiet back-btn" id="back" aria-label="回到套装">${icon('back')}<span>套装</span></button><h1>${scene.name}</h1></div>
        <div class="progress"><div class="progress-data"><span>贴纸进度</span><b id="count"></b></div><progress id="progress" max="${total}" aria-label="贴纸进度"></progress></div>
        <button class="btn secondary reference-btn" id="reference">${icon('image')}<span>查看成品</span></button>
      </header>
      <div class="desk" id="desk">
        <section class="board-panel" aria-label="底卡">
          <div class="panel-head"><h2>造景底卡</h2><div class="zoom-tools" aria-label="底卡缩放">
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
        <section class="sheet-panel" aria-label="贴纸页">
          <div class="panel-head"><h2>贴纸页 <span id="sheet-name"></span></h2>
            <div class="page-controls">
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
          <button class="btn quiet" id="return" hidden>${icon('return')}<span>放回贴纸页</span></button>
          <button class="btn quiet" id="finish-edit" hidden>${icon('check')}<span>查看已完成作品</span></button>
        </div>
        <p class="work-note" role="status" id="work-note">从贴纸页拖起一片，对准底卡上的虚线轮廓再松手。</p>
        ${saveMarkup}
      </div>
    </main>
    <dialog id="reference-dialog" class="reference-dialog" aria-labelledby="reference-title">
      <div class="dialog-head"><h2 id="reference-title">成品参考</h2>
        <div class="zoom-tools">
          <button class="icon-btn" id="reference-out" aria-label="缩小参考图">${icon('minus')}</button>
          <span id="reference-zoom">100%</span>
          <button class="icon-btn" id="reference-in" aria-label="放大参考图">${icon('plus')}</button>
          <button class="icon-btn dialog-close" id="reference-close" aria-label="关闭成品参考">${icon('close')}</button>
        </div>
      </div>
      <div class="reference-scroll" id="reference-scroll" tabindex="0" aria-label="可滚动浏览的成品图">${cover}</div>
    </dialog>`)
  const change = () => {
    const count = state.placed.length
    const zoom = desk?.magnification ?? 1
    el<HTMLProgressElement>('progress').value = count
    el('count').textContent = `${count} / ${total}`
    el('sheet-name').textContent = scene.pages[state.page].label
    el('page-number').textContent = `${state.page + 1} / ${scene.pages.length}`
    button('previous').disabled = changingPage || state.page === 0
    button('next').disabled = changingPage || state.page === scene.pages.length - 1
    button('undo').disabled = !state.history.length
    button('return').hidden = !desk?.loose
    button('finish-edit').hidden = !state.completedAt
    button('zoom-out').disabled = zoom <= 1
    button('zoom-in').disabled = zoom >= 3.5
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
    progress: () => state,
    act: action => {
      const wasDone = state.completedAt
      setState(commit(state, action))
      desk?.sync()
      if (state.completedAt && !wasDone) setTimeout(() => {
        if (view === 'desk' && state.completedAt && !desk?.loose) finished(art)
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 210)
    },
    tell, change,
  })
  desk = currentDesk
  change()
  button('back').onclick = () => home(true)
  button('hint').onclick = () => desk?.hint()
  const putBack = button('return')
  let returnPress: { id: number; x: number; y: number } | undefined
  putBack.onpointerdown = event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return
    returnPress = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }
  putBack.onpointercancel = () => { returnPress = undefined }
  putBack.onpointerup = event => {
    const press = returnPress
    returnPress = undefined
    if (press?.id === event.pointerId && Math.hypot(press.x - event.clientX, press.y - event.clientY) < 10) currentDesk.returnPiece()
  }
  putBack.onclick = () => { if (currentDesk.loose) currentDesk.returnPiece() }
  button('finish-edit').onclick = () => finished(art)
  button('undo').onclick = () => {
    desk?.returnPiece()
    setState(undo(state))
    desk?.sync()
    tell('已撤销上一次落贴或揭回。')
  }
  const page = async (delta: number) => {
    const next = state.page + delta
    if (changingPage || next < 0 || next >= scene.pages.length) return
    changingPage = true
    currentDesk.interrupt()
    change()
    el('page-number').setAttribute('aria-busy', 'true')
    try {
      await loadStickerPage(next, 'high')
      if (desk !== currentDesk) return
      currentDesk.interrupt()
      setState({ ...state, page: next, updatedAt: Date.now() })
      currentDesk.sync()
      const loose = currentDesk.loose
      if (loose) el('work-note').textContent = `${loose.name}已暂放，拖向虚线轮廓即可调整。`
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
  button('previous').onclick = () => void page(-1)
  button('next').onclick = () => void page(1)
  button('zoom-in').onclick = () => desk?.changeZoom(1)
  button('zoom-out').onclick = () => desk?.changeZoom(-1)
  button('zoom-reset').onclick = () => desk?.changeZoom(0)
  referenceDialog()
  if (!savingData()) window.setTimeout(() => {
    if (desk !== currentDesk) return
    const next = state.page + 1 < scene.pages.length ? state.page + 1 : state.page - 1
    if (next >= 0) void loadStickerPage(next, 'low').catch(() => {})
  }, 550)
}

function referenceDialog() {
  const dialog = el<HTMLDialogElement>('reference-dialog')
  const scroll = el('reference-scroll')
  const img = scroll.querySelector('img')!
  let zoom = 1
  let sharper = false
  const change = (next: number) => {
    const x = (scroll.scrollLeft + scroll.clientWidth / 2) / zoom
    const y = (scroll.scrollTop + scroll.clientHeight / 2) / zoom
    zoom = Math.max(1, Math.min(next, 3))
    if (zoom > 1 && !sharper) {
      sharper = true
      const full = new Image()
      full.src = asset(scene.reference)
      void full.decode().then(() => { if (img.isConnected) img.src = full.src }).catch(() => { sharper = false })
    }
    img.style.width = `${zoom * 100}%`
    scroll.scrollLeft = x * zoom - scroll.clientWidth / 2
    scroll.scrollTop = y * zoom - scroll.clientHeight / 2
    el('reference-zoom').textContent = `${Math.round(zoom * 100)}%`
    button('reference-out').disabled = zoom === 1
    button('reference-in').disabled = zoom === 3
  }
  button('reference').onclick = () => {
    desk?.beforeDialog()
    dialog.showModal()
    change(zoom)
    button('reference-close').focus()
  }
  button('reference-in').onclick = () => change(zoom + .5)
  button('reference-out').onclick = () => change(zoom - .5)
  button('reference-close').onclick = () => dialog.close()
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
}

function drawWork(art: Art) {
  const canvas = el<HTMLCanvasElement>('actual-work')
  const context = canvas.getContext('2d')!
  context.scale(2, 2)
  paintScene(context, art, new Set(state.placed))
}

function workInFrame() {
  return `<figure class="cover-print complete-print"><div class="print-aperture">
    <canvas id="actual-work" width="${scene.width * 2}" height="${scene.height * 2}" role="img" aria-label="用已贴零件合成的作品：街角面包店"></canvas>
    </div><figcaption><span>${icon('check')} ${scene.name}</span><i>Corner Bakery</i></figcaption></figure>`
}

function finished(art: Art) {
  navigate('finished', `
    <header class="masthead"><div class="site-width mast-inner">
      <button class="btn quiet" id="back">${icon('back')}<span>套装</span></button>
      <button class="btn secondary" id="album">${icon('album')}<span>贴纸册</span></button>
    </div></header>
    <main class="site-width finished">
      ${workInFrame()}
      <div class="finish-copy"><h1 tabindex="-1" id="finish-title">面包店开张了</h1><p>你贴好了全部 ${scene.pieces.length} 片贴纸。</p>
        <button class="btn primary" id="collect">${icon('album')}${state.collectedAt ? '打开贴纸册' : '收进贴纸册'}</button>
        <button class="btn quiet" id="edit">继续调整</button>
        ${saveMarkup}
      </div>
    </main>`)
  drawWork(art)
  button('back').onclick = () => home(true)
  button('album').onclick = () => void album()
  button('edit').onclick = () => void enter(true)
  button('collect').onclick = () => {
    if (!state.collectedAt) setState({ ...state, collectedAt: Date.now(), updatedAt: Date.now() })
    void album()
  }
  el('finish-title').focus({ preventScroll: true })
}

async function album() {
  const hasWork = Boolean(state.collectedAt)
  navigate('album', `
    <header class="masthead"><div class="site-width mast-inner"><button class="btn quiet" id="back">${icon('back')}<span>套装</span></button></div></header>
    <main class="site-width album"><h1>我的贴纸册</h1>
      ${hasWork ? workInFrame() : `<div class="empty-album">${icon('album')}<p>贴好一整套，再把它收进这里。</p><button class="btn primary" id="start">${state.completedAt ? '查看作品' : state.placed.length ? '继续贴' : '开始贴'}${icon('arrow')}</button><p class="home-message" id="load-message" aria-live="polite"></p></div>`}
      ${saveMarkup}
    </main>`)
  button('back').onclick = () => home(true)
  if (hasWork) {
    const art = await loadArt(state).catch(() => undefined)
    if (art && view === 'album') drawWork(art)
  } else button('start').onclick = () => void enter()
}

const restoration = saves.read()
home()
void restoration.then(loaded => {
  if (loaded) state = loaded
  if (view === 'home') {
    home()
    const preview = app.querySelector<HTMLImageElement>('.print-aperture img')
    if (preview && !savingData()) void preview.decode().then(() => {
      if (preview.isConnected && !opening && !state.completedAt) {
        void loadArt(state).catch(() => {})
        void import('./desk').catch(() => {})
      }
    }).catch(() => {})
  }
  else if (view === 'album') void album()
})
