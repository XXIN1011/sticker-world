import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const directories = process.argv.slice(2)
for (const directory of directories.length ? directories : ['bakery', 'flower-stall', 'grocery']) {
  const folder = new URL(`../public/${directory}/`, import.meta.url)
  const scene = JSON.parse(await readFile(new URL(`../src/${directory}/scene.json`, import.meta.url), 'utf8'))
  const atlasFile = new URL(`../src/${directory}/atlases.json`, import.meta.url)
  const limit = directory === 'grocery' ? 1536 : 1280
  const gutter = 2
  const channels = 4
  const atlas = []

  for (const [number, page] of scene.pages.entries()) {
    const pieces = scene.pieces.filter(piece => piece.page === number).sort((a, b) => b.height - a.height)
    const parts = {}
    let x = gutter, y = gutter, rowHeight = 0, width = 0
    for (const piece of pieces) {
      const w = piece.width * 2, h = piece.height * 2
      if (w + gutter * 2 > limit) throw new Error(`贴纸过宽，无法打包 ${piece.id}`)
      if (x + w + gutter > limit) {
        x = gutter
        y += rowHeight + gutter * 2
        rowHeight = 0
      }
      parts[piece.id] = [x, y]
      rowHeight = Math.max(rowHeight, h)
      width = Math.max(width, x + w + gutter)
      x += w + gutter * 2
    }
    const height = y + rowHeight + gutter
    const pixels = Buffer.alloc(width * height * channels)
    for (const piece of pieces) {
      const [left, top] = parts[piece.id]
      const input = await readFile(new URL(piece.image, folder))
      const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      const rowBytes = info.width * channels
      for (let row = 0; row < info.height; row++) {
        data.copy(pixels, ((top + row) * width + left) * channels, row * rowBytes, (row + 1) * rowBytes)
      }
    }
    const file = `sheet-${page.id}.webp`
    const packed = await sharp(pixels, { raw: { width, height, channels } }).webp({ lossless: true }).toBuffer()
    await writeFile(new URL(file, folder), packed)
    atlas.push({ file, parts })
    console.log(`${file}: ${pieces.length} 片贴纸，${Math.round(packed.length / 1024)} KiB`)
  }

  const reference = await readFile(new URL(scene.reference, folder))
  const cover = await sharp(reference).resize({ width: 840 }).webp({ quality: 85 }).toBuffer()
  await writeFile(new URL(scene.cover, folder), cover)
  await writeFile(atlasFile, JSON.stringify(atlas, null, 2) + '\n')
  console.log(`${scene.cover}: ${Math.round(cover.length / 1024)} KiB`)
}
