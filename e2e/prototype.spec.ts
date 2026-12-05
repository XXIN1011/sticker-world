import { expect, test } from '@playwright/test'
import { item, Player, total } from './player'

test('七片原型通过真实指针完成，错误落点可暂放后重新调整', async ({ page, isMobile }) => {
  const game = new Player(page, isMobile)
  await game.start()
  const order = isMobile
    ? ['counter', 'tray', 'bun', 'cup', 'croissant', 'window', 'curtain']
    : ['window', 'curtain', 'counter', 'cup', 'tray', 'croissant', 'bun']
  const first = item(order[0])
  const nudge = { x: 28, y: -20 }
  await game.place(first.id, { nudge })
  await game.count(0)
  await expect(page.locator('#work-note')).toContainText('已暂放')
  await game.drag(await game.board(first, { nudge, from: true }), await game.board(first))
  await game.count(1)
  for (let i = 1; i < order.length; i++) {
    await game.place(order[i])
    if (i + 1 < total) await game.count(i + 1)
  }
  if (total === 7) await expect(page.getByRole('button', { name: '收进贴纸册' })).toBeVisible()
  else await game.count(7)
})
