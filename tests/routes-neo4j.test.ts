import { describe, expect, test } from 'bun:test'
import { int, readCypher } from '../server/infrastructure/neo4j/client'
import { route } from '../server/modules/logistics/service'

/**
 * Reads the seeded warehouse network and changes nothing. Run with GRAPHMART_INTEGRATION_TESTS=1.
 * Neo4j's own shortestPath is the independent answer for the number of legs.
 */
const enabled = process.env.GRAPHMART_INTEGRATION_TESTS === '1'

describe.skipIf(!enabled)('Neo4j delivery routes', () => {
  test('the fewest-stops route has the fewest legs for every pair of warehouses', async () => {
    const pairs = await readCypher<{ from: number; to: number; legs: number }>(`
      MATCH (origin:Warehouse), (destination:Warehouse) WHERE origin <> destination
      MATCH path = shortestPath((origin)-[:ROUTE_TO*1..6]->(destination))
      RETURN origin.id AS from, destination.id AS to, length(path) AS legs
    `)
    expect(pairs.length).toBeGreaterThan(0)
    for (const pair of pairs) {
      const { best } = await route(int(pair.from).toNumber(), int(pair.to).toNumber(), 'hops')
      expect({ ...pair, legs: best?.hops }).toEqual(pair)
    }
  }, 60_000)
})
