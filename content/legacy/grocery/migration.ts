import groceryData from '../../../src/grocery/scene.json'
import type { Progress } from '../../../src/engine/core/rules'
import type { Upgrade } from '../../../src/content/catalog'
import { keepFinishedWithPeople, upgradeIsland } from './upgrade'

function moveGroceryCamera(progress: Progress): Progress {
  const camera = progress.camera
  const bounds = groceryData.regions.find(region => region.id === camera?.region)?.bounds
  if (!camera || !bounds) return progress
  return { ...progress, camera: { ...camera, x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 } }
}

const people = groceryData.pieces.filter(piece => piece.id.startsWith('person-')).map(piece => piece.id)
const withPeople = (progress: Progress) => keepFinishedWithPeople(progress, people)

export default [
  { fromVersion: 3, migrate: withPeople },
  { fromVersion: 2, migrate: progress => withPeople(moveGroceryCamera(progress)) },
  { fromVersion: 1, migrate: progress => withPeople(moveGroceryCamera(upgradeIsland(progress))) },
] satisfies Upgrade[]
