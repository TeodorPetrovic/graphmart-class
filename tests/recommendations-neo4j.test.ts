import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { int, closeNeo4j, writeCypher } from '../server/infrastructure/neo4j/client'
import { closeMongo, mongoDb } from '../server/infrastructure/mongo/client'
import { recommend } from '../server/modules/recommendations/service'

/** Real Neo4j and MongoDB check for the collaborative similarity denominator. */
const enabled = process.env.GRAPHMART_INTEGRATION_TESTS === '1'

const IDS = {
  me: 993001,
  repeatPeer: 993002,
  otherPeer: 993003,
  shared1: 993101,
  shared2: 993102,
  shared3: 993103,
  repeatCandidate: 993104,
  otherCandidate: 993105,
}
const userIds = [IDS.me, IDS.repeatPeer, IDS.otherPeer]
const productIds = [IDS.shared1, IDS.shared2, IDS.shared3, IDS.repeatCandidate, IDS.otherCandidate]

async function cleanup(): Promise<void> {
  await writeCypher(
    `
    MATCH (node)
    WHERE (node:User AND node.id IN $userIds)
       OR (node:Product AND node.id IN $productIds)
    DETACH DELETE node
    `,
    { userIds: userIds.map(int), productIds: productIds.map(int) },
  )
  await mongoDb()
    .collection('products')
    .deleteMany({ _id: { $in: productIds } })
}

describe.skipIf(!enabled)('collaborative recommendations', () => {
  beforeAll(cleanup)

  beforeEach(async () => {
    await cleanup()
    await writeCypher(
      `
      CREATE (me:User {id: $me, name: 'Test Me', city: 'Test City', tier: 'bronze'})
      CREATE (repeatPeer:User {id: $repeatPeer, name: 'Repeat Peer', city: 'Test City', tier: 'bronze'})
      CREATE (otherPeer:User {id: $otherPeer, name: 'Other Peer', city: 'Test City', tier: 'bronze'})
      CREATE (shared1:Product {id: $shared1, name: 'Shared One', priceCents: 100, brand: 'Test'})
      CREATE (shared2:Product {id: $shared2, name: 'Shared Two', priceCents: 100, brand: 'Test'})
      CREATE (shared3:Product {id: $shared3, name: 'Shared Three', priceCents: 100, brand: 'Test'})
      CREATE (repeatCandidate:Product {id: $repeatCandidate, name: 'Repeat Candidate', priceCents: 100, brand: 'Test'})
      CREATE (otherCandidate:Product {id: $otherCandidate, name: 'Other Candidate', priceCents: 100, brand: 'Test'})
      CREATE (me)-[:PURCHASED {orderId: $o1}]->(shared1)
      CREATE (me)-[:PURCHASED {orderId: $o2}]->(shared2)
      CREATE (me)-[:PURCHASED {orderId: $o3}]->(shared3)
      CREATE (repeatPeer)-[:PURCHASED {orderId: $o4}]->(shared1)
      CREATE (repeatPeer)-[:PURCHASED {orderId: $o5}]->(shared1)
      CREATE (repeatPeer)-[:PURCHASED {orderId: $o6}]->(shared2)
      CREATE (repeatPeer)-[:PURCHASED {orderId: $o7}]->(shared3)
      CREATE (repeatPeer)-[:PURCHASED {orderId: $o8}]->(repeatCandidate)
      CREATE (otherPeer)-[:PURCHASED {orderId: $o9}]->(shared1)
      CREATE (otherPeer)-[:PURCHASED {orderId: $o10}]->(shared2)
      CREATE (otherPeer)-[:PURCHASED {orderId: $o11}]->(otherCandidate)
      `,
      {
        me: int(IDS.me),
        repeatPeer: int(IDS.repeatPeer),
        otherPeer: int(IDS.otherPeer),
        shared1: int(IDS.shared1),
        shared2: int(IDS.shared2),
        shared3: int(IDS.shared3),
        repeatCandidate: int(IDS.repeatCandidate),
        otherCandidate: int(IDS.otherCandidate),
        o1: int(1),
        o2: int(2),
        o3: int(3),
        o4: int(4),
        o5: int(5),
        o6: int(6),
        o7: int(7),
        o8: int(8),
        o9: int(9),
        o10: int(10),
        o11: int(11),
      },
    )
    await mongoDb()
      .collection('products')
      .insertMany([
        {
          _id: IDS.repeatCandidate,
          name: 'Repeat Candidate',
          brand: 'Test',
          categoryId: 1,
          priceCents: 100,
          stock: 1,
          ratingSummary: { avg: 0, count: 0, sum: 0 },
        },
        {
          _id: IDS.otherCandidate,
          name: 'Other Candidate',
          brand: 'Test',
          categoryId: 1,
          priceCents: 100,
          stock: 1,
          ratingSummary: { avg: 0, count: 0, sum: 0 },
        },
      ])
  })

  afterAll(async () => {
    await cleanup()
    await closeNeo4j()
    await closeMongo()
  })

  test('two orders for the same product count as one peer product in similarity', async () => {
    const result = await recommend(IDS.me, 'collaborative', 5)
    const scores = new Map(result.items.map((item) => [item.product.id, item.score]))

    // The repeat peer shares 3 of 3 owned products and owns 1 candidate product: 3 / 4.
    // Counting the repeat purchase edge would give 3 / 5 and push this score down to 0.6.
    expect(scores.get(IDS.repeatCandidate)).toBe(0.75)
    expect(scores.get(IDS.otherCandidate)).toBe(0.5)
  })
})
