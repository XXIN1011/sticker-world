import assert from 'node:assert/strict'
import fs from 'node:fs'
import {id, json, label, positive, safe} from './schema.mjs'
import {readKit} from './catalog.mjs'

export function releaseRows(entries) {
  return entries.filter(k => k.meta.status === 'published').map(k => {
    const {scene:s} = readKit(k)
    return {id:s.id, version:s.version, total:s.pieces.length, pages:s.pages.length, regions:s.regions?.length ?? 0}
  })
}

export function checkRelease(entries, plan = json('content/release.json')) {
  const actual = releaseRows(entries)
  assert(actual.length, '至少保留一套正式套装')
  assert.deepEqual(actual, plan.published, '发布清单不符，请核对 content/release.json 与实际内容 ' + JSON.stringify(actual))
  const reserved = new Set(entries.flatMap(k => [k.meta.id, k.dir]))
  for (const item of plan.archived) {
    assert(!reserved.has(id(item.id)), '归档 ID 不可复用 ' + item.id)
    reserved.add(item.id)
    label(item.name)
    assert([item.version,item.total,item.width,item.height].every(positive), '归档信息不完整')
    for (const kind of ['cover','reference']) {
      const file = safe('public/archive/' + item.id + '-' + kind + '.webp')
      assert(fs.statSync(file).size, '空归档文件 ' + file)
    }
  }
  return plan
}
