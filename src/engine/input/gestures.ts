import { clamp, distance, heldTop, mix, type Point, type Rect } from '../core/rules'
import type { Drawing, Lift } from '../render/painter'
import { followTweezers, type TweezerPose } from './tweezers'
export type Hit = Drawing & { origin: 'sheet' | 'board' | 'rest'; grip: Point; gap: number }
type Guide = 'aim' | 'aligned'
export type Gesture =
  | { kind: 'hold'; hit: Hit; start: Point; last: Point; touch: boolean; neutral: number; pose: TweezerPose; lift?: Lift; direction?: Point; guide?: Guide }
  | { kind: 'pan'; start: Point; center: Point }
  | { kind: 'pinch'; focus: Point; length: number; scale: number }

export function carry(motion: Extract<Gesture, { kind: 'hold' }>, p: Point, rect: Rect,
  sheetScaleFactor: number, boardScale: number, reduced: boolean, stabilize: boolean) {
  const length = distance(motion.start, p)
  if (!motion.lift && length < (motion.touch ? 5 : 3)) return
  const started = !motion.lift
  const { hit } = motion
  if (!motion.direction) motion.direction = { x: (p.x - motion.start.x) / length, y: (p.y - motion.start.y) / length }
  const { x, y, width, height } = rect
  const outside = Math.hypot(Math.max(x - p.x, 0, p.x - x - width), Math.max(y - p.y, 0, p.y - y - height))
  const entering = 1 - clamp(outside / 74, 0, 1)
  const eased = entering * entering * (3 - 2 * entering)
  const sheetScale = hit.origin === 'sheet' ? hit.scale : hit.piece.sheet[2] * sheetScaleFactor
  const scale = mix(sheetScale, boardScale, eased)
  const carried = Math.max(length, distance(motion.start, motion.last))
  const peel = Math.max(motion.lift?.peel ?? 0, clamp(carried / 44, 0, 1))
  motion.pose = followTweezers(motion.pose, { x: p.x - motion.last.x, y: p.y - motion.last.y },
    motion.neutral, motion.touch, reduced)
  const liftDistance = clamp(peel * 1.5, 0, 1)
  const tip = {
    x: p.x + motion.pose.shift * liftDistance * (stabilize ? 1 - eased : 1),
    y: p.y - (motion.touch ? 29 * liftDistance : 0),
  }
  motion.last = p
  const lift = motion.lift = { piece: hit.piece, top: heldTop(tip, hit.grip, scale), scale, tip, peel: hit.origin === 'sheet' ? peel : 1,
    direction: motion.direction, touch: motion.touch, angle: motion.pose.angle }
  return { hit, started, lift }
}

export function bindInput(shell: HTMLElement, signal: AbortSignal, handlers: {
  down: (event: PointerEvent) => void; move: (event: PointerEvent) => void
  up: (event: PointerEvent) => void; cancel: (event: PointerEvent) => void; interrupt: () => void
}) {
  shell.addEventListener('pointerdown', handlers.down, { signal })
  shell.addEventListener('pointermove', handlers.move, { signal })
  shell.addEventListener('pointerup', handlers.up, { signal })
  shell.addEventListener('pointercancel', handlers.cancel, { signal })
  shell.addEventListener('lostpointercapture', handlers.cancel, { signal })
  shell.addEventListener('dragstart', event => event.preventDefault(), { signal })
  shell.addEventListener('contextmenu', event => event.preventDefault(), { signal })
  window.addEventListener('blur', handlers.interrupt, { signal })
  window.addEventListener('pagehide', handlers.interrupt, { signal })
  document.addEventListener('visibilitychange', () => { if (document.hidden) handlers.interrupt() }, { signal })
}
