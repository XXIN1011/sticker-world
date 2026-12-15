import {expect,test} from 'vitest'
import {classify} from './reviews.mjs'
import {inputs,reuse} from './cache.mjs'
import {discover} from './schema.mjs'

test('警告按贴纸 ID 与哈希复核，变更后旧记录失效',()=>{
  const row = (id,hash='a')=>({id,hash:hash.repeat(64),warnings:['手机难拾取']})
  const records = ['a','b','c'].map(id=>({...row(id),reason:'已检查分区视图'}))
  const pieces = [row('a'),row('b','b'),row('d')]
  expect(classify(pieces,records)).toEqual({changed:['b'],pending:['d'],accepted:['a'],obsolete:['c']})
  expect(pieces[0].reason).toBe(records[0].reason)
  expect(pieces[1].reason).toBeUndefined()
  expect(()=>classify(pieces,[row('a')])).toThrow(/原因/)
})

test('普通套装仅在输入及已校验产物都匹配时复用',()=>{
  for(const kit of discover().filter(k=>!k.legacy&&k.meta.status==='published')){
    const hash=inputs(kit)
    expect(reuse(kit,hash)).toBe(true)
    expect(reuse(kit,hash+'changed')).toBe(false)
  }
})
