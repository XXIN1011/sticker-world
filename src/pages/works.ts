import type { App } from '../app/application'
import { icon } from '../icons'
import { wireRestart, updateSave } from '../ui/status'
import { referenceDialog, referenceMarkup } from '../ui/reference'
import { button, el, saveMarkup, restartDialog, restartMarkup, startLabel } from '../ui/shared'
import { type Art } from '../content/art'
import { paintScene } from '../engine/render/painter'
import { albumIndex, keyFor, summarize, thumbnail } from '../storage/queue'
import { archived, archiveURL } from './archive'
import type { Progress } from '../engine/core/rules'
function drawWork(canvas: HTMLCanvasElement, art: Art, state: Progress) {
  const context = canvas.getContext('2d')!
  context.scale(canvas.width / art.scene.width, canvas.height / art.scene.height)
  paintScene(context, art, new Set(state.placed))
}

function makePreview(work: HTMLCanvasElement) {
  return new Promise<Blob | null>(resolve => {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 800 / Math.max(work.width, work.height))
    canvas.width = Math.round(work.width * scale)
    canvas.height = Math.round(work.height * scale)
    canvas.getContext('2d')!.drawImage(work, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(resolve, 'image/webp', .9)
  }).catch(() => null)
}

function workInFrame(scene: Art['scene'], canvasId = 'actual-work') {
  const scale = Math.min(scene.boardScale ?? 2, 4096 / Math.max(scene.width, scene.height), Math.sqrt(12000000 / (scene.width * scene.height)))
  return `<figure class="cover-print complete-print"><div class="print-aperture">
    <canvas id="${canvasId}" width="${Math.round(scene.width * scale)}" height="${Math.round(scene.height * scale)}" role="img" aria-label="用已贴零件合成的作品：${scene.name}"></canvas>
    </div><figcaption><span>${icon('check')} ${scene.name}</span><i>${scene.subtitle}</i></figcaption></figure>`
}

export function finished(ctx: App, art: Art) {
  const { active, navigate, home, album, enter } = ctx
  const { scene } = art
  const state = active.progress
  const canRestart = scene.restart
  navigate('finished', `
    <header class="masthead"><div class="site-width mast-inner">
      <button class="btn quiet" id="back">${icon('back')}<span>套装</span></button>
      <button class="btn secondary" id="album">${icon('album')}<span>贴纸册</span></button>
    </div></header>
    <main class="site-width finished" data-kit="${scene.id}" data-format="${scene.format}">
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
  if (scene.inspect) referenceDialog(scene, undefined, work)
  button('back').onclick = () => home(true)
  button('album').onclick = album
  button('edit').onclick = () => void enter(true)
  wireRestart(ctx)
  button('collect').onclick = () => {
    if (!state.collectedAt) active.collect(makePreview(work))
    album()
  }
  el('finish-title').focus({ preventScroll: true })
}

type Entry = {
  key: string; name: string; width: number; height: number
  stamp: number; cover: string; full: string; history: boolean
}

export function album(ctx: App) {
  const { sessions, navigate, active, home, enter } = ctx
  navigate('album', `
    <header class="masthead"><div class="site-width mast-inner"><button class="btn quiet" id="back">${icon('back')}<span>套装</span></button></div></header>
    <main class="site-width album"><h1>我的贴纸册</h1>
      <div id="collection" class="album-works"></div>
      <p class="home-message" id="load-message" aria-live="polite">正在翻开贴纸册…</p>
      ${saveMarkup}
    </main>`)
  button('back').onclick = () => home(true)
  const host = el('collection')
  const note = el('load-message')
  const urls: string[] = []
  const entries = new Map<Element, Entry>()
  const observer = new IntersectionObserver(changes => {
    for (const change of changes) {
      if (!change.isIntersecting) continue
      observer.unobserve(change.target)
      const img = change.target as HTMLImageElement
      const item = entries.get(img)!
      // All pieces snap to fixed targets. Legacy saves without a thumbnail
      // can use the verified full composition's cover without loading atlases.
      void thumbnail(item.key, item.stamp).catch(() => undefined).then(blob => {
        if (!img.isConnected) return
        if (blob) {
          const url = URL.createObjectURL(blob)
          urls.push(url)
          img.onerror = () => { img.onerror = null; img.src = item.cover }
          img.src = url
        } else img.src = item.cover
      })
    }
  }, { rootMargin: '160px' })
  ctx.onLeave(() => { observer.disconnect(); urls.forEach(url => URL.revokeObjectURL(url)) })
  const ids = [...sessions.map(s => s.kit.id), ...archived.map(a => a.id)]
  void albumIndex(ids).then(index => {
    if (!host.isConnected) return
    const works: Entry[] = []
    for (const session of sessions) {
      const kit = session.kit, key = keyFor(kit)
      const state = ['saving','error'].includes(session.saves.status)
        ? summarize(session.progress) : index.get(key) ?? (session.saves.writable ? summarize(session.progress) : undefined)
      if (!state?.collectedAt || state.count !== kit.total) continue
      works.push({ ...kit, key, stamp: state.collectedAt, cover: kit.asset(kit.cover), full: kit.asset(kit.reference), history: false })
    }
    for (const kit of archived) {
      for (const [key, state] of index) {
        if (!key.startsWith(kit.id + ':') || !state.collectedAt) continue
        works.push({ ...kit, key, stamp: state.collectedAt, cover: archiveURL(kit.id,'cover'),
          full: key === keyFor(kit) ? archiveURL(kit.id,'reference') : '?kit=' + kit.id, history: true })
      }
    }
    note.textContent = ''
    if (!works.length) {
      host.innerHTML = `<div class="empty-album">${icon('album')}<p>贴好一整套，再把它收进这里。</p>
        <button class="btn primary" id="start">${startLabel(active.progress)}${icon('arrow')}</button></div>`
      if (active.saves.status === 'unread') {
        button('start').textContent = '返回套装'
        button('start').onclick = () => location.assign('./')
      } else {
        button('start').onclick = () => void enter()
        updateSave(ctx)
      }
      return
    }
    for (const [i, item] of works.sort((a,b) => b.stamp - a.stamp).entries()) {
      const figure = document.createElement('figure')
      figure.className = 'cover-print complete-print'
      const title = item.name + (item.history ? ' · 已归档 v' + item.key.split(':')[1] : '')
      figure.innerHTML = `<a class="print-aperture" href="${item.full}" aria-label="查看${title}">
        <img id="actual-work${i ? '-' + i : ''}" width="${item.width}" height="${item.height}" alt="${title}"></a>
        <figcaption><span>${icon('check')} ${title}</span><i>查看大图 ↗</i></figcaption>`
      const img = figure.querySelector('img')!
      img.style.aspectRatio = item.width + ' / ' + item.height
      host.append(figure)
      entries.set(img, item)
      observer.observe(img)
    }
  }).catch(() => {
    if (host.isConnected) {
      note.textContent = '贴纸册读取失败。'
      const retry = document.createElement('button')
      retry.className = 'btn quiet'
      retry.textContent = '重新打开'
      retry.onclick = ctx.album
      note.append(retry)
    }
  })
}
