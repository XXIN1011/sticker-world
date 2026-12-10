// Dimensions in centimetres are drawing references for this shop. Perspective
// changes their projection with distance from the street, including on shelves.
export const atDepth = floorY => 1.11 + Math.max(0, Math.min(1, (floorY - 720) / 850)) * .37
export const length = (cm, floorY) => Math.round(cm * atDepth(floorY))

const longestCm = {
  tin: 20, carton: 23, 'open-carton': 25, bag: 24, sack: 34, jar: 17, round: 15,
  'open-jar': 22, beans: 25, oil: 31, soda: 23, bottle: 25, can: 13, milk: 19,
  lid: 15, scoop: 15, packet: 15, ticket: 11, book: 23, envelope: 22, pencils: 19,
  tape: 11, twine: 12, cup: 13, basket: 35, fruit: 36, 'fruit-loose': 8.5,
  register: 41, dish: 22, scale: 32, key: 7, pen: 14, clip: 5, hook: 6, tag: 11,
  sign: 47, 'bag-handle': 34, wrapping: 36, strap: 36, slip: 19, price: 10,
  'hang-bag': 24, 'paper-fold': 30, 'oil-tin': 32, 'oil-pair': 41,
}

export function smallGoods(kind, width, height, floorY, extent = 1) {
  const desired = length(longestCm[kind] * extent / .86, floorY)
  const ratio = desired / Math.max(width, height)
  return [Math.max(7, Math.round(width * ratio)), Math.max(7, Math.round(height * ratio))]
}

export const entry = { floor: 1494, top: 1188, clearCm: 207 }
export const fixtures = {
  candy: { x: 299, y: 489, width: 342, height: 245, floor: 734 },
  grain: { x: 710, y: 489, width: 331, height: 249, floor: 738 },
  cold: { x: 1164, y: 485, width: 235, height: 252, floor: 737 },
  daily: { x: 1530, y: 512, width: 373, height: 225, floor: 737 },
  island: { x: 846, y: 974, width: 459, height: 161, floor: 1135 },
  till: { x: 1480, y: 1184, width: 374, height: 181, floor: 1365 },
  wrap: { x: 1639, y: 927, width: 289, height: 169, floor: 1096 },
}

export const cast = [
  { file: 'shopper.webp', x: 798, y: 1129, standingCm: 165 },
  { file: 'reader.webp', x: 1492, y: 933, standingCm: 169 },
  { file: 'clerk.webp', x: 1581, y: 1271, standingCm: 165 },
  { file: 'delivery.webp', x: 655, y: 1435, standingCm: 175, bend: .75 },
].map(person => ({ ...person, height: length(person.standingCm * (person.bend ?? 1), person.y) }))
