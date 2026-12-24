import type { RouteMetric, RouteResult } from '../types/api'

export const ROUTE_GOALS: { metric: RouteMetric; goal: string }[] = [
  { metric: 'duration', goal: 'Fastest' },
  { metric: 'distance', goal: 'Shortest' },
  { metric: 'hops', goal: 'Fewest stops' },
]

/**
 * One row per goal. Each must come from the server's answer for that goal: the server returns only
 * its four best routes, so the fewest-stops route need not be among the four fastest ones.
 */
export function routeChoices(best: Partial<Record<RouteMetric, RouteResult | null>>) {
  return ROUTE_GOALS.flatMap(({ metric, goal }) => {
    const route = best[metric]
    return route ? [{ metric, goal, ...route }] : []
  })
}

export const legsLabel = (legs: number) => `${legs} ${legs === 1 ? 'leg' : 'legs'}`
