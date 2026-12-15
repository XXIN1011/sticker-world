import { expect, test, type Page } from '@playwright/test'
import { item, Player } from './player'

async function saved(page: Page) {
  await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
}

test('阻止揭掉承放件，刷新只恢复连续确认、揭回和撤销后的状态', async ({ page, isMobile }) => {
  const game = new Player(page, isMobile)
  await game.start()
  await game.place('p1-93')
  await game.place('p1-104')
  await game.place('p1-98')
  await game.count(3)
  const tray = item('p1-104')
  await game.drag(await game.board(tray, { from: true }), await game.sheet(tray))
  await expect(page.locator('#work-note')).toHaveText('先揭下带骨牛排。')
  const steak = item('p1-98')
  await game.drag(await game.board(steak, { from: true }), await game.sheet(steak))
  await game.count(2)
  await page.getByRole('button', { name: '撤销' }).click()
  await game.count(3)
  await game.place('p1-25', { nudge: { x: 34, y: -32 } })
  await expect(page.getByRole('button', { name: '放回贴纸页' })).toBeVisible()
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).click()
  await game.count(3)
  await expect(page.getByRole('button', { name: '放回贴纸页' })).toBeHidden()
  await game.place('p1-25')
  await game.count(4)
})

test('一次写入失败会保留内存进度，重试后可续玩', async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('tested-save-failure')) return
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      const request = original.apply(this, args)
      if (!args[0]?.progress?.placed?.length) return request
      sessionStorage.setItem('tested-save-failure', 'yes')
      IDBObjectStore.prototype.put = original
      this.transaction.abort()
      return request
    }
  })
  const game = new Player(page, isMobile)
  await game.start()
  await game.place('p1-25')
  await game.count(1)
  await expect(page.locator('#save-status')).toHaveText('当前进度尚未保存')
  await game.place('p1-39')
  await game.count(2)
  await page.getByRole('button', { name: '重试保存' }).click()
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).click()
  await game.count(2)
})

test('从第一页恢复时能撤销对第二页贴纸的揭回', async ({ page, isMobile }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const game = new Player(page, isMobile)
  await game.start()
  const box = item('p2-16')
  await game.place(box.id)
  await game.count(1)
  await game.drag(await game.board(box, { from: true }), await game.sheet(box))
  await game.count(0)
  await page.getByRole('button', { name: '上一页' }).click()
  await expect(page.locator('#page-number')).toHaveText('1 / 3')
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '开始贴' }).click()
  await expect(page.locator('#page-number')).toHaveText('1 / 3')
  await page.getByRole('button', { name: '撤销' }).click()
  await game.count(1)
  await saved(page)
  expect(errors).toEqual([])
})
