import { clamp, mix, type Point } from '../core/rules'

export type TweezerPose = { angle: number; shift: number }

export function followTweezers(
  previous: TweezerPose, movement: Point, neutral: number, touch: boolean, reduced: boolean,
): TweezerPose {
  if (reduced) return { angle: neutral, shift: 0 }
  if (Math.hypot(movement.x, movement.y) < .4) return previous
  const across = clamp(movement.x / 16, -1, 1)
  const vertical = clamp(movement.y / 23, -1, 1)
  const tilt = clamp(neutral + across * .65 - vertical * neutral * .33, -.96, .96)
  return {
    angle: mix(previous.angle, tilt, .38),
    shift: touch ? mix(previous.shift, -across * 7, .34) : 0,
  }
}
