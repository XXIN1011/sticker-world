import { describe, expect, it } from 'vitest'
import { kits } from './content/catalog'
import { upgradeIsland } from '../content/legacy/grocery/upgrade'
import { commit, fit, forward, fresh, heldTop, inverse, restore, snap, undo } from './engine/core/rules'

const scene = await kits.find(k => k.id === 'corner-bakery')!.open()
const grocery = await kits.find(k => k.id === 'grocery')!.open()
const { byId } = scene
const cup = byId.get('cup')!
const tray = byId.get('tray')!
const counter = byId.get('counter')!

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
    const prerequisite = new Set(['counter'])
    for (const scale of [.31, .7, 1.4, 3]) {
      const t = { x: 43, y: -14, scale }
      const offset = (px: number) => ({ x: cup.target[0] + px / scale, y: cup.target[1] })
      expect(snap(cup, offset(13.6), t, false, prerequisite).kind).toBe('place')
      expect(snap(cup, offset(14.4), t, false, prerequisite).kind).toBe('rest')
      expect(snap(cup, offset(19.7), t, true, prerequisite).kind).toBe('place')
      expect(snap(cup, offset(20.4), t, true, prerequisite).kind).toBe('rest')
    }
  })

  it('对准时才告知缺失前置件，相似零件使用各自的位置', () => {
    const b = { x: 20, y: 14, scale: .6 }
    expect(snap(tray, { x: 40, y: 40 }, b, true, new Set())).toEqual({ kind: 'rest' })
    expect(snap(tray, { x: tray.target[0], y: tray.target[1] }, b, true, new Set())).toEqual({ kind: 'blocked', prerequisite: 'counter' })
    const bun = byId.get('bun')!
    const croissant = byId.get('croissant')!
    for (const scale of [.25, b.scale, 1.5]) {
      expect(snap(bun, { x: croissant.target[0], y: croissant.target[1] }, { ...b, scale }, true, new Set(['tray'])).kind).toBe('rest')
    }
  })
})

describe('确认状态', () => {
  it('升级已收藏的杂货铺时保留完成标记和所有贴纸', () => {
    const old = { ...fresh(), placed: grocery.pieces.filter(piece => !piece.id.startsWith('person-')).map(piece => piece.id),
      completedAt: 80, collectedAt: 90 }
    const upgraded = restore(grocery, grocery.upgrades.find(upgrade => upgrade.fromVersion === 3)!.migrate(old))
    expect(upgraded.placed).toHaveLength(grocery.pieces.length)
    expect(upgraded.completedAt).toBe(80)
    expect(upgraded.collectedAt).toBe(90)
  })

  it('旧版已揭掉的苹果篮不会因临时补纸衬而留下挡件', () => {
    const history = [
      { id: 'island-crate-1', kind: 'place' }, { id: 'offer-1', kind: 'place' },
      { id: 'offer-1', kind: 'remove' }, { id: 'island-crate-1', kind: 'remove' },
      { id: 'front-counter', kind: 'place' },
    ] as const
    const current = restore(grocery, upgradeIsland({ ...fresh(), placed: ['front-counter'], history: [...history] }))
    expect(current.placed).toEqual(['front-counter'])
    expect(current.history.at(-1)).toEqual(history.at(-1))
    expect(undo(grocery, current).placed).toEqual([])
  })

  it('按套装恢复区域视口，并限制过期或损坏的坐标', () => {
    const camera = { x: 1650, y: 1105, scale: 4.12, region: 'counter' }
    const state = { ...fresh(), page: 8, camera }
    expect(restore(grocery, state)).toEqual(state)
    expect(restore(grocery, { ...state, camera: { x: -50, y: 2900, scale: 200, region: 'unknown' } }).camera)
      .toEqual({ x: 0, y: grocery.height, scale: grocery.maxZoom, region: undefined })
    expect(restore(grocery, { ...state, camera: { ...camera, x: NaN } }).camera).toBeUndefined()
    expect(restore(scene, state).camera).toBeUndefined()
  })

  it('禁止重复放置或揭回载物，撤销按确认顺序执行', () => {
    const init = fresh()
    expect(commit(scene, init, { kind: 'place', id: tray.id })).toBe(init)
    const first = commit(scene, init, { kind: 'place', id: counter.id })
    expect(commit(scene, first, { kind: 'place', id: counter.id })).toBe(first)
    const second = commit(scene, first, { kind: 'place', id: tray.id })
    expect(commit(scene, second, { kind: 'remove', id: counter.id })).toBe(second)
    const removed = commit(scene, second, { kind: 'remove', id: tray.id })
    expect(undo(scene, removed).placed).toEqual(second.placed)
    expect(undo(scene, second).placed).toEqual(first.placed)
  })

  it('恢复已确认快照，剔除未知和缺少支持件的零件', () => {
    const state = commit(scene, fresh(), { kind: 'place', id: 'counter' }, 99)
    expect(restore(scene, state)).toEqual(state)
    const invalid = { ...state, placed: ['bun', 'garbage', 'window', 'window'], page: 99 }
    expect(restore(scene, invalid)).toMatchObject({ placed: ['window'], history: [], completedAt: null, page: scene.pages.length - 1 })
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
