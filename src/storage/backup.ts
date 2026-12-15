import { sheetGroups } from '../engine/camera/sections'
import { historyLimit, isTime, restore, type Progress, type Scene } from '../engine/core/rules'

type KitId = Pick<Scene, 'id' | 'version'>
const format = 'sticker-world/save-v1'
export const maxBackupBytes = 4 * 1024 * 1024

// CRC-32 detects accidental file changes, including on HTTP LAN previews.
function checksum(payload: unknown) {
  let crc = -1
  for (const byte of new TextEncoder().encode(JSON.stringify(payload))) {
    crc ^= byte
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
  }
  return ((crc ^ -1) >>> 0).toString(16).padStart(8, '0')
}

export function encodeBackup({ id, version }: KitId, progress: Progress) {
  const data = { format, id, version, progress }
  return JSON.stringify({ ...data, checksum: checksum(data) })
}

export function decodeBackup(scene: Scene, text: string) {
  if (new TextEncoder().encode(text).length > maxBackupBytes) throw new Error('备份文件过大')
  let data
  try { data = JSON.parse(text.replace(/^\uFEFF/, '')) }
  catch { throw new Error('无法读取文件，请选择进度备份 JSON') }
  if (!data || typeof data !== 'object') throw new Error('不是有效的贴纸备份')
  const { id, version, progress: p } = data
  const legacy = Object.keys(data).sort().join() === 'id,progress,version'
  if (!legacy && (data.format !== format || data.checksum !== checksum({ format, id, version, progress: p })))
    throw new Error('备份格式或校验码不符，请检查文件')
  if (id !== scene.id) throw new Error('套装不匹配，请切换到备份所属的套装')
  if (version !== scene.version) throw new Error('套装版本不一致，无法直接恢复')
  if (!Array.isArray(p?.placed) || !Array.isArray(p.history) || p.history.length > 50000 ||
      !Number.isInteger(p.page) || !scene.pages[p.page] ||
      !(isTime(p.updatedAt) || p.updatedAt === 0) ||
      !(p.completedAt === null || isTime(p.completedAt)) ||
      !(p.collectedAt === null || isTime(p.collectedAt)) ||
      !!p.completedAt !== (p.placed.length === scene.pieces.length) ||
      (p.collectedAt && !p.completedAt)) throw new Error('进度或收藏信息不完整')
  const progress = restore(scene, p, true)
  const view = progress.camera
  if ((p.camera !== undefined && (!view || (['x','y','scale','region'] as const).some(key => p.camera[key] !== view[key]))) ||
      (p.section !== undefined && p.section !== progress.section) ||
      (p.sectionPart !== undefined && (!Number.isInteger(p.sectionPart) || p.sectionPart < 0 ||
        !sheetGroups(scene, true).some(group => group.page === p.page && group.id === p.section && group.part === p.sectionPart))) ||
      (p.fullSheet !== undefined && (typeof p.fullSheet !== 'boolean' || (p.fullSheet && !progress.fullSheet))))
    throw new Error('分区或视角信息无效')
  return { progress, legacy, compacted: p.history.length > historyLimit }
}

export function downloadBackup(kit: KitId, progress: Progress) {
  const url = URL.createObjectURL(new Blob([encodeBackup(kit, progress)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = kit.id + '-progress.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
