import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { int, readCypher, writeCypher } from '../server/infrastructure/neo4j/client'
import { Tracer } from '../server/infrastructure/trace'
import { productNetwork } from '../server/modules/social-proof/service'
import { follow, network, shortestPaths, suggestions } from '../server/modules/social/service'
import { createGraphFixture } from './support/graph-fixture'

/** Real Neo4j checks for follows and connection traversals. Run with GRAPHMART_INTEGRATION_TESTS=1. */
const enabled = process.env.GRAPHMART_INTEGRATION_TESTS === '1'
const fixture = createGraphFixture('traversals', 991000)
const { ids } = fixture

interface FollowEdgeRow {
  count: number
  since: string
}

async function readFollowEdge(): Promise<FollowEdgeRow | undefined> {
  const [row] = await readCypher<FollowEdgeRow>(
    `
    MATCH (:User {id: $viewer})-[follow:FOLLOWS]->(:User {id: $followee})
    RETURN count(follow) AS count, head(collect(toString(follow.since))) AS since
    `,
    { viewer: int(ids.viewer), followee: int(ids.followee) },
  )
  return row
}

describe.skipIf(!enabled)('Neo4j follows and traversals', () => {
  beforeAll(fixture.prepareGraph)
  beforeEach(fixture.seedBaseGraph)
  afterAll(fixture.finishGraph)

  test('follow is idempotent, unfollow repeats safely, and unknown users fail', async () => {
    expect((await follow(ids.viewer, ids.followee, true)).following).toBe(true)
    const created = await readFollowEdge()
    expect(created?.count).toBe(1)

    expect((await follow(ids.viewer, ids.followee, true)).following).toBe(true)
    const repeated = await readFollowEdge()
    expect(repeated?.count).toBe(1)
    expect(repeated?.since).toBe(created?.since)

    expect((await follow(ids.viewer, ids.followee, false)).following).toBe(false)
    expect((await follow(ids.viewer, ids.followee, false)).following).toBe(false)
    expect((await readFollowEdge())?.count).toBe(0)

    await expect(follow(997001, ids.followee, true)).rejects.toThrow('Unknown user')
    await expect(follow(ids.viewer, 997001, false)).rejects.toThrow('Unknown user')
  })

  test('network, suggestions and shortest path follow one new edge', async () => {
    await follow(ids.viewer, ids.followee, true)
    await follow(ids.followee, ids.second, true)

    const beforeNetwork = await network(ids.viewer, 2, 50)
    expect(beforeNetwork.countsByDepth).toEqual([
      { depth: 1, users: 1 },
      { depth: 2, users: 1 },
    ])
    expect((await network(ids.viewer, 2, 50)).countsByDepth).toEqual(beforeNetwork.countsByDepth)

    const longerPath = await shortestPaths(ids.viewer, ids.second, 4)
    expect(longerPath.found).toBe(true)
    expect(longerPath.length).toBe(2)
    expect(longerPath.paths[0]?.map((person) => person.name)).toEqual(['Test Viewer', 'Test Followee', 'Test Second'])

    const beforeSuggestions = await suggestions(ids.viewer, 10)
    expect(beforeSuggestions.suggestions[0]).toMatchObject({
      user: { id: ids.second, name: 'Test Second' },
      mutualCount: 1,
      mutualNames: ['Test Followee'],
      distance: 2,
    })

    await follow(ids.viewer, ids.second, true)
    expect((await network(ids.viewer, 2, 50)).countsByDepth).toEqual([
      { depth: 1, users: 2 },
      { depth: 2, users: 0 },
    ])
    expect((await shortestPaths(ids.viewer, ids.second, 4)).length).toBe(1)
    const afterSuggestions = await suggestions(ids.viewer, 10)
    expect(afterSuggestions.suggestions.map((item) => item.user.id)).not.toContain(ids.second)

    const missingPath = await shortestPaths(ids.viewer, ids.outsider, 4)
    expect(missingPath.found).toBe(false)
    expect(missingPath.length).toBeNull()
  })

  test('product social proof finds each direct and two-step buyer once', async () => {
    await writeCypher(
      `
      MATCH (viewer:User {id: $viewer})
      MATCH (followee:User {id: $followee})
      MATCH (second:User {id: $second})
      MATCH (outsider:User {id: $outsider})
      MATCH (product:Product {id: $product})
      MERGE (viewer)-[:FOLLOWS]->(followee)
      MERGE (followee)-[:FOLLOWS]->(second)
      MERGE (followee)-[:PURCHASED {orderId: $order1}]->(product)
      MERGE (second)-[:PURCHASED {orderId: $order2}]->(product)
      MERGE (second)-[:PURCHASED {orderId: $repeatOrder}]->(product)
      MERGE (outsider)-[:PURCHASED {orderId: $order3}]->(product)
      MERGE (second)-[oldRating:RATED {reviewId: $review}]->(product)
      SET oldRating.rating = 4, oldRating.at = datetime('2025-01-01T00:00:00Z')
      MERGE (second)-[newRating:RATED {reviewId: $nextReview}]->(product)
      SET newRating.rating = 5, newRating.at = datetime('2026-01-01T00:00:00Z')
      `,
      {
        viewer: int(ids.viewer),
        followee: int(ids.followee),
        second: int(ids.second),
        outsider: int(ids.outsider),
        product: int(ids.product),
        order1: int(ids.order),
        order2: int(ids.orderWithoutCard),
        repeatOrder: int(ids.orderWithoutCard + 1),
        order3: int(ids.order + 10),
        review: int(ids.review),
        nextReview: int(ids.review + 1),
      },
    )

    const result = await productNetwork(ids.product, ids.viewer, new Tracer())
    expect(result.totalInNetwork).toBe(2)
    expect(
      result.buyers.map((buyer) => ({
        id: buyer.user.id,
        distance: buyer.distance,
        via: buyer.via,
        rating: buyer.rating,
      })),
    ).toEqual([
      { id: ids.followee, distance: 1, via: [], rating: null },
      { id: ids.second, distance: 2, via: ['Test Followee'], rating: 5 },
    ])
    expect(result.graph.edges.some((edge) => edge.type === 'FOLLOWS' && edge.source === `User:${ids.viewer}`)).toBe(
      true,
    )
    expect(result.graph.edges.some((edge) => edge.type === 'PURCHASED' && edge.source === `User:${ids.outsider}`)).toBe(
      false,
    )
    expect(result.trace.length).toBeGreaterThanOrEqual(2)
  })
})
