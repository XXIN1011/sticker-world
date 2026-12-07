import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

for (const directory of ['bakery', 'flower-stall']) await checkKit(directory)

async function checkKit(directory) {
  const root = new URL(`../public/${directory}/`, import.meta.url)
  const output = new URL(directory === 'bakery' ? '../art-check/' : '../art-check/flower-stall/', import.meta.url)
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
    check(width === piece.width * scale && height === piece.height * scale && hasAlpha, `图片尺寸或透明通道有误 ${piece.id}`)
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
      const w = piece.width * scale, h = piece.height * scale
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

  const commands = [...scene.pieces].sort((a, b) => a.layer - b.layer).map(piece => ({
    input: images.get(piece.id), left: piece.target[0] * scale, top: piece.target[1] * scale,
  }))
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
    return data[(y * scale * info.width + x * scale) * info.channels + 3]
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
  } else {
    await checkFlowerStall(scene, pieces, alphaAt)
  }
  for (const piece of scene.pieces) assert((await alphaAt(piece.id, ...piece.pick)) >= 70, `测试取件点应位于可见像素 ${piece.id}`)
  console.log(`${scene.name}通过：${scene.pieces.length} 片贴纸、${scene.pages.length} 页，素材完整，前置合法，合成与独立成品像素一致，关键接缝与透明轮廓已核对。`)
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
