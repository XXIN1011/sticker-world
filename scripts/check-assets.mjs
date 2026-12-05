import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const root = new URL('../public/bakery/', import.meta.url)
const output = new URL('../art-check/', import.meta.url)
const scene = JSON.parse(await readFile(new URL('../src/bakery/scene.json', import.meta.url), 'utf8'))
const atlas = JSON.parse(await readFile(new URL('../src/bakery/atlases.json', import.meta.url), 'utf8'))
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

const [base, reference] = await Promise.all([readImage(scene.base), readImage(scene.reference), readImage(scene.cover)])
for (const input of [base, reference].filter(Boolean)) {
  const { width, height } = await sharp(input).metadata()
  check(width === scene.width * scale && height === scene.height * scale, '底卡或参考图尺寸不一致')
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
assert.equal(differingPixels, 0, '交互配置合成与画师排版不同，请查看 art-check/overlay.png')

// Landmarks measured from the illustrated storefront, expressed in its design units.
assert.deepEqual(pieces.get('window').target, [105, 276], '橱窗框应嵌进原墙洞')
assert.deepEqual(pieces.get('counter').target, [102, 411], '柜台顶沿应横穿橱窗下沿')
assert.deepEqual(pieces.get('door').target, [472, 283], '玻璃门应对齐右侧预留门洞')
assert.deepEqual(pieces.get('tray').target, [131, 406], '托盘应压住柜台顶沿')
assert(pieces.get('tray').layer > pieces.get('counter').layer)
assert(pieces.get('croissant').layer > pieces.get('tray').layer)
assert(pieces.get('curtain').layer > pieces.get('window').layer)
async function alphaAt(id, x, y) {
  const { data, info } = await sharp(images.get(id)).raw().toBuffer({ resolveWithObject: true })
  return data[(y * scale * info.width + x * scale) * info.channels + 3]
}
assert((await alphaAt('window', 15, 30)) > 220 && (await alphaAt('window', 58, 46)) === 0, '窗框木条或透明窗格失真')
assert((await alphaAt('cup', 43, 19)) > 180 && (await alphaAt('cup', 40, 22)) === 0, '杯把或杯把空洞失真')
for (const piece of scene.pieces) assert((await alphaAt(piece.id, ...piece.pick)) >= 70, `测试取件点应位于可见像素 ${piece.id}`)
console.log(`通过：${scene.pieces.length} 片贴纸、${scene.pages.length} 页，素材完整，前置合法，合成与独立成品像素一致，关键接缝与透明轮廓已核对。`)
