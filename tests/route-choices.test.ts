import { describe, expect, test } from 'bun:test'
import type { RouteResult } from '../shared/types/api'
import { legsLabel, routeChoices } from '../shared/utils/routes'

const stop = (id: number) => ({ id, name: `Warehouse ${id}`, city: `City ${id}` })
const path = (ids: number[], distanceKm: number, durationMin: number): RouteResult => ({
  stops: ids.map(stop),
  distanceKm,
  durationMin,
  hops: ids.length - 1,
})

describe('delivery route choices', () => {
  const fastest = path([1, 2, 3, 4, 9], 2380, 2040)
  const direct = path([1, 2, 5, 9], 2600, 2300)

  test('each goal shows the answer to its own query', () => {
    const rows = routeChoices({ duration: fastest, distance: fastest, hops: direct })
    expect(rows.map((row) => [row.goal, row.hops])).toEqual([
      ['Fastest', 4],
      ['Shortest', 4],
      ['Fewest stops', 3],
    ])
  })

  test('a goal with no route is left out', () => {
    expect(routeChoices({ duration: fastest, hops: null }).map((row) => row.goal)).toEqual(['Fastest'])
  })

  test('one leg is singular', () => {
    expect([legsLabel(1), legsLabel(3)]).toEqual(['1 leg', '3 legs'])
  })
})
