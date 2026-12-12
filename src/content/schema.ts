export type Display = {
  title: readonly string[]; subtitle: string; description: string; coverAlt: string; finishTitle: string
  inspect: boolean; sheetMode: 'plain' | 'detail' | 'groups'; navigation: boolean
  restart: boolean; restartName: string; panorama: string; maxZoom: number; referenceZoom: number
  format: 'standard' | 'wide' | 'portrait'; paperColor?: string; compactTitle: boolean
}
export type KitInput = Pick<Display, 'description' | 'coverAlt' | 'finishTitle'> & Partial<Display> & {
  schemaVersion: 1; version: number; id: string; name: string; status: 'draft' | 'published'
  order?: number
}
type Pair = [number, number]
type Size = { width: number; height: number }
export type LayoutInput = Size & {
  boardScale?: number
  regions?: (Size & { id: string; label: string; x: number; y: number })[]
  pages?: (Partial<Size> & { id: string; label?: string; regionId?: string; paper?: string })[]
  pieces: (Partial<Size> & {
    id: string; name: string; image?: string; density?: number; target: Pair; layer: number
    requires?: string[]; pageId?: string; regionId?: string; anchor?: Pair; pick?: Pair
    sheet?: [number, number, number]; displayScale?: number; tolerance?: number; snapLimit?: number
  })[]
}

