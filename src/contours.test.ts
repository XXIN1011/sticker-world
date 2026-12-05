import { expect, it } from 'vitest'
import { alphaContours } from './contours'

function outline(rows: string[]) {
  const alpha = Uint8Array.from(rows.join(''), pixel => pixel === '#' ? 255 : 0)
  return alphaContours(alpha, rows[0].length, rows.length)
}

it('从贴纸透明度提取外轮廓和镂空轮廓', () => {
  const contours = outline(['.....', '.###.', '.#.#.', '.###.', '.....'])
  expect(contours).toHaveLength(2)
  const bounds = contours.map(loop => [
    Math.min(...loop.map(p => p.x)),
    Math.max(...loop.map(p => p.x)),
  ]).sort((a, b) => a[0] - b[0])
  expect(bounds[0][0]).toBeCloseTo(.8784)
  expect(bounds[0][1]).toBeCloseTo(4.1216)
  expect(bounds[1][0]).toBeCloseTo(2.1216)
  expect(bounds[1][1]).toBeCloseTo(2.8784)
})

it('边界透明补齐可闭合轮廓，斜对角相邻形状保持独立', () => {
  const contours = outline(['#.', '.#'])
  expect(contours.map(loop => loop.length)).toEqual([4, 4])
  expect(outline(['..', '..'])).toEqual([])
})
