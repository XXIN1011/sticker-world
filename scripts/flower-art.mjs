import { mkdir, writeFile } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import sharp from 'sharp'

const directory = new URL('../public/flower-stall/', import.meta.url)
const configDirectory = new URL('../src/flower-stall/', import.meta.url)
const width = 720
const height = 600
const ink = '#504d42'
const woodInk = '#604d3d'
const greenInk = '#374f43'
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('')
const path = (d, fill, stroke = 'none', sw = 1, attrs = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${attrs}/>`
const ellipse = (x, y, rx, ry, fill, stroke = 'none', sw = 1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
const group = (contents, transform = '', opacity = 1) => `<g transform="${transform}" opacity="${opacity}">${contents}</g>`
const at = (x, y, contents) => group(contents, `translate(${x} ${y})`)
const gradient = (id, from, to, x = '.25', y = '1') =>
  `<linearGradient id="${id}" x2="${x}" y2="${y}"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`
const fills = [
  ['air', '#d9dacc', '#a6b8af'], ['paving', '#a8b8b9', '#869caa'],
  ['stone', '#c9c6aa', '#a6aa98'], ['stone-cap', '#ded7bd', '#b6b29e'],
  ['oak', '#d9aa6c', '#a07551'], ['endgrain', '#ac7d53', '#715744'],
  ['wood-light', '#e2b982', '#ae845b'], ['deep-wood', '#a7754e', '#5d5140'],
  ['brass', '#f7dba0', '#a67645'], ['brick', '#d59773', '#a65e51'],
  ['crock', '#f0e2bb', '#bfaa83'], ['porcelain', '#b4d1c7', '#649289'],
  ['zinc', '#d3dcd6', '#819da2'], ['teal', '#87ada2', '#365f59'],
  ['leaf', '#91a470', '#42664f'], ['evergreen', '#729271', '#345846'],
  ['fern', '#a1ae67', '#4a754f'], ['paper', '#f5ddac', '#bd915f'],
  ['rose-paper', '#ebc2bd', '#ad7a85'], ['cream-flower', '#ffebae', '#dec582'],
  ['yellow-flower', '#f9d98c', '#dc9e51'], ['coral', '#edb29f', '#bc6c65'],
  ['blue-flower', '#c2c8dd', '#8d94b9'], ['red-flower', '#db8c7c', '#ac5559'],
]
const paint = id => `url(#${id})`
const defs = fills.map(args => gradient(...args)).join('') +
  '<radialGradient id="shadow"><stop stop-color="#374a4d" stop-opacity=".32"/><stop offset="1" stop-color="#3b515a" stop-opacity="0"/></radialGradient>'

function seeded(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}

const pal = ['#aab8b8', '#99adb0', '#a2b0b3', '#92a5aa', '#a7b5b4', '#b0bab6', '#9daeb2', '#8fa4aa']
const slab = (x, y, w, d, color) => {
  const skew = d * 1.12, lift = w * .226
  return at(x, y,
    path(`M3 0L${w - 3} ${lift}l-${skew} ${d - 3}L${-skew} ${d}Z`, color, '#778c90', 1.4) +
    path(`M8 3l${w - 17} ${lift - 3}m-${w - 25} -1l-${skew - 10} ${d - 13}`, 'none', '#d4d9ca', 1.35, 'opacity=".52"') +
    path(`M${w * .25} ${lift * .43 + d * .18}q${w * .18} -1 ${w * .42} 7m-${w * .55} 10 10 2`, 'none', '#778e92', 1, 'opacity=".31"'))
}
const paving = repeat(27, row => {
  const d = 24 + row * .9
  return repeat(13, column => {
    const x = -206 + column * 106 - (row % 3) * 36
    const y = -30 + row * 24 + row * row * .45 + x * .226
    return slab(x, y, 106, d, pal[(row * 11 + column * 3 + column % 3) % pal.length])
  })
})
const stoneLine = (x1, y1, x2, y2, rows, courses) => {
  const dx = (x2 - x1) / courses, dy = (y2 - y1) / courses
  const stoneColors = ['#c3c3aa', '#b3b4a0', '#bfbaa1', '#c8c4ab', '#aeb5a3', '#c2bea7']
  return repeat(rows, row => repeat(courses, i => {
    const x = x1 + i * dx, y = y1 + i * dy + row * 25
    return at(x, y, path(`M1 1l${dx - 2} ${dy}l-1 23l${-dx + 2} ${-dy}Z`, stoneColors[(i * 5 + row * 2 + i % 4) % 6], '#9c9f8c', .85) +
      path(`M4 4l${dx - 11} ${dy * .77}m-${dx * .65} 8 9 2`, 'none', '#dedac5', 1.1, 'opacity=".56"'))
  }))
}

function leaf(x, y, length, angle, tone = 'leaf', wide = .31) {
  return group(path(`M0 0Q${length * -.43} ${-length * wide} ${-length} 0Q${length * -.45} ${length * wide} 0 0Z`,
    paint(tone), greenInk, .75) + path(`M-1 0Q${-length * .43} -.9 ${-length * .88} 0`, 'none', '#bfcb91', .6, 'opacity=".65"'),
  `translate(${x} ${y}) rotate(${angle})`)
}

function canopy(x, y, scale, count, seed) {
  const random = seeded(seed)
  return group(repeat(count, i => {
    const a = i * 2.4, r = 18 + random() * 126
    const lx = Math.cos(a) * r, ly = Math.sin(a) * r * .64
    return path(`M-65 56Q${lx * .6} 40 ${lx} ${ly}`, 'none', '#637465', .9) +
      leaf(lx, ly, 9 + random() * 25, i * 137.5, i % 4 === 0 ? 'fern' : 'leaf', .54) +
      leaf(lx, ly, 8 + random() * 18, i * 137.5 + 157, 'evergreen', .55)
  }), `translate(${x} ${y}) scale(${scale})`, .78)
}

const dark = (x, y, rx, ry, angle = 0) => group(ellipse(0, 0, rx, ry, paint('shadow')), `translate(${x} ${y}) rotate(${angle})`)
function puddle(x, y, scale, opacity = 1) {
  return group(path('M-88 6q7-9 31-9 12-1 15-7 13-6 44-4 20 3 39 1 26-2 43 6 17 9-1 13-17 7-40 6-20 0-31 7-26 7-45-1-20-5-37-4-27-2-18-8Z',
    '#bcced0', '#748e99', 1.1) +
    path('M-76 7q35 0 62 5m-20-18q21-6 39-3m20 15q27 0 48-7M4 1q16-1 24-4M-8 16q17 3 42-7', 'none', '#dce4d8', 1.6) +
    path('M-59 4q13 2 23 1M23 3q16 2 28-3m15 5 7-1', 'none', '#91a8ab', 1.2),
    `translate(${x} ${y}) rotate(12) scale(${scale})`, opacity)
}

const textureRandom = seeded(1812)
const paperGrain = repeat(7650, i => {
  const x = (textureRandom() * width).toFixed(1), y = (textureRandom() * height).toFixed(1)
  return ellipse(x, y, (.25 + textureRandom() * 1.1).toFixed(1), (.18 + textureRandom() * .43).toFixed(1), i % 2 ? '#f4ebcb' : '#515853')
})
const wall = path('M0 113L316 182l73-49 34 8v72l-98 86L0 237Z', '#9da091', '#76837a', 2) +
  stoneLine(0, 134, 324, 205, 3, 10) +
  group(stoneLine(0, 0, 76, 37, 3, 3), 'translate(326 207) matrix(1 -1.31 0 1 0 0)', .84) +
  path('M0 110l322 69 67-49 35 8-98 71L0 136Z', paint('stone-cap'), '#8b9589', 1.5) +
  path('M0 111l322 68 67-49m-63 51v27M0 132l320 72 99-68', 'none', '#eee6c9', 1.5, 'opacity=".78"') +
  repeat(9, i => path(`M${i * 35} ${110 + i * 7.54}l5 9-2 7`, 'none', '#9c9d8a', 1.05)) +
  path('M345 165l22 9m-4-21 20 7m-4-18 17 6', 'none', '#9c9d8a', 1.1)

const base = path('M0 0H720V600H0Z', paint('paving')) +
  paving + path('M0 0H720V139Q623 145 551 166l-192 68L0 174Z', paint('air')) +
  path('M0 0H720V38Q612 50 519 83t-189 12Q219 85 0 124Z', '#e4dfca', 'none') +
  path('M418 133Q543 84 720 77v34q-149 5-270 51Z', '#bac5b6') +
  canopy(22, 67, 1.34, 64, 17) + canopy(190, 102, .94, 29, 18) +
  group(canopy(363, 130, .56, 26, 20), '', .66) +
  path('M433 159Q561 105 720 107v23q-166 5-288 53Z', '#abb8af', '#a0b0a7', 1.2) +
  path('M434 162Q593 112 720 111m-204 26 6 17m77-33 5 13m67-22 5 12', 'none', '#d4d6bd', 1.6) +
  dark(171, 400, 166, 74, 18) + dark(505, 463, 152, 65, 11) +
  wall + canopy(-15, 246, .64, 24, 25) +
  puddle(596, 524, 1.14, .87) + puddle(663, 433, .44, .56) + puddle(97, 502, .56, .42) + puddle(343, 561, .52, .42) +
  group(paperGrain, '', .21) + path('M0 0H720V600H0Z', 'none', '#687e78', 4, 'opacity=".64"')

function woodGrain(x, y, w, fall, color = '#eecb94') {
  return path(`M${x} ${y}q${w * .27} ${fall * .32 - 2} ${w * .53} ${fall * .53}t${w * .47} ${fall * .47}
    m${-w * .85} ${-fall * .85 + 5}q${w * .28} ${fall * .28 + 3} ${w * .7} ${fall * .7}`, 'none', color, 1.06, 'opacity=".55"')
}
function bolt(x, y) {
  return ellipse(x, y, 2.3, 1.9, '#695745', '#514e42', .6) + path(`M${x - 1} ${y + .4}l1.7-1.3`, 'none', '#dac597', .68)
}
function board(frontLeft, frontRight, backRight, backLeft) {
  const [x, y] = frontLeft, [u, v] = frontRight, [p, q] = backRight, [r, s] = backLeft
  const planks = repeat(3, i => {
    const t = (i + 1) / 4
    const a = x + (r - x) * t, b = y + (s - y) * t, c = u + (p - u) * t, d = v + (q - v) * t
    return path(`M${a} ${b}L${c} ${d}`, 'none', '#9e7653', 1.1) +
      woodGrain(a + 11, b - 4, c - a - 25, d - b - 6)
  })
  return path(`M${x} ${y}L${u} ${v} ${p} ${q} ${r} ${s}Z`, paint('wood-light'), woodInk, 1.7) + planks +
    path(`M${x} ${y}L${u} ${v}v10L${x} ${y + 10}Z`, paint('oak'), woodInk, 1.65) +
    path(`M${u} ${v}L${p} ${q}v10L${u} ${v + 10}Z`, paint('endgrain'), woodInk, 1.55) +
    path(`M${x + 3} ${y + 1}L${u - 2} ${v + 1} ${p - 2} ${q + 1}`, 'none', '#e4bc82', 1.3) +
    bolt(x + 9, y + 5) + bolt(u - 10, v + 2)
}
const rack = dark(124, 221, 137, 28, 15) +
  path('M67 5l10 3-4 220-11 4-5-4Zm162 32 12-6 10 228-13 6-7-3Z', paint('deep-wood'), woodInk, 1.5) +
  path('M28 26l11 2-16 208-11 4-5-3Zm153 32 13 4 18 208-12-3-4-5Z', paint('endgrain'), woodInk, 1.7) +
  path('M23 222 80 183m129 63 43-40m-97 40 56 12M50 108l-29 128m180 28-16-187', 'none', '#ba905e', 2.3) +
  board([4, 188], [203, 233], [268, 193], [57, 149]) +
  board([15, 106], [191, 146], [252, 111], [65, 71]) +
  board([26, 24], [178, 58], [236, 25], [76, 3])

function daisy(x, y, size, tone, petals = 8) {
  return group(repeat(petals, i => group(path('M0 1Q-6-5-4-11-2-16 1-16 7-12 4-7 3-2 0 1Z',
    paint(tone), '#976e60', .52) + path('M0-2q-1-5 0-10', 'none', '#fff0c9', .65, 'opacity=".74"'), `rotate(${i * 360 / petals})`)) +
    ellipse(0, 0, 5.4, 4.9, '#c08c4c', '#845d43', .7) +
    repeat(9, i => ellipse(Math.cos(i * 2.4) * i * .43, Math.sin(i * 2.4) * i * .39, .7, .62, i % 2 ? '#784e42' : '#f2d58c')),
  `translate(${x} ${y}) scale(${size})`)
}
function tulip(x, y, size, tone, angle = 0) {
  return group(path('M0 3Q-11 2-12-13l4 3q4-8 7-9 6 5 7 10l5-4Q12 0 0 3Z', paint(tone), '#975f60', .9) +
    path('M0 1Q-5-1-7-11M1 1q5-4 5-11m-6 4v-8', 'none', '#f9dbb5', .82, 'opacity=".78"'),
  `translate(${x} ${y}) rotate(${angle}) scale(${size})`)
}
function rose(x, y, size, tone) {
  return group(path('M-2-13Q4-17 9-11q7 1 6 8 5 8-4 12-4 7-13 6-8 1-10-7-7-3-3-11-1-8 8-8Z',
    paint(tone), '#9e615f', .87) +
    path('M-11-4q7-8 13-6M-9 7q9 8 19 0m1-15q3 8-4 12-7 6-12-1-3-8 5-9 5-1 6 3-1 5-6 4l-1-2m-11 7q-4-5 0-8',
      'none', '#a76360', 1.2) +
    path('M-9-6q6-7 14-4m-11 18 6 2m8-14q-1-4-5-3', 'none', '#ffdbbe', 1.15),
  `translate(${x} ${y}) scale(${size})`)
}
function foliage(x, y, tips, tone = 'leaf') {
  return tips.map(([tx, ty, len = 19], i) => {
    const dx = tx - x, dy = ty - y
    return path(`M${x} ${y}Q${x + dx * .16} ${y + dy * .53} ${tx} ${ty}`, 'none', '#516e50', 1.65) +
      leaf(x + dx * .44, y + dy * .56, len, 38 + i * 27 % 68, tone, .43) +
      leaf(x + dx * .67, y + dy * .76, len * 1.13, 132 + (i * 21) % 55, i % 2 ? 'evergreen' : tone, .44)
  }).join('')
}
function planter(x, y, w, h, tone) {
  return ellipse(x, y + h + 1, w * .66, 5, paint('shadow')) +
    path(`M${x - w / 2} ${y}l${w * .13} ${h - 4}q${w * .37} 10 ${w * .74} 0l${w * .13} ${4 - h}Z`, paint(tone), ink, 1.25) +
    ellipse(x, y - 1, w * .56, 5, paint(tone), ink, 1.2) + ellipse(x, y - 2, w * .45, 2.75, '#5e5540')
}
function lip(x, y, w, tone) {
  return path(`M${x - w * .55} ${y}q${w * .55} 8 ${w * 1.1} 0v5q${-w * .55} 9 ${-w * 1.1} 0Z`, paint(tone), ink, .85)
}
function planted({ x, y, w, h, tone, tips, flowers = [], foliageTone }) {
  return planter(x, y, w, h, tone) + foliage(x, y - 1, tips, foliageTone) +
    flowers.map(([render, ...args]) => render(...args)).join('') + lip(x, y, w, tone) +
    repeat(4, i => path(`M${x - w * .28 + i * w * .08} ${y + 9}l${i * -.3 + 2} ${Math.max(4, h - 15)}`, 'none', '#f7e1ba', .85, 'opacity=".42"'))
}

const primrose = planted({ x: 35, y: 75, w: 48, h: 23, tone: 'brick',
  tips: [[15, 34, 21], [29, 15, 18], [48, 26, 18], [57, 46, 17], [35, 41, 18]],
  flowers: [[daisy, 15, 34, .72, 'cream-flower'], [daisy, 29, 15, .79, 'yellow-flower'],
    [daisy, 48, 27, .74, 'cream-flower'], [daisy, 56, 45, .6, 'yellow-flower'], [daisy, 33, 43, .66, 'cream-flower']] })
const fern = planted({ x: 40, y: 73, w: 53, h: 23, tone: 'porcelain',
  tips: [[8, 38, 9], [14, 21, 10], [31, 10, 11], [50, 16, 12], [65, 29, 13], [73, 42, 12]],
  foliageTone: 'fern' }) +
  [[8, 38], [14, 21], [31, 10], [50, 16], [65, 29], [73, 42]].map(([tx, ty]) => {
    const dx = 40 - tx, dy = 69 - ty
    return repeat(6, i => {
      const t = i / 10, x = tx + dx * t, y = ty + dy * t
      return leaf(x, y, 7 + i * 1.3, 26 + dx * .7, 'fern', .65) + leaf(x, y, 6 + i * 1.3, 147 + dx * .74, 'leaf', .61)
    })
  }).join('')

const wheel = (x, y, rx, ry, darken = false) => at(x, y,
  ellipse(3, 1, rx + 3, ry, 'none', ink, 2.4) +
  repeat(10, i => {
    const a = i * Math.PI / 5
    return path(`M0 0L${(Math.cos(a) * (rx - 2)).toFixed(1)} ${(Math.sin(a) * (ry - 4)).toFixed(1)}`, 'none', '#6e5743', 5.2) +
      path(`M0 0L${(Math.cos(a) * (rx - 2) - 1).toFixed(1)} ${(Math.sin(a) * (ry - 4) - .5).toFixed(1)}`, 'none', darken ? '#a8875e' : '#d4b181', 2.3)
  }) +
  `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="#3c4744" stroke-width="8"/>` +
  `<ellipse cx="-1" cy="-1" rx="${rx}" ry="${ry}" fill="none" stroke="#87918a" stroke-width="1.7"/>` +
  `<ellipse cx="0" cy="0" rx="${rx - 5}" ry="${ry - 5}" fill="none" stroke="#b99464" stroke-width="4"/>` +
  ellipse(0, 0, 8, 8, paint('brass'), '#645342', 1.4) + ellipse(-1, -1, 3, 3, '#765a45'))
const cartBed = [[20, 67], [255, 121], [323, 68], [92, 16]]
const cart = dark(211, 216, 80, 13, 2) + dark(86, 164, 80, 16, 12) +
  wheel(275, 125, 28, 41, true) +
  path('M249 116l126-67 8 4-127 76m-8-78 112-25 14 3-116 36', paint('endgrain'), woodInk, 2.2) +
  path('M370 52l12-6q6 2 6 8l-16 5m-17-30 18-7 7 2-2 7-19 5Z', paint('teal'), '#394e47', 1.4) +
  path('M45 105l18 5-6 46-15-3Zm184 37 18-11 2 26-17 16Z', paint('deep-wood'), woodInk, 1.5) +
  path('M77 136l127 28 72-57', 'none', '#555147', 7.8) +
  path('M20 66l235 54v42L27 112Zm235 54 68-53-4 51-64 44Z', paint('endgrain'), woodInk, 2) +
  path('M25 79l226 53v24L29 108Zm232 53 64-53-2 32-62 48Z', paint('oak'), woodInk, 1.45) +
  woodGrain(33, 91, 211, 49) + woodGrain(36, 103, 205, 46, '#76533a') +
  path('M41 73l11 3 1 41-11-1Zm191 47 11 3 1 33-10-2Zm69-30 9-8-2 48-10 6Z', paint('deep-wood'), woodInk, 1.15) +
  board(...cartBed) +
  path('M20 66l235 54 68-52', 'none', '#f1d1a0', 1.5) +
  bolt(47, 96) + bolt(237, 143) + bolt(301, 116) +
  wheel(187, 161, 35, 54) +
  path('M38 147l11 3m130 34q-9-13-9-24m21 37 3-4', 'none', '#c9bb9b', 1.2, 'opacity=".57"')

const bucket = (() => {
  const x = 38, y = 20
  return dark(x, 66, 34, 6, 0) +
    path('M8 18Q15 2 36 5q19 1 31 15', 'none', '#536563', 1.7) +
    path('M8 19l8 42q22 13 44 0l8-42Z', paint('zinc'), '#576965', 1.5) +
    path('M16 36q18 8 44 0m-43 13q21 8 42 0m-38 6 1 8m7-34 2 34m23-31-4 31', 'none', '#edf0da', 1.1, 'opacity=".64"') +
    ellipse(x, y, 30.5, 9.4, '#dce5d7', '#4c625f', 1.45) +
    ellipse(x, y - .2, 27, 6.5, '#5a7775', '#728a83', .85) +
    path('M19 21q18 5 37 0m-22-4 16 1', 'none', '#b2ccc2', 1.1) +
    bolt(12, 26) + bolt(64, 27)
})()

const spill = foliage(38, 40, [[28, 23, 24], [56, 28, 23], [85, 51, 22], [104, 68, 28], [109, 88, 23],
  [60, 67, 17], [80, 101, 20]], 'evergreen') +
  path('M35 43q27-4 56 32m-53-34q44 9 75 45m-73-41q17 27 38 47', 'none', '#647c53', 2) +
  leaf(98, 71, 29, 247, 'leaf', .64) + leaf(91, 85, 27, 100, 'evergreen', .6) +
  leaf(102, 83, 32, 177, 'evergreen', .55) + leaf(77, 96, 25, 65, 'leaf', .53) +
  leaf(44, 43, 28, 36, 'leaf', .69) +
  [[26, 23, .62], [57, 29, .69], [85, 50, .8], [105, 67, 1.04], [115, 90, .81], [79, 101, .83], [56, 68, .61]]
    .map(([x, y, s], i) => rose(x, y, s, i % 3 === 2 ? 'red-flower' : 'coral')).join('')

const watering = dark(51, 75, 39, 6) +
  path('M68 22C102 0 109 46 72 57l-3-6c25-8 31-36 2-23Z', paint('teal'), '#405d53', 1.6) +
  path('M34 62Q14 56 7 32L1 26l7-7 9 2-1 10q6 15 19 17Z', paint('teal'), '#435f54', 1.5) +
  path('M29 24q25-14 51-3l-3 44q-3 12-24 13-18 0-22-12Z', paint('teal'), '#3d594e', 1.6) +
  ellipse(54, 23, 25, 8.2, '#729788', '#415d51', 1.45) +
  ellipse(54, 22, 20, 4.5, '#3c5850', '#adc1a3', 1.05) +
  path('M37 33q0 22 5 35m5-34 2 35m5-33 1 35m6-37-1 37M12 30q7 16 16 22M75 27q17-11 21 2', 'none', '#b3c5a7', 1.18, 'opacity=".78"') +
  path('M2 24l5-4 8 2-1 6-9 3Z', paint('brass'), '#65745e', 1.1) +
  repeat(3, i => ellipse(6 + i * 2, 25 - i * .55, .58, .54, '#565f54'))

function bluebell(x, y, size, angle) {
  return group(path('M-3-10q3-3 6 0l2 7 4 4q-3 7-7 3l-2 2-2-2q-5 3-7-3l4-4Z',
    paint('blue-flower'), '#6a738f', .9) + path('M-4 1q4 2 8-1M0-7v5', 'none', '#e9dfdf', .9),
  `translate(${x} ${y}) rotate(${angle}) scale(${size})`)
}
function bells(x, y, dx, dy) {
  return path(`M${x} ${y}q${dx * .24} ${dy * .36} ${dx} ${dy}`, 'none', '#536e58', 1.45) +
    repeat(5, i => {
      const p = .44 + i * .13, px = x + dx * p * p, py = y + dy * p
      const s = i % 2 ? 1 : -1
      return path(`M${px} ${py}q${s * 5} -5 ${s * 9} -1`, 'none', '#6d845f', 1.25) +
        bluebell(px + 10 * s, py + 3, .87 - i * .047, s * -24)
    })
}
const tulips = planted({ x: 39, y: 81, w: 47, h: 23, tone: 'crock',
  tips: [[17, 36, 19], [28, 22, 22], [47, 29, 19], [62, 40, 24], [50, 51, 15]],
  flowers: [[tulip, 17, 36, .79, 'coral', -18], [tulip, 28, 22, .91, 'red-flower', -16],
    [tulip, 47, 29, .93, 'coral', 12], [tulip, 62, 40, .77, 'red-flower', 24], [tulip, 50, 51, .74, 'coral', 28]] })
const bluebells = planter(38, 87, 35, 24, 'teal') +
  foliage(38, 89, [[16, 58, 16], [30, 39, 15], [51, 32, 21], [59, 59, 17]], 'evergreen') +
  bells(37, 87, -19, -69) + bells(38, 88, 13, -74) + bells(41, 89, 21, -54) + lip(38, 87, 35, 'teal')
const geranium = planted({ x: 43, y: 77, w: 55, h: 24, tone: 'brick',
  tips: [[18, 46, 24], [34, 23, 28], [53, 27, 26], [70, 48, 22], [47, 49, 20]],
  flowers: [[daisy, 18, 45, .55, 'coral', 5], [daisy, 29, 31, .58, 'red-flower', 5], [daisy, 36, 21, .58, 'coral', 5],
    [daisy, 51, 29, .62, 'red-flower', 5], [daisy, 66, 37, .44, 'coral', 5], [daisy, 46, 44, .54, 'red-flower', 5]] })
function clover(x, y, scale, angle) {
  return group(repeat(3, i => group(path('M0 1Q-10-8-7-14-3-17 0-12 6-19 9-13 11-9 0 1Z',
    i % 2 ? '#a58b96' : '#796a83', '#655a6e', .75) + path('M0-1q-1-6 0-10', 'none', '#ceabb0', .7), `rotate(${i * 120})`)),
  `translate(${x} ${y}) rotate(${angle}) scale(${scale})`)
}
const oxalis = planter(41, 58, 47, 23, 'crock') + [[15, 39, .8], [27, 24, .92], [47, 15, .79], [59, 34, 1], [72, 46, .75], [38, 47, .76]]
  .map(([x, y, scale], i) => path(`M40 59Q${(40 + x) / 2} 43 ${x} ${y}`, 'none', '#65775a', 1.15) +
    clover(x, y, scale, i * 39)).join('') + lip(41, 58, 47, 'crock') +
  path('M22 68q19 8 38 0m-37 4q17 7 34 1', 'none', '#928778', 1.2)
const rosemary = planter(35, 88, 43, 24, 'porcelain') +
  [[10, 32], [20, 18], [33, 11], [44, 19], [57, 26], [61, 43], [20, 46]].map(([x, y], j) =>
    path(`M34 90Q${x} ${(90 + y) / 2} ${x} ${y}`, 'none', '#657f63', 1.45) +
    repeat(8, i => {
      const t = i / 11, a = x + (34 - x) * t * t, b = y + (87 - y) * t
      return leaf(a, b, 6 + i * .87, 35 + j * 4, 'evergreen', .31) + leaf(a, b, 8 + i * .72, 150 - j * 4, 'leaf', .3)
    })).join('') + lip(35, 88, 43, 'porcelain')
const violas = planted({ x: 40, y: 56, w: 60, h: 19, tone: 'crock',
  tips: [[10, 34, 12], [26, 20, 19], [46, 16, 18], [58, 37, 20], [69, 27, 14]],
  flowers: [[daisy, 11, 32, .51, 'blue-flower', 5], [daisy, 25, 20, .62, 'blue-flower', 5],
    [daisy, 47, 16, .73, 'cream-flower', 5], [daisy, 56, 35, .59, 'blue-flower', 5],
    [daisy, 70, 26, .51, 'cream-flower', 5], [daisy, 35, 38, .56, 'blue-flower', 5]] })

const creamFlowers = planted({ x: 53, y: 107, w: 51, h: 41, tone: 'teal',
  tips: [[15, 55, 24], [26, 37, 25], [50, 20, 25], [74, 42, 28], [92, 55, 21], [53, 60, 24], [30, 73, 22], [77, 77, 26]],
  foliageTone: 'evergreen',
  flowers: [[daisy, 15, 55, .73, 'cream-flower'], [daisy, 29, 39, .91, 'cream-flower'],
    [daisy, 50, 20, 1.02, 'cream-flower'], [daisy, 75, 42, .93, 'cream-flower'],
    [daisy, 92, 55, .69, 'cream-flower'], [daisy, 54, 58, 1.1, 'cream-flower'], [daisy, 30, 73, .75, 'cream-flower'], [daisy, 77, 77, .76, 'cream-flower']] }) +
  path('M31 119q-13-10-7-33 5-13 14-12m37 46q16-10 10-27l-5-7', 'none', '#646e5e', 1.5)
const dahliaCan = planted({ x: 37, y: 75, w: 46, h: 29, tone: 'brick',
  tips: [[12, 38, 20], [27, 25, 20], [48, 16, 23], [62, 43, 22], [38, 53, 20]],
  flowers: [[rose, 13, 38, .62, 'yellow-flower'], [rose, 29, 25, .83, 'yellow-flower'],
    [rose, 49, 17, .73, 'coral'], [rose, 62, 43, .62, 'yellow-flower'], [rose, 37, 46, .8, 'coral']] })
function eucalyptus(x, y, dx, dy) {
  return path(`M${x} ${y}q${dx * .27} ${dy * .43} ${dx} ${dy}`, 'none', '#5e7c6b', 1.75) +
    repeat(6, i => {
      const t = .32 + i * .126, a = x + dx * t * t, b = y + dy * t
      return group(ellipse(-6, -1, 8 - i * .55, 4.3 - i * .24, i % 2 ? '#8eaaa0' : '#648d83', '#496b62', .85) +
        path('M-11-1h11', 'none', '#c6cbaa', .62), `translate(${a} ${b}) rotate(${i % 2 ? 14 : 168})`)
    })
}
const vase = planter(38, 90, 35, 31, 'porcelain') +
  eucalyptus(37, 91, -25, -57) + eucalyptus(39, 90, -14, -76) + eucalyptus(41, 89, 10, -73) + eucalyptus(41, 91, 22, -49) +
  lip(38, 90, 35, 'porcelain') + path('M24 100q15 6 28 0m-27 8q13 5 25 0', 'none', '#4d7c76', 1.2)

const groundBucket = group(bucket, 'translate(1 2) scale(1.07 1.06)') +
  path('M15 19q26 5 51-1l-11-2-30 1Z', '#93b2b4', '#d6ded0', .7) +
  path('M23 23q18 4 35-1M32 21h16', 'none', '#d6e1d6', .9)
const cloth = path('M3 5q16 2 27-3l17 5-5 31-12 6-10-3-13-4Z', '#c9a385', '#7d6756', 1.2) +
  path('M3 5q14 4 25-1l11 4-3 29-11 5-17-5Z', '#ead0ac', '#98795d', 1) +
  path('M8 15q13 6 30 0m-32 4q15 6 31 0m-23-7 1 22m5-21 2 23m7-26-1 27', 'none', '#a87565', 1.1, 'opacity=".7"')
const crate = dark(51, 59, 49, 8) +
  path('M5 18 32 3l66 14-24 19Z', paint('deep-wood'), woodInk, 1.7) +
  path('M5 18l69 16v32L6 51Zm69 16 24-17v30L74 66Z', paint('oak'), woodInk, 1.6) +
  path('M10 19L33 7l58 12-18 12Z', '#8d6c50', '#c79b68', 1.4) +
  path('M7 33l67 16 23-17M7 43l67 17 23-17', 'none', woodInk, 1.65) +
  path('M11 23l7 2 1 29-8-3Zm54 13 8 2v26l-8-2Z', paint('endgrain'), woodInk, 1.1) +
  woodGrain(20, 30, 39, 8) + woodGrain(19, 46, 40, 8) + bolt(14, 30) + bolt(69, 44)
const seedlings = dark(47, 67, 35, 8, 16) +
  path('M7 51l19-11 59 12-19 16Z', '#7c8a64', greenInk, 1.2) +
  path('M7 51l59 14 19-12-2 13-17 11L9 63Z', '#61795d', greenInk, 1.2) +
  [[18, 53], [37, 57], [56, 61], [73, 55], [34, 48], [55, 51]].map(([x, y], i) =>
    ellipse(x, y + 1, 7, 3.5, '#514b3a') +
    foliage(x, y, [[x - 7, y - 16 - i % 3 * 4, 10], [x + 3, y - 28 - i % 3 * 4, 10], [x + 10, y - 19, 10]], i % 2 ? 'fern' : 'leaf') +
    leaf(x + 3, y - 17 - i % 3 * 4, 13, 69 + i * 19, 'fern', .65)).join('')

const sign = dark(36, 99, 34, 6, 11) +
  path('M47 30l18 65-8 1-23-61Zm-30-20 7 1-12 85-8-2Z', paint('deep-wood'), woodInk, 1.4) +
  path('M17 6l49 11-8 73L6 79Z', paint('oak'), woodInk, 2) +
  path('M22 14l37 9-7 57-38-9Z', '#4a665a', '#594d3b', 1.1) +
  path('M35 61q10-13 9-26m-4 16-9-8m11 3 7-4m-28 20 25 6', 'none', '#e1d6ad', 1.2) +
  daisy(44, 33, .37, 'cream-flower', 6) + path('M22 30l12 3m-13 2 10 2m-11 2 9 2', 'none', '#c7c4a3', 1.0) +
  bolt(20, 12) + bolt(54, 85)
const secateurs = dark(33, 22, 28, 7, 18) +
  path('M23 17Q12 15 5 3q17-2 29 14l-4 6ZM26 19q-14 5-22-7 12 5 26 2Z', paint('zinc'), '#54615e', 1.25) +
  path('M26 19q11 1 30 10 6 6-1 7-16-6-25-11m1-10q17-3 29-7 7 2 2 7-11 4-27 6Z', paint('coral'), '#854e4b', 1.35) +
  bolt(29, 19)
const cartTag = path('M23 12q10-16 15-9l-6 15m-5-7 8-5', 'none', '#d5be98', 1.35) +
  path('M7 13l9-8 36 15-8 23L2 26Z', paint('crock'), '#89745a', 1.45) +
  ellipse(15, 13, 2.2, 1.8, '#74634f') +
  path('M10 21l32 14m-22-9 12-3m-3 6 8-2', 'none', '#997353', 1.2)

const kraftBunch = dark(58, 56, 51, 8, 14) +
  path('M18 16q14-4 33 5l60 38-4 5-69-19Q15 39 18 16Z', paint('paper'), '#87684c', 1.5) +
  path('M31 21q13 5 22 10l42 26-55-20Z', '#f3d5a7', '#ab845f', 1.05) +
  foliage(82, 49, [[12, 21, 12], [23, 16, 15], [41, 21, 14], [34, 41, 17], [51, 28, 15]], 'evergreen') +
  [[12, 21, .51], [24, 13, .6], [39, 18, .61], [30, 32, .58], [48, 25, .63]].map(([x, y, s]) => daisy(x, y, s, 'yellow-flower', 7)).join('') +
  path('M24 45l24-13q8 1 26 13l37 14-4 5-48-10Z', paint('paper'), '#997453', 1.23) +
  path('M31 44l65 16m-23-13-3 10m4-11q17-5 15 1-3 4-15 1-11 16-10 7 0-6 9-8', 'none', '#9b6357', 1.17)
const plumBunch = dark(51, 58, 49, 9, -10) +
  path('M9 57l25-26 38-23 35 9 13 23-66 18-41 4Z', paint('rose-paper'), '#8b6673', 1.5) +
  path('M14 58l63-34 19 8-49 25Z', '#e7c7c0', '#9f7b82', 1) +
  foliage(40, 50, [[78, 23, 18], [94, 19, 19], [101, 35, 16], [78, 45, 15], [60, 38, 16]], 'evergreen') +
  [[75, 20], [90, 14], [100, 20], [108, 29], [96, 36], [82, 36], [72, 29], [104, 42]].map(([x, y], i) =>
    daisy(x, y, i % 3 === 0 ? .5 : .42, i % 3 === 1 ? 'coral' : 'blue-flower', 5)).join('') +
  path('M8 57L39 41l21-1 18 9-40 11-25 4Z', paint('rose-paper'), '#987383', 1.15) +
  path('M13 58q17-9 37-11m-20 2 5 11m-5-9q6-13 11-11 3 5-10 11 15 1 10 6-4 1-10-6', 'none', '#eadbb5', 1.45)
const fallenLeaves = dark(23, 26, 22, 6, 12) +
  path('M4 17q7-12 22-8-6 16-22 8ZM28 26q4-13 17-15 2 12-17 15Z', paint('oak'), '#7c6d4c', 1.06) +
  path('M2 21L21 11m5 18 15-15', 'none', '#957f54', 1.1)

// Each object starts in the painted master layout. The page tuple is its fixed
// paper center and print scale, and the pick point is on the visible material.
const objects = []
function piece(id, name, dimensions, target, layer, requires, page, sheet, pick, art, snapLimit) {
  const [width, height] = dimensions
  objects.push({ id, name, image: `${id}.png`, width, height, target, anchor: pick,
    layer, requires, page, sheet, pick, ...(snapLimit ? { snapLimit } : {}), art })
}
piece('rack', '阶梯木花架', [276, 274], [65, 175], 10, [], 0, [63, 65, .40], [85, 32], rack)
piece('primrose', '陶盆金盏菊', [72, 105], [105, 104], 25, ['rack'], 0, [151, 37, .61], [35, 90], primrose)
piece('fern', '青瓷盆蕨草', [80, 105], [101, 196], 21, ['rack'], 0, [216, 37, .61], [40, 87], fern)
piece('cart', '斜停的木花车', [394, 225], [279, 291], 49, [], 0, [334, 49, .30], [212, 109], cart)
piece('bucket', '车上的锌花桶', [76, 73], [482, 324], 60, ['cart'], 0, [149, 105, .68], [38, 46], bucket)
piece('spill', '探出车沿的珊瑚玫瑰', [137, 124], [478, 302], 62, ['bucket'], 0, [218, 112, .52], [105, 67], spill)
piece('ground-bucket', '盛雨水的水桶', [83, 79], [105, 415], 69, [], 0, [46, 163, .79], [37, 50], groundBucket)
piece('cloth', '条纹擦手布', [51, 48], [117, 437], 70, ['ground-bucket'], 0, [217, 176, .92], [23, 20], cloth)
piece('crate', '方形木条箱', [103, 71], [161, 404], 65, [], 0, [53, 237, .77], [45, 42], crate)
piece('sign', '手绘花摊木牌', [73, 105], [29, 362], 71, [], 0, [126, 202, .77], [34, 56], sign)
piece('cream-flowers', '奶油白雏菊花桶', [111, 155], [320, 207], 54, ['cart'], 0, [334, 138, .63], [51, 56], creamFlowers)
piece('cart-tag', '车沿上的纸签', [57, 47], [351, 369], 51, ['cart'], 0, [217, 239, .97], [28, 26], cartTag)
piece('plum-bunch', '藕粉纸包圆花束', [126, 71], [346, 515], 80, [], 0, [329, 236, .87], [57, 49], plumBunch)
piece('tulips', '米陶盆郁金香', [82, 112], [164, 109], 26, ['rack'], 1, [49, 48, .68], [40, 95], tulips)
piece('bluebells', '墨绿盆蓝铃花', [78, 118], [220, 101], 27, ['rack'], 1, [147, 48, .68], [38, 100], bluebells)
piece('geranium', '赤陶盆天竺葵', [87, 108], [158, 195], 22, ['rack'], 1, [248, 48, .68], [44, 92], geranium)
piece('oxalis', '奶白盆紫叶酢浆草', [86, 88], [243, 214], 23, ['rack'], 1, [348, 48, .74], [40, 72], oxalis)
piece('rosemary', '釉盆迷迭香', [73, 118], [104, 252], 16, ['rack'], 1, [48, 142, .68], [33, 105], rosemary)
piece('violas', '浅钵三色堇', [82, 83], [156, 303], 17, ['rack'], 1, [147, 142, .84], [40, 67], violas)
piece('seedlings', '六格育苗盘', [90, 83], [166, 375], 68, ['crate'], 1, [245, 141, .82], [33, 60], seedlings)
piece('watering', '青绿长嘴喷壶', [104, 84], [253, 448], 75, [], 1, [349, 140, .75], [55, 56], watering)
piece('vase', '釉壶尤加利', [76, 128], [395, 232], 53, ['cart'], 1, [41, 231, .67], [39, 104], vase)
piece('dahlia-can', '赤陶盆暖橘花', [79, 112], [414, 269], 56, ['cart'], 1, [118, 228, .72], [37, 90], dahliaCan)
piece('secateurs', '红柄花剪', [67, 42], [360, 474], 76, [], 1, [195, 223, .97], [52, 29], secateurs, 37)
piece('kraft-bunch', '牛皮纸包金色花束', [115, 70], [103, 488], 79, [], 1, [278, 236, .73], [52, 40], kraftBunch)
piece('fallen-leaves', '湿石板上的两片叶', [51, 34], [473, 553], 77, [], 1, [361, 222, .98], [15, 14], fallenLeaves, 35)

const pages = [
  { id: 'stand', label: '花架与花车', width: 400, height: 280 },
  { id: 'flowers', label: '盆栽与街角小物', width: 400, height: 280 },
]
function render(w, h, art) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${art}</svg>`
  return Buffer.from(new Resvg(svg, { fitTo: { mode: 'width', value: w * 2 } }).render().asPng())
}

async function generate() {
  // Render the master directly in painted order before exporting trimmed stickers.
  // Use the exported base here as well so the reference includes its WebP finish.
  const layers = [...objects].sort((a, b) => a.layer - b.layer)
  const baseWebp = await sharp(render(width, height, base)).webp({ quality: 94 }).toBuffer()
  await mkdir(directory, { recursive: true })
  await mkdir(configDirectory, { recursive: true })
  await writeFile(new URL('base.webp', directory), baseWebp)
  const stickers = new Map(layers.map(object => [object.id, render(object.width, object.height, object.art)]))
  const reference = await sharp(baseWebp).composite(layers.map(({ id, target: [x, y] }) => ({
    input: stickers.get(id), left: x * 2, top: y * 2,
  }))).webp({ lossless: true }).toBuffer()
  await writeFile(new URL('reference.webp', directory), reference)
  const pieces = []
  for (const { art, ...object } of objects) {
    await writeFile(new URL(object.image, directory), stickers.get(object.id))
    pieces.push(object)
  }
  const scene = { id: 'rain-flower-stall', version: 1, name: '雨后街角花摊', width, height,
    cover: 'cover.webp', reference: 'reference.webp', base: 'base.webp', pages, pieces }
  const lines = pieces.map(object => `    ${JSON.stringify(object)}`)
  const head = JSON.stringify(scene, null, 2).split('  "pieces":')[0]
  await writeFile(new URL('scene.json', configDirectory), `${head}  "pieces": [\n${lines.join(',\n')}\n  ]\n}\n`)
  console.log(`Rendered ${pieces.length} original flower-stall stickers and the scene master.`)
}

await generate()
