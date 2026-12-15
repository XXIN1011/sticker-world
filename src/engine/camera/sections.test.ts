import { expect, test } from 'vitest'
import { kits } from '../../content/catalog'
import { fit, forward } from '../core/rules'
import { focus, position } from './layout'
import { denseSheet, sectionBounds, sheetGroups } from './sections'

for (const kit of kits) {
  test(kit.name + ' 各种宽高下分区落点完整可见、分组不重不漏', async () => {
    const scene = await kit.open()
    if (!scene.groupedSheets) return
    for (const [width,height] of [[282,173],[352,295],[352,331],[375,310],[410,178],[667,560]]) {
      const view = {width,height,x:0,y:0}
      const groups = sheetGroups(scene, width <= 336)
      expect(groups.flatMap(s=>s.pieces.map(p=>p.id)).sort()).toEqual(scene.pieces.map(p=>p.id).sort())
      if (width <= 336) expect(groups.every(s=>s.pieces.length<=16)).toBe(true)
      const home = fit(view,scene.width,scene.height)
      for (const region of scene.regions!) {
        const pieces = scene.pieces.filter(p=>p.region===region.id)
        const bounds = sectionBounds(region.bounds,pieces)
        const f = focus(bounds,view,home,scene.maxZoom)
        const {board} = position(scene,view,f.zoom,f.center,{x:scene.width/2,y:scene.height/2},home)
        const missed = pieces.filter(p=>{
          const [x,y] = p.target
          const top = forward({x,y},board)
          const end = forward({x:x+p.width,y:y+p.height},board)
          return top.x < -.01 || top.y < -.01 || end.x > width+.01 || end.y > height+.01
        })
        expect(missed.map(p=>p.id),region.label).toEqual([])
      }
    }
    const sheet = {width:350,height:248,x:0,y:0}
    if (['picnic','flower-secrets-hd','tide-town'].includes(kit.id))
      expect(denseSheet(scene,0,sheet)).toBe(kit.id !== 'tide-town')
  })
}
