import type { Lift } from './painter'


export class Settlement {
  current?: { entry: Lift; start: number }
  private frame = 0
  constructor(private redraw: (all: boolean) => void) {}
  begin(lift: Lift) {
    this.current = { entry: lift, start: performance.now() }
    const tick = () => {
      if (!this.current) return
      if (performance.now() - this.current.start >= 145) {
        this.finish()
        this.redraw(true)
        return
      }
      this.redraw(false)
      this.frame = requestAnimationFrame(tick)
    }
    this.frame = requestAnimationFrame(tick)
  }

  finish() {
    this.current = undefined
    cancelAnimationFrame(this.frame)
  }

}

