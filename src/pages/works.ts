import type { App } from '../app/application'
import { icon } from '../icons'
import { wireRestart } from '../ui/status'
import { referenceDialog, referenceMarkup } from '../ui/reference'
import { button, el, saveMarkup, restartDialog, restartMarkup, startLabel } from '../ui/shared'
import type { Kit } from '../content/catalog'
import { loadArt, type Art } from '../content/art'
import { paintScene } from '../engine/render/painter'
import type { Progress } from '../engine/core/rules'
function drawWork(canvas: HTMLCanvasElement, art: Art, state: Progress) {
  const context = canvas.getContext('2d')!
  context.scale(2, 2)
  paintScene(context, art, new Set(state.placed))
}

function workInFrame(scene: Kit, canvasId = 'actual-work') {
  return `<figure class="cover-print complete-print"><div class="print-aperture">
    <canvas id="${canvasId}" width="${scene.width * 2}" height="${scene.height * 2}" role="img" aria-label="用已贴零件合成的作品：${scene.name}"></canvas>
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
    if (!state.collectedAt) active.collect()
    album()
  }
  el('finish-title').focus({ preventScroll: true })
}

export function album(ctx: App) {
  const { sessions, navigate, active, home, enter } = ctx
  const works = sessions.filter(session => session.progress.collectedAt)
  const canvasId = (i: number) => i === 0 ? 'actual-work' : `actual-work-${i}`
  navigate('album', `
    <header class="masthead"><div class="site-width mast-inner"><button class="btn quiet" id="back">${icon('back')}<span>套装</span></button></div></header>
    <main class="site-width album"><h1>我的贴纸册</h1>
      ${works.length ? `<div class="album-works">${works.map(({ kit: scene }, i) => workInFrame(scene, canvasId(i))).join('')}</div>` :
      `<div class="empty-album">${icon('album')}<p>贴好一整套，再把它收进这里。</p><button class="btn primary" id="start">${startLabel(active.progress)}${icon('arrow')}</button></div>`}
      <p class="home-message" id="load-message" aria-live="polite"></p>
      ${saveMarkup}
    </main>`)
  button('back').onclick = () => home(true)
  if (!works.length) button('start').onclick = () => void enter()
  works.forEach(({ kit, progress }, i) => {
    const canvas = el<HTMLCanvasElement>(canvasId(i))
    void kit.open().then(scene => loadArt(scene, progress)).then(art => {
      if (canvas.isConnected) drawWork(canvas, art, progress)
    }).catch(() => {
      if (canvas.isConnected) el('load-message').textContent = '作品素材加载失败，返回套装后可重新打开贴纸册。'
    })
  })
}

