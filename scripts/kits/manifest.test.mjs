import {expect,test} from 'vitest'
import {checkRelease} from './manifest.mjs'
import {discover,json} from './schema.mjs'

test('发布清单拒绝漏套、改版遗漏、数量漂移和归档 ID 冲突',()=>{
  const entries = discover()
  const plan = json('content/release.json')
  expect(checkRelease(entries)).toEqual(plan)
  expect(()=>checkRelease(entries.filter(k=>k.meta.id!=='flower-secrets-hd'))).toThrow(/发布清单不符/)
  for (const field of ['version','total','pages','regions']) {
    const stale = structuredClone(plan)
    stale.published[0][field]++
    expect(()=>checkRelease(entries,stale)).toThrow(/发布清单不符/)
  }
  plan.archived.push({id:plan.published[0].id,name:'重复编号',version:1,total:1,width:1,height:1})
  expect(()=>checkRelease(entries,plan)).toThrow(/不可复用/)
})
