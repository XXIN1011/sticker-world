import bakeryData from './bakery/scene.json'
import bakeryAtlases from './bakery/atlases.json'
import flowerData from './flower-stall/scene.json'
import flowerAtlases from './flower-stall/atlases.json'
import groceryData from './grocery/scene.json'
import groceryAtlases from './grocery/atlases.json'
import picnicData from './picnic/scene.json'
import picnicAtlases from './picnic/atlases.json'
import serviceData from './service/scene.json'
import serviceAtlases from './service/atlases.json'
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

const servicePages = 'bank bank shop shop crossing booth booth road traffic watch watch report report booth2 booth2 pantry pantry archive archive plan plan rest rest hall desk entry entry walk walk terrace roof repair repair alley ladder ladder file file meeting meeting office service service photo cell exit'.split(' ')

// Older editions used separate stickers for details now drawn on the furniture.
// Preserve surviving IDs and their supports. Old undo operations may name retired items.
function reflowService(progress: Progress): Progress {
  const region = servicePages[progress.page]
  const pages = serviceData.pages.flatMap((entry, i) => entry.region === region ? [i] : [])
  const page = pages[Math.min(pages.length - 1, progress.page - servicePages.indexOf(region))] ?? 0
  const ids = new Map(serviceData.pieces.map(p => [p.id, p]))
  const kept = new Set<string>()
  function add(id: string) {
    const piece = ids.get(id)
    if (!piece || kept.has(id)) return
    for (const parent of piece.requires) add(parent)
    kept.add(id)
  }
  for (const id of progress.placed) add(id)
  const area = serviceData.regions.find(r => r.id === progress.camera?.region)
  const camera = area && progress.camera ? {
    ...progress.camera,
    x: area.bounds.x + area.bounds.width / 2,
    y: area.bounds.y + area.bounds.height / 2,
  } : undefined
  return { ...progress, placed: [...kept], history: [], page, camera }
}

export const service = defineScene(serviceData, 'service', serviceAtlases, {
  title: ['乐意', '效劳'],
  subtitle: 'At Your Service', inspect: true,
  description: '街角的警车刚停稳，大厅里已经排起了队。从银行门口一路贴到值班室，看看谁又把老虎带来了。',
  coverAlt: '银行、警局和街道的全景，门前的老虎正准备走过安检门',
  finishTitle: '警局的一天，贴好啦',
}, [
  { fromVersion: 2, migrate: reflowService },
  { fromVersion: 1, migrate: reflowService },
])

export const picnic = defineScene(picnicData, 'picnic', picnicAtlases, {
  title: ['秋日精灵', '野餐会'],
  subtitle: 'Autumn Picnic',
  description: '树屋里藏着松鼠，烤炉上的玉米刚刚烤好。翻开三张贴纸，找找谁在偷吃牛排，谁钻进了笔袋。',
  coverAlt: '秋日树下的精灵野餐会，围着烤炉、野餐篮、画板和披萨忙碌的小精灵们',
  finishTitle: '野餐会开始啦',
  inspect: true, groupedSheets: true,
})

export const kits = [bakery, flowerStall, grocery, service, picnic]
