import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { onPlane } from './grocery-composition.mjs'
import { artwork } from './grocery-plan.mjs'
import { atDepth, entry } from './grocery-scale.mjs'

const directories = process.argv.slice(2)
for (const directory of directories.length ? directories : ['bakery', 'flower-stall', 'grocery', 'service', 'picnic']) await checkKit(directory)

async function checkKit(directory) {
  const root = new URL(`../public/${directory}/`, import.meta.url)
  const output = new URL(directory === 'bakery' ? '../art-check/' : `../art-check/${directory}/`, import.meta.url)
  const scene = JSON.parse(await readFile(new URL(`../src/${directory}/scene.json`, import.meta.url), 'utf8'))
  const atlas = JSON.parse(await readFile(new URL(`../src/${directory}/atlases.json`, import.meta.url), 'utf8'))
  const images = new Map()
  const pieces = new Map()
  const errors = []
  const check = (condition, message) => { if (!condition) errors.push(message) }
  const size = (where, w, h, outerW, outerH) => where[0] >= 0 && where[1] >= 0 &&
    where[0] + w <= outerW && where[1] + h <= outerH
  const scale = 2

  async function readImage(name) {
    try {
      return await readFile(new URL(name, root))
    } catch {
      errors.push(`缺少图片 ${name}`)
    }
  }

  check(new Set(scene.pages.map(page => page.id)).size === scene.pages.length, '贴纸页 ID 重复')
  for (const piece of scene.pieces) {
    check(!pieces.has(piece.id), `重复零件 ID ${piece.id}`)
    pieces.set(piece.id, piece)
    check(size(piece.target, piece.width, piece.height, scene.width, scene.height), `目标越界 ${piece.id}`)
    check(size(piece.anchor, 0, 0, piece.width, piece.height), `锚点越界 ${piece.id}`)
    const page = scene.pages[piece.page]
    const [x, y, display] = piece.sheet
    check(page && display > 0 && size([x - piece.width * display / 2, y - piece.height * display / 2],
      piece.width * display, piece.height * display, page.width, page.height), `页内排布越界 ${piece.id}`)
    const image = await readImage(piece.image)
    if (!image) continue
    images.set(piece.id, image)
    const { width, height, hasAlpha } = await sharp(image).metadata()
    check(width === piece.width * (piece.density ?? scale) && height === piece.height * (piece.density ?? scale) && hasAlpha, `图片尺寸或透明通道有误 ${piece.id}`)
  }

  const done = new Set()
  const visiting = new Set()
  function dependencies(id) {
    if (done.has(id)) return
    if (visiting.has(id)) {
      errors.push(`前置关系构成循环 ${[...visiting, id].join(' → ')}`)
      return
    }
    visiting.add(id)
    for (const dependency of pieces.get(id).requires) {
      if (pieces.has(dependency)) dependencies(dependency)
      else errors.push(`无效前置件 ${id} → ${dependency}`)
    }
    visiting.delete(id)
    done.add(id)
  }
  for (const id of pieces.keys()) dependencies(id)

  check(atlas.length === scene.pages.length, '贴纸图集与贴纸页数量不一致')
  for (const [page, pack] of atlas.entries()) {
    const input = await readImage(pack.file)
    if (!input) continue
    const { width, height } = await sharp(input).metadata()
    for (const piece of scene.pieces.filter(piece => piece.page === page)) {
      const where = pack.parts[piece.id]
      const density = piece.density ?? scale
      const w = piece.width * density, h = piece.height * density
      const valid = where && size(where, w, h, width, height)
      check(valid, `图集缺件或越界 ${piece.id}`)
      if (!valid || !images.has(piece.id)) continue
      const [left, top] = where
      const [tile, source] = await Promise.all([
        sharp(input).extract({ left, top, width: w, height: h }).ensureAlpha().raw().toBuffer(),
        sharp(images.get(piece.id)).ensureAlpha().raw().toBuffer(),
      ])
      const same = source.every((channel, i) => channel === tile[i] || (i % 4 !== 3 && source[i - (i % 4) + 3] === 0))
      check(same, `图集贴纸像素与源文件不一致 ${piece.id}`)
      if (directory === 'service') assert.equal(where.length, 2, piece.id)
    }
  }

  const [base, reference, cover] = await Promise.all([readImage(scene.base), readImage(scene.reference), readImage(scene.cover)])
  for (const input of [base, reference].filter(Boolean)) {
    const { width, height } = await sharp(input).metadata()
    check(width === scene.width * scale && height === scene.height * scale, '底卡或参考图尺寸不一致')
  }
  if (cover) {
    const { width, height } = await sharp(cover).metadata()
    check(width * scene.height === height * scene.width, '套装封面比例应与底卡一致')
  }
  assert.equal(errors.length, 0, errors.join('\n'))

  const commands = []
  for (const piece of [...scene.pieces].sort((a, b) => a.layer - b.layer)) {
    let input = images.get(piece.id)
    if ((piece.density ?? scale) !== scale) input = await sharp(input).resize(piece.width * scale, piece.height * scale, { fit: 'fill' }).png().toBuffer()
    commands.push({ input, left: piece.target[0] * scale, top: piece.target[1] * scale })
  }
  const composite = await sharp(base).composite(commands).png().toBuffer()
  const [actual, expected] = await Promise.all([composite, reference].map(img => sharp(img).removeAlpha().raw().toBuffer()))
  const channels = 3
  let differingPixels = 0
  const overlay = Buffer.alloc(actual.length)
  for (let i = 0; i < actual.length; i += channels) {
    const differs = actual[i] !== expected[i] || actual[i + 1] !== expected[i + 1] || actual[i + 2] !== expected[i + 2]
    if (differs) differingPixels++
    overlay[i] = differs ? 241 : Math.round(actual[i] * .57)
    overlay[i + 1] = differs ? 33 : Math.round(actual[i + 1] * .57)
    overlay[i + 2] = differs ? 144 : Math.round(actual[i + 2] * .57)
  }
  await mkdir(output, { recursive: true })
  await writeFile(new URL('composite.png', output), composite)
  await writeFile(new URL('overlay.png', output), await sharp(overlay, {
    raw: { width: scene.width * scale, height: scene.height * scale, channels },
  }).png().toBuffer())
  assert.equal(differingPixels, 0, '交互配置合成与画师排版不同，请查看对应套装的 overlay.png')

  async function alphaAt(id, x, y) {
    const { data, info } = await sharp(images.get(id)).raw().toBuffer({ resolveWithObject: true })
    const density = pieces.get(id).density ?? scale
    return data[(Math.floor(y * density) * info.width + Math.floor(x * density)) * info.channels + 3]
  }

  if (directory === 'bakery') {
    // Landmarks measured from the illustrated storefront, expressed in its design units.
    assert.deepEqual(pieces.get('window').target, [105, 276], '橱窗框应嵌进原墙洞')
    assert.deepEqual(pieces.get('counter').target, [102, 411], '柜台顶沿应横穿橱窗下沿')
    assert.deepEqual(pieces.get('door').target, [472, 283], '玻璃门应对齐右侧预留门洞')
    assert.deepEqual(pieces.get('tray').target, [131, 406], '托盘应压住柜台顶沿')
    assert(pieces.get('tray').layer > pieces.get('counter').layer)
    assert(pieces.get('croissant').layer > pieces.get('tray').layer)
    assert(pieces.get('curtain').layer > pieces.get('window').layer)
    assert((await alphaAt('window', 15, 30)) > 220 && (await alphaAt('window', 58, 46)) === 0, '窗框木条或透明窗格失真')
    assert((await alphaAt('cup', 43, 19)) > 180 && (await alphaAt('cup', 40, 22)) === 0, '杯把或杯把空洞失真')
  } else if (directory === 'flower-stall') {
    await checkFlowerStall(scene, pieces, alphaAt)
  } else if (directory === 'picnic') {
    assert.equal(images.size, 293)
    assert.equal(scene.pages.length, 3)
    for (const piece of scene.pieces) {
      assert(scene.regions.some(region => region.id === piece.region), piece.id)
      for (const id of piece.requires) assert(pieces.get(id).layer <= piece.layer, piece.id)
    }
  } else if (directory === 'service') {
    assert.equal(images.size, 378)
    assert.equal(scene.pages.length, 33)
    for (const piece of scene.pieces) {
      assert(Number.isInteger(piece.density) && piece.density >= 2, piece.id)
      for (const id of piece.requires) assert(pieces.get(id).page <= piece.page, piece.id)
    }
  } else {
    await checkGrocery(scene, pieces, alphaAt)
  }
  for (const piece of scene.pieces) assert((await alphaAt(piece.id, ...piece.pick)) >= 70, `测试取件点应位于可见像素 ${piece.id}`)
  if (directory === 'service') return console.log(`已验证 ${scene.pieces.length} 枚贴纸的图集、取件点和叠放结果。`)
  console.log(`${scene.name}通过：${scene.pieces.length} 片贴纸、${scene.pages.length} 页，素材完整，前置合法，合成与独立成品像素一致，关键接缝与透明轮廓已核对。`)
}

async function checkGrocery(scene, pieces, alphaAt) {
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

async function checkFlowerStall(scene, pieces, alphaAt) {
  const footprints = scene.pieces.map(piece => {
    const [x, y, size] = piece.sheet
    const rx = piece.width * size / 2, ry = piece.height * size / 2
    return { id: piece.id, page: piece.page, top: y - ry, bottom: y + ry, left: x - rx, right: x + rx }
  })
  for (const [i, a] of footprints.entries()) {
    for (const b of footprints.slice(i + 1).filter(b => b.page === a.page)) {
      assert(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
        `花摊贴纸页有重叠零件：${a.id} / ${b.id}`)
    }
  }

  async function alphaOnBoard(id, x, y) {
    const [left, top] = pieces.get(id).target
    return alphaAt(id, x - left, y - top)
  }
  // Independent landmarks in the painted scene, measured at the lower edge of
  // the pots and the near rail. Both stickers must still have ink there.
  const contact = [
    ['primrose', 'rack', 140, 201], ['tulips', 'rack', 203, 212], ['bluebells', 'rack', 258, 211],
    ['fern', 'rack', 141, 290], ['geranium', 'rack', 201, 295], ['oxalis', 'rack', 284, 294],
    ['rosemary', 'rack', 139, 362], ['violas', 'rack', 196, 377],
    ['cream-flowers', 'cart', 373, 353], ['vase', 'cart', 433, 351],
    ['dahlia-can', 'cart', 451, 372], ['bucket', 'cart', 520, 389],
    ['spill', 'cart', 570, 402], ['cloth', 'ground-bucket', 137, 465], ['seedlings', 'crate', 221, 439],
  ]
  for (const [id, support, x, y] of contact) {
    assert(pieces.get(id).layer > pieces.get(support).layer, `遮挡次序有误：${id} / ${support}`)
    assert((await alphaOnBoard(id, x, y)) > 175 && (await alphaOnBoard(support, x, y)) > 175,
      `承托或遮挡处有缺口：${id} / ${support}`)
  }
  assert.deepEqual(pieces.get('spill').requires, ['bucket'])
  assert((await alphaOnBoard('cart', 466, 508)) > 220, '近侧车轮应抵达石板路接地点')
  assert((await alphaAt('watering', 95, 32)) > 220 && (await alphaAt('watering', 87, 31)) === 0,
    '喷壶柄及其空洞应保留独立轮廓')
}
