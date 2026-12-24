import type { SyncEventView } from '../types/api'

export type ProjectionState =
  { state: 'waiting' } | { state: 'copied'; processedAt: string } | { state: 'failed'; error: string }

/**
 * The projector stores processedAt on the final failed attempt as well as on success,
 * so the error must win or the confirmation would claim the graph copy succeeded.
 */
export function projectionState(event: SyncEventView | undefined): ProjectionState {
  if (!event?.processedAt) return { state: 'waiting' }
  if (event.error) return { state: 'failed', error: event.error }
  return { state: 'copied', processedAt: event.processedAt }
}

/** Terminal events stop the cart's status polling. */
export function projectionIsTerminal(event: SyncEventView | undefined): boolean {
  return projectionState(event).state !== 'waiting'
}
