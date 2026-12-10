import bakeryData from './bakery/scene.json'
import bakeryAtlases from './bakery/atlases.json'
import flowerData from './flower-stall/scene.json'
import flowerAtlases from './flower-stall/atlases.json'
import groceryData from './grocery/scene.json'
import groceryAtlases from './grocery/atlases.json'
import { keepFinishedWithPeople, upgradeIsland } from './grocery/upgrade'
import { defineScene, type Progress } from './scene'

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

function moveGroceryCamera(progress: Progress): Progress {
  const camera = progress.camera
  const bounds = groceryData.regions.find(region => region.id === camera?.region)?.bounds
  if (!camera || !bounds) return progress
  return { ...progress, camera: { ...camera, x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 } }
}

const people = groceryData.pieces.filter(piece => piece.id.startsWith('person-')).map(piece => piece.id)
const withPeople = (progress: Progress) => keepFinishedWithPeople(progress, people)

export const grocery = defineScene(groceryData, 'grocery', groceryAtlases, {
  title: ['巷口杂货铺', '周末到货'],
  subtitle: 'Weekend at Corner Goods',
  description: '手推车停在门边，第一箱汽水刚掀开。把周末的新货从街沿一路摆进冷柜，慢慢贴满整间小店。',
  coverAlt: '敞门杂货铺的室内剖面。两位店员合抬一箱橘子，窗后是装满货物的高架，街口停着自行车',
  finishTitle: '周末的新货全上架了',
}, [
  { fromVersion: 3, migrate: withPeople },
  { fromVersion: 2, migrate: progress => withPeople(moveGroceryCamera(progress)) },
  { fromVersion: 1, migrate: progress => withPeople(moveGroceryCamera(upgradeIsland(progress))) },
])

export const kits = [bakery, flowerStall, grocery]
