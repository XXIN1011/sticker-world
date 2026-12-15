import { describe, expect, it } from 'vitest'
import { kits } from './content/catalog'
import { commit, fit, forward, fresh, heldTop, inverse, restore, snap, undo } from './engine/core/rules'

const scene = await kits.find(k => k.id === 'picnic')!.open()
const { byId } = scene
const elf = byId.get('p1-93')!
const tray = byId.get('p1-104')!
const steak = byId.get('p1-98')!
const chicken = byId.get('p1-86')!

describe('坐标与放置', () => {
  it('正反变换与抓握锚点在缩放和平移后保持一致', () => {
    const t = fit({ x: 18, y: 40, width: 406, height: 281 }, scene.width, scene.height)
    const p = { x: 137.2, y: 32 }
    const roundTrip = inverse(forward(p, t), t)
    expect(roundTrip.x).toBeCloseTo(p.x)
    expect(roundTrip.y).toBeCloseTo(p.y)
    const cursor = { x: 520, y: 119 }
    const grip = { x: 44.5, y: 19.2 }
    for (const scale of [.45, .79, 2.14]) {
      const top = heldTop(cursor, grip, scale)
      expect(forward(grip, { ...top, scale })).toEqual(cursor)
    }
  })

  it('吸附阈值使用 CSS 像素，与缩放级别无关', () => {
    const prerequisite = new Set(tray.requires)
    for (const scale of [.31, .7, 1.4, 3]) {
      const t = { x: 43, y: -14, scale }
      const offset = (px: number) => ({ x: tray.target[0] + px / scale, y: tray.target[1] })
      expect(snap(tray, offset(13.6), t, false, prerequisite).kind).toBe('place')
      expect(snap(tray, offset(14.4), t, false, prerequisite).kind).toBe('rest')
      expect(snap(tray, offset(19.7), t, true, prerequisite).kind).toBe('place')
      expect(snap(tray, offset(20.4), t, true, prerequisite).kind).toBe('rest')
    }
  })

  it('对准时才告知缺失前置件，相似零件使用各自的位置', () => {
    const b = { x: 20, y: 14, scale: .6 }
    expect(snap(tray, { x: 40, y: 40 }, b, true, new Set())).toEqual({ kind: 'rest' })
    expect(snap(tray, { x: tray.target[0], y: tray.target[1] }, b, true, new Set())).toEqual({ kind: 'blocked', prerequisite: elf.id })
    for (const scale of [.25, b.scale, 1.5]) {
      expect(snap(steak, { x: chicken.target[0], y: chicken.target[1] }, { ...b, scale }, true, new Set(steak.requires)).kind).toBe('rest')
    }
  })
})

describe('确认状态', () => {
  it('按套装恢复区域视口，并限制过期或损坏的坐标', () => {
    const camera = { x: 650, y: 1105, scale: 4.12, region: 'tree' }
    const state = { ...fresh(), page: 2, camera }
    expect(restore(scene, state)).toEqual(state)
    expect(restore(scene, { ...state, camera: { x: -50, y: 2900, scale: 200, region: 'unknown' } }).camera)
      .toEqual({ x: 0, y: scene.height, scale: scene.maxZoom, region: undefined })
    expect(restore(scene, { ...state, camera: { ...camera, x: NaN } }).camera).toBeUndefined()
    expect(restore({ ...scene, regions: undefined }, state).camera).toBeUndefined()
  })

  it('禁止重复放置或揭回载物，撤销按确认顺序执行', () => {
    const init = fresh()
    expect(commit(scene, init, { kind: 'place', id: tray.id })).toBe(init)
    const first = commit(scene, init, { kind: 'place', id: elf.id })
    expect(commit(scene, first, { kind: 'place', id: elf.id })).toBe(first)
    const second = commit(scene, first, { kind: 'place', id: tray.id })
    expect(commit(scene, second, { kind: 'remove', id: elf.id })).toBe(second)
    const removed = commit(scene, second, { kind: 'remove', id: tray.id })
    expect(undo(scene, removed).placed).toEqual(second.placed)
    expect(undo(scene, second).placed).toEqual(first.placed)
  })

  it('恢复已确认快照，剔除未知和缺少支持件的零件', () => {
    const state = commit(scene, fresh(), { kind: 'place', id: elf.id }, 99)
    expect(restore(scene, state)).toEqual(state)
    const invalid = { ...state, placed: [steak.id, 'garbage', chicken.id, chicken.id, elf.id, elf.id], page: 99 }
    expect(restore(scene, invalid)).toMatchObject({ placed: [elf.id], history: [], completedAt: null, page: scene.pages.length - 1 })
  })

  it('最后一次确认在同一个快照内产生完成标记', () => {
    let state = fresh()
    while (state.placed.length < scene.pieces.length) {
      const next = scene.pieces.find(piece => !state.placed.includes(piece.id) && piece.requires.every(id => state.placed.includes(id)))
      expect(next).toBeDefined()
      state = commit(scene, state, { kind: 'place', id: next!.id }, 123)
    }
    expect(restore(scene, state)).toEqual(state)
    expect(state.completedAt).toBe(123)
    expect(undo(scene, state).completedAt).toBeNull()
  })
})

for (const kit of kits) {
  it(kit.name + ' · 已收藏作品揭回并撤销后恢复收藏和完成时间', async () => {
    const scene = await kit.open()
    const original = restore(scene, {...fresh(), placed:scene.pieces.map(p=>p.id), completedAt:100, collectedAt:150})
    const top = scene.layers.findLast(p=>!scene.pieces.some(child=>child.requires.includes(p.id)))!
    const taken = commit(scene,original,{kind:'remove',id:top.id},200)
    const recovered = undo(scene,restore(scene,restore(scene,taken)),300)
    expect(recovered).toMatchObject({completedAt:100,collectedAt:150,updatedAt:300,history:[]})
    expect(new Set(recovered.placed)).toEqual(new Set(original.placed))
  })
}
