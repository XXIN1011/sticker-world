import { expect, test } from '@playwright/test'
import { item, Player } from './player'

test('以两种顺序拖贴七片，错误落点可暂放后重新调整', async ({ page, isMobile }) => {
  const game = new Player(page, isMobile)
  await game.start()
  const order = isMobile
    ? ['p1-93', 'p1-104', 'p1-98', 'p1-86', 'p1-25', 'p1-39', 'p1-54']
    : ['p1-25', 'p1-39', 'p1-54', 'p1-93', 'p1-104', 'p1-86', 'p1-98']
  const first = item(order[0])
  const nudge = { x: 28, y: 20 }
  await game.place(first.id, { nudge })
  await game.count(0)
  await expect(page.locator('#work-note')).toContainText('已暂放')
  await game.drag(await game.board(first, { nudge, from: true }), await game.board(first))
  await game.count(1)
  for (let i = 1; i < order.length; i++) {
    await game.place(order[i])
    await game.count(i + 1)
  }
})
