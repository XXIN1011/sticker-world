import { sectionBounds } from '../engine/camera/sections'
import { icon } from '../icons'
import type { Kit, Scene } from '../content/catalog'
import type { Art } from '../content/art'
import type { Desk } from '../engine/desk'
import { button, el, cover } from './shared'
export function showSheet(art: Art, page: number) {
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

export function referenceMarkup(scene: Kit, regions = false) {
  return `<dialog id="reference-dialog" class="reference-dialog" data-kit="${scene.id}" data-format="${scene.format}" aria-labelledby="reference-title">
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

export function referenceDialog(scene: Kit & Partial<Pick<Scene, 'regions' | 'pieces'>>, desk?: Desk, work?: HTMLCanvasElement) {
  const dialog = el<HTMLDialogElement>('reference-dialog')
  const scroll = el('reference-scroll')
  const img = scroll.querySelector('img')!
  let zoom = 1
  let sharper = !!work
  const maxZoom = scene.referenceZoom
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
    if (work && !img.src.startsWith('blob:')) {
      work.toBlob(blob => {
        if (!blob || !img.isConnected) return
        const url = URL.createObjectURL(blob)
        img.src = url
        void img.decode().catch(() => {}).finally(() => URL.revokeObjectURL(url))
      })
    }
    dialog.showModal()
    if (desk && scene.navigation) button('reference-region').disabled = !desk?.area
    change(zoom)
    button('reference-close').focus()
  }
  button('reference-in').onclick = () => change(zoom + .5)
  button('reference-out').onclick = () => change(zoom - .5)
  if (desk && scene.navigation) button('reference-region').onclick = () => {
    const region = scene.regions?.find(region => region.id === desk.area)
    if (!region) return
    const area = sectionBounds(region.bounds, scene.pieces?.filter(p => p.region === region.id) ?? [])
    change(Math.min(scene.width / area.width, scene.height / area.height) * .87, {
      x: (area.x + area.width / 2) / scene.width, y: (area.y + area.height / 2) / scene.height,
    })
  }
  button('reference-close').onclick = () => dialog.close()
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
}
