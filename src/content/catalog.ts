import entries from './generated'
import type { Display } from './schema'
import type { Progress, SceneData, Scene as Rules } from '../engine/core/rules'

export type Upgrade = { fromVersion: number; migrate: (progress: Progress) => Progress }
type Atlas = { file: string; parts: Record<string, number[] | undefined> }
type Assets = { cover: string; reference: string; base: string }
export type Summary = Display & {
  id: string; version: number; name: string; width: number; height: number; reference: string; cover: string
  total: number; pageCount: number; directory: string
}
type Entry = Summary & {
  load(): Promise<{ data: SceneData & Assets; atlas: Atlas[]; upgrades: Upgrade[] }>
}
export type Kit = Summary & { asset(file: string): string; open(): Promise<Scene> }
export type Scene = Rules & Kit & Assets & { atlases: Atlas[]; upgrades: Upgrade[] }

function kitFrom({ load, ...summary }: Entry): Kit {
  let request: Promise<Scene> | undefined
  const kit: Kit = {
    ...summary,
    asset: file => `${import.meta.env.BASE_URL}${summary.directory}/${file}`,
    open: () => request ??= load().then(({ data, atlas, upgrades }) => ({
      ...kit, ...data, atlases: atlas, upgrades, groupedSheets: kit.sheetMode === 'groups',
      byId: new Map(data.pieces.map(piece => [piece.id, piece])),
      layers: [...data.pieces].sort((a, b) => a.layer - b.layer),
    })).catch(error => {
      request = undefined
      throw error
    }),
  }
  return kit
}

export const kits = entries.map(kitFrom)

