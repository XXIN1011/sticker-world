import assert from 'node:assert/strict'
export default async function checkFlowerStall(scene, pieces, alphaAt) {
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
