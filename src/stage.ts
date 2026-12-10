import Konva from 'konva/lib/Core'
import type { Draw } from './painter'

export class Painter {
  private stage: Konva.Stage
  private planes: Konva.Layer[]

  constructor(host: HTMLDivElement, draw: [Draw, Draw, Draw, Draw]) {
    if (matchMedia('(pointer: coarse)').matches) Konva.pixelRatio = Math.min(window.devicePixelRatio, 2)
    this.stage = new Konva.Stage({ container: host, width: 1, height: 1, listening: false })
    this.planes = draw.map(fn => {
      const layer = new Konva.Layer({ listening: false })
      layer.add(new Konva.Shape({ listening: false, sceneFunc: context => fn(context._context) }))
      this.stage.add(layer)
      return layer
    })
  }

  size(width: number, height: number) {
    this.stage.size({ width, height })
  }

  redraw(all: boolean) {
    if (all) {
      this.planes[0].batchDraw()
      this.planes[1].batchDraw()
      this.planes[2].batchDraw()
    }
    this.planes[3].batchDraw()
  }

  moveCamera() {
    this.planes[0].batchDraw()
    this.planes[1].batchDraw()
    this.planes[3].batchDraw()
  }

  destroy() {
    this.stage.destroy()
  }
}
