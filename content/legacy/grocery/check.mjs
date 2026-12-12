import assert from 'node:assert/strict'
import { onPlane } from '../../../scripts/grocery-composition.mjs'
import { artwork } from '../../../scripts/grocery-plan.mjs'
import { atDepth, entry } from '../../../scripts/grocery-scale.mjs'

export default async function checkGrocery(scene, pieces, alphaAt) {
  assert.equal(scene.pieces.length, 245)
  assert.equal(scene.pages.length, 12)
  assert.equal(scene.regions.length, 8)
  assert.deepEqual([scene.width, scene.height], [2160, 1800])
  const layouts = new Map(artwork.map(({piece,layout}) => [piece.id,layout]))
  const clearDoor = (layouts.get('store-entry').height - 31) / atDepth(entry.floor)
  const counterFace = (layouts.get('front-counter').height - 62) / atDepth(1353)
  const caseWidth = (layouts.get('fridge-shell').width - 12) / atDepth(737)
  const sixPackWidth = (layouts.get('delivery-box').width - 3) / atDepth(1408)
  const between = (value, low, high) => value >= low && value <= high
  assert(between(clearDoor, entry.clearCm - 12, entry.clearCm + 12) && between(counterFace, 78, 99), '门与收银台应与成人投影同尺度')
  assert(between(caseWidth, 125, 204) && between(sixPackWidth, 42, 67), '双门冷柜和汽水箱应保持容量与物件尺寸的关系')
  for (const id of ['candy-shelf', 'grain-shelf', 'fridge-shell', 'peg-wall']) {
    const item=layouts.get(id)
    const cabinetHeight=(item.height - 12) / atDepth(item.target[1] + item.height)
    assert(between(cabinetHeight, 180, 218), `${id} 应落在约两米的店内陈列高度`)
  }
  const doorHeight=clearDoor*atDepth(entry.floor)*layouts.get('store-entry').sy
  for (const id of ['person-shopper','person-clerk','person-loader','person-grocer']) {
    const person=pieces.get(id)
    assert(between(person.height/doorHeight,.63,.88) && person.requires.length===0, `人物尺寸或前置关系有误 ${id}`)
  }
  for (const item of scene.pieces.filter(piece => /^fridge-(back|front)-/.test(piece.id))) {
    assert(between(layouts.get(item.id).height / atDepth(737), 10, 35), `冷柜商品的投影超出包装尺寸 ${item.id}`)
  }
  console.log(`按同一投影校验门、台面、冷柜与六瓶箱 ${[clearDoor,counterFace,caseWidth,sixPackWidth].map(Math.round).join(' / ')} cm`)
  const gaps = scene.pages.map(() => [])
  for (const piece of scene.pieces) {
    const { region, page, sheet: [x, y, scale], width, height, requires } = piece
    assert.equal(region, scene.pages[page].region)
    const bounds = scene.regions.find(area => area.id === region).bounds
    const [gx, gy] = piece.target.map((value, i) => value + piece.pick[i])
    assert(gx >= bounds.x && gx <= bounds.x + bounds.width && gy >= bounds.y && gy <= bounds.y + bounds.height,
      `区域跳转后无法直接抓到目标 ${piece.id}`)
    for (const id of requires) assert(pieces.get(id).layer < piece.layer, `${piece.id} 的前置件必须贴在后层 ${id}`)
    const rect = [x - width * scale / 2, y - height * scale / 2, x + width * scale / 2, y + height * scale / 2]
    for (const [left, top, right, bottom, id] of gaps[page]) {
      assert(rect[2] + 7 <= left || rect[3] + 7 <= top || right + 7 <= rect[0] || bottom + 7 <= rect[1],
        `贴纸页没有留出揭取间隙 ${piece.id} / ${id}`)
    }
    gaps[page].push([...rect, piece.id])
  }
  for (const region of scene.regions) {
    const playable = scene.pieces.filter(piece => piece.region === region.id)
    assert.deepEqual(new Set(playable.map(piece => piece.size)), new Set(['small', 'medium', 'large']))
    console.log(`${region.label} ${playable.length} 片 · ${gaps.flatMap((entries, i) => scene.pages[i].region === region.id ? [i + 1] : []).join('、')} 页`)
  }
  for (const id of ['fridge-door-left', 'fridge-door-right']) {
    const { width, height, pick, requires } = pieces.get(id)
    const glass = await alphaAt(id, Math.floor(width / 2), Math.floor(height * .8))
    assert(glass > 15 && glass < 80 && await alphaAt(id, ...pick) > 220, `柜门应同时保有半透玻璃和实色抓点 ${id}`)
    assert(requires.some(key => key.startsWith('fridge-back-')) && requires.some(key => key.startsWith('fridge-front-')))
  }
  const alphaOnBoard = (id, x, y) => {
    const [left, top] = pieces.get(id).target
    const [px,py] = onPlane('street',x,y).map(Math.round)
    return alphaAt(id, px-left, py-top)
  }
  for (const [id, hinge, opening] of [['store-door-left',364,397],['store-door-right',591,555]]) {
    assert(await alphaOnBoard(id, hinge, 1380) > 220, `${id} 门扇铰边断开`)
    const glass = await alphaOnBoard(id, opening, 1327)
    assert(glass > 25 && glass < 200, `${id} 玻璃应透出底卡`)
  }
  assert(await alphaOnBoard('store-entry', 358, 1489) > 220 &&
    await alphaOnBoard('store-entry', 600, 1489) > 220 &&
    await alphaOnBoard('threshold', 472, 1493) > 220, '门框两侧应一直落到门槛高度')
  for (const chain of [
    ['island-crate-1', 'offer-12', 'offer-1'],
    ['delivery-box', 'delivery-bottles', 'delivery-flap', 'delivery-note'],
    ['candy-rear-2-3', 'candy-front-2-3', 'candy-open-lid', 'candy-scoop'],
  ]) for (let i = 1; i < chain.length; i++) assert(pieces.get(chain[i]).requires.includes(chain[i - 1]))
  console.log(`每页可玩贴纸数 ${gaps.map(page => page.length).join(' / ')}`)
}

