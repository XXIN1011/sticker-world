import release from '../../content/release.json'
import type { App } from '../app/application'
import { albumIndex } from '../storage/queue'
import { button, el } from '../ui/shared'
import { icon } from '../icons'

type ArchivedKit = {
  id: string; name: string; version: number; total: number; width: number; height: number
}
export const archived: readonly ArchivedKit[] = release.archived
export const archiveURL = (id: string, file: 'reference' | 'cover') =>
  import.meta.env.BASE_URL + 'archive/' + id + '-' + file + '.webp'

export function archive(ctx: App, id: string) {
  const item = archived.find(kit => kit.id === id)
  ctx.navigate('archive', `
    <header class="masthead"><div class="site-width mast-inner">
      <a class="btn quiet" href="./">${icon('back')}返回套装</a>
      <button class="btn secondary" id="album">${icon('album')}贴纸册</button>
    </div></header>
    <main class="site-width album archive-page">
      <h1>${item?.name ?? '未找到这个套装'}</h1>
      <p>${item ? '这套贴纸已归档，仅供查看。原存档保留在此浏览器。' : '链接可能已失效，请返回套装目录。'}</p>
      <div id="archive-progress" role="status"></div>
      ${item ? `<a href="${archiveURL(item.id,'reference')}" class="cover-print print-aperture">
        <img src="${archiveURL(item.id,'cover')}" alt="${item.name}成品参考">
        <span>查看归档成品大图 ↗</span></a>` : ''}
    </main>`)
  button('album').onclick = ctx.album
  if (!item) return
  const progress = el('archive-progress')
  progress.textContent = '正在查找旧存档…'
  void albumIndex([id]).then(index => {
    progress.textContent = index.size ? '' : '此浏览器没有这套贴纸的存档。'
    for (const [key, state] of [...index].sort(([a],[b]) => Number(b.split(':')[1]) - Number(a.split(':')[1]))) {
      const version = Number(key.split(':')[1])
      const row = document.createElement('p')
      row.textContent = '版本 ' + version + ' · 已贴 ' + state.count +
        (version === item.version ? ' / ' + item.total : '') + ' 片' + (state.collectedAt ? ' · 已收藏' : '')
      progress.append(row)
    }
  }).catch(() => { progress.textContent = '读取旧存档失败，请刷新重试。' })
}
