import assert from 'node:assert/strict'
export default async function check(scene,pieces,alphaAt){
    assert.equal(pieces.size, 293)
    assert.equal(scene.pages.length, 3)
    for (const piece of scene.pieces) {
      assert(scene.regions.some(region => region.id === piece.region), piece.id)
      for (const id of piece.requires) assert(pieces.get(id).layer <= piece.layer, piece.id)
    }
}
