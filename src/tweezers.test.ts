import { expect, it } from 'vitest'
import { followTweezers } from './tweezers'

it('镊柄随转向摆动，触摸镊尖小幅移向运动反侧', () => {
  const atRest = { angle: .49, shift: 0 }
  const right = followTweezers(atRest, { x: 25, y: -10 }, .49, true, false)
  const left = followTweezers(right, { x: -25, y: -10 }, .49, true, false)
  expect(right.angle).toBeGreaterThan(atRest.angle)
  expect(right.shift).toBeLessThan(0)
  expect(left.angle).toBeLessThan(right.angle)
  expect(left.shift).toBeGreaterThan(right.shift)
  expect(followTweezers(left, { x: 0, y: 0 }, .49, true, false)).toEqual(left)
})

it('鼠标镊尖保持在光标上，减少动态效果时停用摆动', () => {
  const prior = { angle: -.43, shift: 4 }
  expect(followTweezers(prior, { x: 25, y: 5 }, -.46, false, false).shift).toBe(0)
  expect(followTweezers(prior, { x: 25, y: 5 }, -.46, true, true)).toEqual({ angle: -.46, shift: 0 })
})
