import serviceData from '../../../src/service/scene.json'
import type { Progress } from '../../../src/engine/core/rules'
import type { Upgrade } from '../../../src/content/catalog'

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

export default [
  { fromVersion: 2, migrate: reflowService },
  { fromVersion: 1, migrate: reflowService },
] satisfies Upgrade[]
