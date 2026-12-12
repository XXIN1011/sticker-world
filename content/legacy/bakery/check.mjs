import assert from 'node:assert/strict'
export default async function check(scene,pieces,alphaAt){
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
}
export const master='独立排版 master'
