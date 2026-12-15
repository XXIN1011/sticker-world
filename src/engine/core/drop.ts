import { snap, type Action, type Piece, type Point, type Transform } from './rules'

type Result = {
  kind: 'place' | 'return' | 'outside' | 'rest' | 'blocked'
  action?: Action
  rest?: { piece: Piece; at: Point }
  prerequisite?: string
}

export function resolveDrop(piece: Piece, fromBoard: boolean, at: Point | undefined, onSheet: boolean,
  board: Transform, touch: boolean, placed: ReadonlySet<string>): Result {
  const remove: Action | undefined = fromBoard ? { kind: 'remove', id: piece.id } : undefined
  if (!at) return onSheet ? { kind: 'return', action: remove } : { kind: 'outside' }
  const result = snap(piece, at, board, touch, placed)
  if (result.kind === 'place') return { kind: 'place', action: fromBoard ? undefined : { kind: 'place', id: piece.id } }
  return { ...result, action: remove, rest: { piece, at } }
}
