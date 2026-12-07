import bakeryData from './bakery/scene.json'
import bakeryAtlases from './bakery/atlases.json'
import flowerData from './flower-stall/scene.json'
import flowerAtlases from './flower-stall/atlases.json'
import { defineScene } from './scene'

export const bakery = defineScene(bakeryData, 'bakery', bakeryAtlases, {
  title: ['街角', '面包店'],
  subtitle: 'Corner Bakery',
  description: '掀起格纹窗帘，把刚出炉的面包摆进橱窗。用贴纸亲手布置街角的小店。',
  coverAlt: '开着绿窗、摆好面包的街角面包店',
  finishTitle: '面包店开张了',
})

export const flowerStall = defineScene(flowerData, 'flower-stall', flowerAtlases, {
  title: ['雨后', '街角花摊'],
  subtitle: 'Flowers After Rain',
  description: '把盆栽摆上木花架，让花枝探出小车。雨刚停，石板路上还留着浅浅的水痕。',
  coverAlt: '雨后石板路上的三层花架与斜停的木花车',
  finishTitle: '雨后的花摊摆好了',
})

export const kits = [bakery, flowerStall]
