import type { App } from '../app/application'
import { icon } from '../icons'
import { wireRestart } from '../ui/status'
import { referenceDialog, referenceMarkup, showSheet } from '../ui/reference'
import { button, el, saveMarkup, restartDialog, restartMarkup, afterDragControl, savingData } from '../ui/shared'
import type { Desk } from '../engine/desk'
import { denseSheet, sheetNavigation } from '../engine/camera/sections'
import type { Progress } from '../engine/core/rules'
import { loadStickerPage, type Art } from '../content/art'
import { feedback, type BoardNotice } from '../ui/feedback'
export function workshop(ctx: App, art: Art, DeskClass: typeof Desk) {
  const { navigate, home, finished } = ctx
  const session = ctx.active
  const { scene } = art
  const total = scene.pieces.length
  const regions = scene.navigation ? scene.regions : undefined
  const pageMenu = scene.navigation || scene.groupedSheets
  const canRestart = scene.restart
  const { sections, byPage, sectionIndex, toggle, target } = sheetNavigation(scene, matchMedia('(max-width: 374px)').matches)
  const sheetPieces = () => sections[sectionIndex(session.progress)]?.pieces ?? byPage[session.progress.page]
  let changingPage = false
  let optionState = ''
  navigate('desk', `
    <main class="workbench" data-kit="${scene.id}" data-format="${scene.format}">
      <header class="work-head">
        <div class="work-nav"><button class="btn quiet back-btn" id="back" aria-label="回到套装">${icon('back')}<span>套装</span></button><h1>${scene.name}</h1></div>
        <div class="progress"><div class="progress-data"><span>贴纸进度</span><b id="count"></b></div><progress id="progress" max="${total}" aria-label="贴纸进度"></progress></div>
        <button class="btn secondary reference-btn" id="reference">${icon('image')}<span>查看成品</span></button>
      </header>
      <div class="desk" id="desk">
        <section class="board-panel" aria-label="底卡">
          <div class="panel-head">${regions ? `<select class="work-select" id="region-select" aria-label="前往底卡区域"><option value="">${scene.panorama}</option>${regions.map(region => `<option value="${region.id}">${region.label}</option>`).join('')}</select>` : '<h2>造景底卡</h2>'}<div class="zoom-tools" aria-label="底卡缩放">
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
        <section class="sheet-panel${pageMenu ? ' large-kit-sheet' : ''}" aria-label="贴纸页">
          <div class="panel-head">${pageMenu ? `<select class="work-select" id="sheet-select" aria-label="跳转到贴纸页"></select>` : '<h2>贴纸页 <span id="sheet-name"></span></h2>'}
            <div class="page-controls">
              ${scene.groupedSheets ? '<button class="sheet-detail" id="sections">分区放大</button>' : scene.sheetMode === 'detail' ? '<button class="sheet-detail" id="sheet-detail" aria-label="放大贴纸页">放大</button>' : ''}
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
        <div class="work-actions"><span id="remaining"></span>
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
    const zoom = ctx.desk?.magnification ?? 1
    el<HTMLProgressElement>('progress').value = count
    el('count').textContent = `${count} / ${total}`
    const grouped = !!state.section
    const position = grouped ? sectionIndex(state) : state.page
    const length = grouped ? sections.length : scene.pages.length
    if (regions) el<HTMLSelectElement>('region-select').value = ctx.desk?.area ?? ''
    const key = grouped + '/' + count
    const remaining = (pieces: typeof scene.pieces) => {
      const n = pieces.filter(p => !state.placed.includes(p.id)).length
      return n ? '余 ' + n + ' 片' : '已完成'
    }
    if (pageMenu) {
      const select = el<HTMLSelectElement>('sheet-select')
      if (scene.groupedSheets) {
        const toggle = button('sections')
        toggle.disabled = changingPage
        toggle.textContent = grouped ? '整页' : '分区放大'
        toggle.setAttribute('aria-pressed', String(grouped))
        if (select.dataset.grouped !== String(grouped)) {
          select.dataset.grouped = String(grouped)
          select.setAttribute('aria-label', grouped ? '选择贴纸分区' : '跳转到贴纸页')
        }
        el('sheet-window').dataset.page = String(state.page)
      }
      if (optionState !== key) {
        const options = grouped
          ? sections.map(s => s.label + ' · ' + remaining(s.pieces) + ' · 第 ' + (s.page + 1) + ' 页')
          : scene.pages.map((p,i) => (i+1) + '. ' + p.label + ' · ' + remaining(byPage[i]))
        select.replaceChildren(...options.map((text, i) => new Option(text, String(i))))
        optionState = key
      }
      select.value = String(position)
      select.disabled = changingPage
    } else el('sheet-name').textContent = scene.pages[state.page].label
    el('remaining').textContent = (grouped ? '本组' : '本页') + remaining(sheetPieces())
    el('page-number').textContent = `${position + 1} / ${length}`
    button('previous').disabled = changingPage || position === 0
    if (scene.sheetMode === 'detail') button('sheet-detail').disabled = changingPage
    button('next').disabled = changingPage || position === length - 1
    button('undo').disabled = !state.history.length
    button('return').hidden = !ctx.desk?.loose
    button('finish-edit').hidden = !state.completedAt
    button('zoom-out').disabled = zoom <= 1
    button('zoom-in').disabled = zoom >= scene.maxZoom
    el('zoom-reset').textContent = `${Math.round(zoom * 100)}%`
  }
  const tell = (message: string, notice?: BoardNotice) => {
    if (ctx.view !== 'desk') return
    el('work-note').textContent = message
    el('board-feedback').hidden = !notice
    if (notice) {
      el('board-feedback').dataset.edge = notice.edge ?? 'bottom'
      el('board-feedback-title').textContent = notice.title
      el('board-feedback-detail').textContent = notice.detail
    }
  }
  const first = session.progress
  const autoGroup = scene.groupedSheets && !first.section && !first.fullSheet && !first.updatedAt &&
    !first.placed.length && matchMedia('(pointer: coarse) and (max-width: 640px)').matches &&
    denseSheet(scene, first.page, el('sheet-window').getBoundingClientRect())
  const initial = autoGroup ? sections.find(s => s.page === first.page) : undefined
  if (initial) session.initialView({ section: initial.id, sectionPart: initial.part })
  const currentDesk = new DeskClass(el('desk'), el('board-window'), el('sheet-window'), el<HTMLDivElement>('stage'), art, {
    progress: () => session.progress, sheetPieces,
    act: action => {
      const wasDone = session.progress.completedAt
      session.act(scene, action)
      ctx.desk?.sync()
      if (session.progress.completedAt && !wasDone) ctx.later(() => {
        if (ctx.desk === currentDesk && session.progress.completedAt && !currentDesk.loose) finished(art)
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 210)
    },
    rememberCamera: camera => {
      if (ctx.active !== session) return
      const previous = session.progress.camera
      if (previous && previous.x === camera.x && previous.y === camera.y && previous.scale === camera.scale && previous.region === camera.region) return
      session.update({ ...session.progress, camera, updatedAt: Date.now() })
    },
    tell: event => feedback(event, tell), change,
  })
  if (scene.paperColor) el('sheet-window').parentElement!.style.background = scene.paperColor
  ctx.desk = currentDesk
  if (initial) {
    currentDesk.focusArea(initial.id, false)
    session.initialView({camera: currentDesk.camera})
  }
  if (session.progress.section) tell('拖起本组贴纸对准虚线，点「整页」查看原排版。')
  change()
  button('back').onclick = () => home(true)
  button('hint').onclick = () => ctx.desk?.hint()
  afterDragControl(button('return'), () => { if (currentDesk.loose) currentDesk.returnPiece() })
  button('finish-edit').onclick = () => finished(art)
  afterDragControl(button('undo'), () => {
    ctx.desk?.returnPiece()
    session.undo(scene)
    ctx.desk?.sync()
    tell('已撤销上一次落贴或揭回。')
  })
  const page = async (next: number, section?: string, part = 0) => {
    if (changingPage || next < 0 || next >= scene.pages.length) return
    changingPage = true
    currentDesk.interrupt()
    change()
    el('page-number').setAttribute('aria-busy', 'true')
    try {
      await loadStickerPage(scene, next, 'high')
      if (ctx.desk !== currentDesk) return
      currentDesk.interrupt()
      const focus = target(session.progress, next, currentDesk.area, section)
      if (focus !== undefined) currentDesk.focusArea(focus, false)
      if (next !== session.progress.page || scene.groupedSheets) session.update({ ...session.progress, page: next, section, sectionPart: section ? part : undefined,
        fullSheet: scene.groupedSheets && !section, updatedAt: Date.now(),
        ...(focus !== undefined && { camera: currentDesk.camera }),
      })
      currentDesk.sync()
      const loose = currentDesk.loose
      if (loose) el('work-note').textContent = `${loose.name}已暂放，拖向虚线轮廓即可调整。`
      else if (section) tell(`已放大${scene.regions?.find(r => r.id === section)?.label}，拖起贴纸试试。`)
      else tell(scene.groupedSheets ? '点「分区放大」挑选小贴纸，拖到底卡上对准虚线。' : `已翻到第 ${next + 1} 页。`)
    } catch {
      if (ctx.desk === currentDesk) tell('贴纸页加载失败，请再翻一次。', {
        title: '贴纸页暂时打不开', detail: '请再试一次翻页。',
      })
    } finally {
      changingPage = false
      if (ctx.desk === currentDesk) {
        el('page-number').removeAttribute('aria-busy')
        change()
      }
    }
  }
  const goTo = (index: number) => {
    if (!session.progress.section) return void page(index)
    const entry = sections[index]
    if (entry) void page(entry.page, entry.id, entry.part)
  }
  const position = () => session.progress.section ? sectionIndex(session.progress) : session.progress.page
  if (scene.groupedSheets) button('sections').onclick = () => {
    const state = session.progress
    const group = toggle(state, currentDesk.area)
    void page(state.page, group?.id, group?.part)
  }
  button('previous').onclick = () => goTo(position() - 1)
  if (scene.sheetMode === 'detail') button('sheet-detail').onclick = () => {
    currentDesk.beforeDialog()
    showSheet(art, session.progress.page)
  }
  button('next').onclick = () => goTo(position() + 1)
  if (regions) {
    const areas = el<HTMLSelectElement>('region-select')
    areas.onchange = () => currentDesk.focusArea(areas.value)
  }
  if (pageMenu) {
    const sheets = el<HTMLSelectElement>('sheet-select')
    sheets.onchange = () => goTo(Number(sheets.value))
  }
  button('zoom-in').onclick = () => ctx.desk?.changeZoom(1)
  button('zoom-out').onclick = () => ctx.desk?.changeZoom(-1)
  button('zoom-reset').onclick = () => ctx.desk?.changeZoom(0)
  referenceDialog(scene, currentDesk)
  wireRestart(ctx)
  if (!savingData()) ctx.later(() => {
    if (ctx.desk !== currentDesk) return
    const state = session.progress
    const next = state.page + 1 < scene.pages.length ? state.page + 1 : state.page - 1
    if (next >= 0) void loadStickerPage(scene, next, 'low').catch(() => {})
  }, 550)
}
