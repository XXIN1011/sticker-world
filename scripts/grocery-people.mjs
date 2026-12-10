import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { raster, shadow } from './grocery-illustration.mjs'

const source = file => readFile(new URL(`./grocery-source/${file}`, import.meta.url))
const left = 'M0 0H510V241L342 291 336 336Q347 365 384 409Q415 418 432 437Q435 444 419 444L412 441Q417 454 425 463L437 484 395 560 510 840H0Z M291 378L312 400 342 421 358 461 320 439 311 432 311 401Z'
const right = 'M550 0H984V840H525V500L609 474 615 456 630 451 638 430Q624 438 615 433Q612 429 622 425Q644 406 674 401L683 396 684 354 634 325 640 309 648 266 603 237 550 217Z'
const crateOutline = 'M312 403 334 343V266H623L633 323 681 353 681 444 380 469 311 430Z'

function crewSvg(body) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="984" height="840">${body}</svg>`)
}

export async function peopleStickers() {
  const [reader, clerk, crew] = await Promise.all([
    source('reader.webp'), source('clerk.webp'), source('receiving-crew.webp'),
  ])
  const clip = paths => sharp(crew).composite([{ input: crewSvg(paths), blend: 'dest-in' }]).png().toBuffer()
  const mask = path => `<path fill="white" fill-rule="evenodd" d="${path}"/>`
  const [loader, grocer, visibleCrate] = await Promise.all([
    clip(mask(left)),
    clip(mask(right)),
    clip(`<defs><clipPath id="wood">${mask(crateOutline)}</clipPath></defs><g clip-path="url(#wood)">${mask(`M0 0H984V840H0Z ${left} ${right}`)}</g>`),
  ])
  // Restore the few bits of board covered by hands, so the crate can also
  // be placed on its own. The source painting supplies the exposed wood and fruit.
  const crateBacking = crewSvg(`
    <path fill="#a2764b" stroke="#80593a" stroke-width="2" d="M334 344 381 370 379 466 313 427 313 385Z"/>
    <path fill="#c69b64" stroke="#80593a" stroke-width="2" d="M380 370 682 352 681 444 379 467Z"/>
    <path fill="none" stroke="#a5794f" stroke-width="1.6" d="M316 404 376 447M316 412l30 20m-29-14 49 30M382 433q34 1 72-8m-73 23 33-4m190-9 63-8"/>
  `)
  const crate = await sharp(crateBacking).composite([{ input: visibleCrate }]).png().toBuffer()
  const parts = [
    { id: 'person-shopper', name: '挑文具的顾客', page: 6, x: 1654, foot: 817, height: 305, layer: 66, input: reader },
    { id: 'person-clerk', name: '柜台后的收银员', page: 9, x: 1592, foot: 1228, height: 335, layer: 4.5, input: clerk },
    { id: 'person-loader', name: '戴灰帽的送货员', page: 10, layer: 35, input: loader, crop: [0, 0, 440, 840] },
    { id: 'person-grocer', name: '系围裙的杂货铺店员', page: 10, layer: 36, input: grocer, crop: [605, 0, 379, 840] },
    { id: 'person-fruit-crate', name: '两位店员抬着的橘子木箱', page: 10, layer: 34, input: crate, crop: [304, 266, 386, 210], size: 'medium' },
  ]
  const crewScale = 361 / 840
  const crewX = 1012 - Math.round(984 * crewScale) / 2
  const crewY = 1266 - 361

  return Promise.all(parts.map(async part => {
    const { id, name, page, input, crop, layer, size = 'large' } = part
    const meta = await sharp(input).metadata()
    const [left, top, sourceWidth, sourceHeight] = crop ?? [0, 0, meta.width, meta.height]
    const scale = crop ? crewScale : part.height / sourceHeight
    const w = Math.round(sourceWidth * scale), h = Math.round(sourceHeight * scale)
    const x = crop ? Math.round(crewX + left * scale) : Math.round(part.x - w / 2)
    const y = crop ? Math.round(crewY + top * scale) : part.foot - h
    const shadowHeight = size === 'large' ? 12 : 0
    const sticker = await sharp(input).extract({ left, top, width: sourceWidth, height: sourceHeight })
      .resize(w * 2, h * 2, { fit: 'fill' }).png().toBuffer()
    const image = shadowHeight ? await sharp(raster(w, h + shadowHeight, shadow(w * .5, h - 3, w * .48, 9)))
      .composite([{ input: sticker, top: 0, left: 0 }]).png().toBuffer() : sticker
    return { piece: { id, name, page, image: `pieces/${id}.png`, target: [x, y], width: w, height: h + shadowHeight,
      anchor: [Math.round(w / 2), Math.round(h * .85)], layer, requires: [], size, snapLimit: 31, tolerance: 5 },
    bitmap: image, pickAt: [.53, size === 'large' ? .31 : .6] }
  }))
}
