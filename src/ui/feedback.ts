import type { Feedback } from '../engine/desk'
export type BoardNotice = { title: string; detail: string; edge?: 'top' | 'bottom' }
const adjustmentNotice: BoardNotice = { title: '位置还没对上', detail: '贴纸已暂放，拖向虚线轮廓再试。' }

export function feedback(event: Feedback, tell: (message: string, notice?: BoardNotice) => void) {
  const name = 'name' in event ? event.name : ''
  switch (event.kind) {
    case 'return': return tell(name + '已放回贴纸页。')
    case 'aim': return tell('试试把' + name + '移到虚线圈附近。')
    case 'suggest': return tell('可以先试试' + name + '。')
    case 'placed': return tell(name + '贴好了。')
    case 'lift': return tell('拿起了' + name + '。')
    case 'empty': return tell('这一区暂时没有可贴的零件，切换分区或返回整页看看。')
    case 'next': return tell(event.page !== undefined ? '翻到第 ' + (event.page + 1) + ' 页，有一片可以贴的零件。' : '这套贴纸已经贴好了。')
    case 'cancel': return tell('已回到刚才的位置。')
    case 'aligned': return tell('已对准，松手确认。')
    case 'guide': return tell('沿着虚线轮廓对准贴纸。')
    case 'busy': return tell('先调整暂放的贴纸，或点「放回贴纸页」。', {
      title: '有一片贴纸还没贴好', detail: '先对准虚线轮廓，或选择放回贴纸页。',
    })
    case 'covered': return tell('先揭下' + event.blocker + '。', {
      title: '先揭下' + event.blocker, detail: '揭下后就能移动' + name + '。',
    })
    case 'blocked': return tell('先贴' + name + '。位置在' + event.where + '。', {
      title: '先贴' + name, detail: '先放回这片，再去' + event.where + '找它。', edge: event.edge,
    })
    case 'rest': return tell(name + '已暂放，拖向虚线轮廓即可调整。', { ...adjustmentNotice, edge: event.edge })
    case 'outside': return tell('已回到刚才的位置。', { title: '贴纸没有落在底卡上', detail: '已回到拖动前的位置。' })
  }
}
