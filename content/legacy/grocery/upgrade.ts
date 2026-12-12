import type { Action, Progress } from '../../../src/engine/core/rules'

const apples = 'offer-1'
const liner = 'offer-12'

export function upgradeIsland(progress: Progress): Progress {
  const placed = new Set(Array.isArray(progress.placed) ? progress.placed : [])
  if (placed.has(apples)) placed.add(liner)

  // A finished v1 apple basket already represented a lined basket. Split that
  // placement into its two visible layers and keep the rest of the undo log.
  const history: Action[] = []
  const active = new Set<string>()
  let oldLiner = false
  for (const action of Array.isArray(progress.history) ? progress.history : []) {
    if (!action || (action.kind !== 'place' && action.kind !== 'remove')) continue
    if (action.id === liner) oldLiner = action.kind === 'place'
    if (action.id === apples && action.kind === 'place' && !active.has(liner)) {
      history.push({ id: liner, kind: 'place' })
      active.add(liner)
    }
    if (action.id === liner && action.kind === 'remove' && active.has(apples)) continue
    if (action.kind === 'place') active.add(action.id)
    else active.delete(action.id)
    history.push(action)
    if (action.id === apples && action.kind === 'remove' && active.has(liner) && !oldLiner) {
      history.push({ id: liner, kind: 'remove' })
      active.delete(liner)
    }
  }
  return { ...progress, placed: [...placed], history }
}

export function keepFinishedWithPeople(progress: Progress, people: string[]): Progress {
  if (!progress.completedAt || !Array.isArray(progress.placed)) return progress
  const placements = people.filter(id => !progress.placed.includes(id))
  return {
    ...progress,
    placed: [...progress.placed, ...placements],
    history: [...placements.map(id => ({ id, kind: 'place' as const })), ...(Array.isArray(progress.history) ? progress.history : [])],
  }
}
