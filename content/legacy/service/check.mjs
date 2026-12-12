import assert from 'node:assert/strict'
export default async function check(scene,pieces,alphaAt){
    assert.equal(pieces.size, 378)
    assert.equal(scene.pages.length, 33)
    for (const piece of scene.pieces) {
      assert(Number.isInteger(piece.density) && piece.density >= 2, piece.id)
      for (const id of piece.requires) assert(pieces.get(id).page <= piece.page, piece.id)
    }
}
