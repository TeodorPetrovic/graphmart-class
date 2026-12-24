import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import type { OutboxPayload } from '../shared/types/domain'
import { int, readCypher, writeCypher } from '../server/infrastructure/neo4j/client'
import { projectPlacedOrder } from '../server/modules/sync/projections/order-placed'
import { projectProductView } from '../server/modules/sync/projections/product-viewed'
import { projectCreatedReview } from '../server/modules/sync/projections/review-created'
import { createGraphFixture } from './support/graph-fixture'

/** Real Neo4j checks for outbox relationship writes. Run with GRAPHMART_INTEGRATION_TESTS=1. */
const enabled = process.env.GRAPHMART_INTEGRATION_TESTS === '1'
const fixture = createGraphFixture('writes', 990000)
const { ids, deviceIds, cardFingerprints, addressKeys, placedOrder, viewedProduct } = fixture

interface ViewRow {
  count: number
  eventIds: string[] | null
  lastAt: string | null
}

interface PurchaseEdgeRow {
  count: number
  quantity: number
  at: string
}

interface IdentityLinkRow {
  devices: number
  cards: number
  addresses: number
}

interface ReviewEdgeRow {
  count: number
  rating: number
}

async function readView(userId: number, productId: number): Promise<ViewRow | undefined> {
  const [row] = await readCypher<ViewRow>(
    `
    MATCH (user:User {id: $userId})-[view:VIEWED]->(product:Product {id: $productId})
    RETURN view.count AS count, view.eventIds AS eventIds, toString(view.lastAt) AS lastAt
    `,
    { userId: int(userId), productId: int(productId) },
  )
  return row
}

describe.skipIf(!enabled)('Neo4j outbox relationship writes', () => {
  beforeAll(fixture.prepareGraph)
  beforeEach(fixture.seedBaseGraph)
  afterAll(fixture.finishGraph)

  test('product view increments once even on a rebuilt relationship without event ids', async () => {
    await writeCypher(
      `
      MATCH (viewer:User {id: $viewer}), (product:Product {id: $product})
      CREATE (viewer)-[:VIEWED {count: 5, lastAt: datetime('2024-01-01T00:00:00Z')}]->(product)
      `,
      { viewer: int(ids.viewer), product: int(ids.product) },
    )
    const payload = viewedProduct(ids.viewer, '2026-01-01T00:00:00.000Z')
    await projectProductView(payload, 'event-1')
    let row = await readView(ids.viewer, ids.product)
    expect(row?.count).toBe(6)
    expect(row?.eventIds).toEqual(['event-1'])
    expect(row?.lastAt?.startsWith('2026-01-01T00:00:00')).toBe(true)

    await projectProductView(payload, 'event-1')
    row = await readView(ids.viewer, ids.product)
    expect(row?.count).toBe(6)
    expect(row?.eventIds).toEqual(['event-1'])

    await projectProductView(viewedProduct(ids.viewer, '2025-01-01T00:00:00.000Z'), 'event-2')
    row = await readView(ids.viewer, ids.product)
    expect(row?.count).toBe(7)
    expect(row?.eventIds).toEqual(['event-1', 'event-2'])
    expect(row?.lastAt?.startsWith('2026-01-01T00:00:00')).toBe(true)
  })

  test('placed order projects purchase and identity links once when redelivered', async () => {
    const withCard = placedOrder(ids.order, ids.viewer, cardFingerprints[0]!)
    await projectPlacedOrder(withCard)
    await projectPlacedOrder(withCard)

    const [purchase] = await readCypher<PurchaseEdgeRow>(
      `
      MATCH (user:User {id: $userId})-[purchase:PURCHASED {orderId: $orderId}]->(product:Product {id: $productId})
      RETURN count(purchase) AS count, head(collect(purchase.quantity)) AS quantity,
             head(collect(toString(purchase.at))) AS at
      `,
      { userId: int(ids.viewer), orderId: int(ids.order), productId: int(ids.product) },
    )
    expect(purchase?.count).toBe(1)
    expect(purchase?.quantity).toBe(2)
    expect(purchase?.at.startsWith('2026-01-01T00:00:00')).toBe(true)

    const [links] = await readCypher<IdentityLinkRow>(
      `
      MATCH (user:User {id: $userId})
      RETURN COUNT { (user)-[:USED_DEVICE]->(:Device {id: $deviceId}) } AS devices,
             COUNT { (user)-[:PAID_WITH]->(:Card {fingerprint: $cardFingerprint}) } AS cards,
             COUNT { (user)-[:SHIPS_TO]->(:Address {key: $addressKey}) } AS addresses
      `,
      {
        userId: int(ids.viewer),
        deviceId: deviceIds[0]!,
        cardFingerprint: cardFingerprints[0]!,
        addressKey: addressKeys[0]!,
      },
    )
    expect(links).toEqual({ devices: 1, cards: 1, addresses: 1 })

    const withoutCard = placedOrder(ids.orderWithoutCard, ids.second, null)
    await projectPlacedOrder(withoutCard)
    await projectPlacedOrder(withoutCard)
    const [secondLinks] = await readCypher<IdentityLinkRow>(
      `
      MATCH (user:User {id: $userId})
      RETURN COUNT { (user)-[:USED_DEVICE]->(:Device {id: $deviceId}) } AS devices,
             COUNT { (user)-[:PAID_WITH]->(:Card) } AS cards,
             COUNT { (user)-[:SHIPS_TO]->(:Address {key: $addressKey}) } AS addresses
      `,
      { userId: int(ids.second), deviceId: deviceIds[1]!, addressKey: addressKeys[1]! },
    )
    expect(secondLinks).toEqual({ devices: 1, cards: 0, addresses: 1 })
  })

  test('review projection keeps one relationship per review', async () => {
    const first: Extract<OutboxPayload, { type: 'review.created' }> = {
      type: 'review.created',
      review: {
        id: ids.review,
        userId: ids.viewer,
        productId: ids.product,
        rating: 4,
        at: '2026-01-01T00:00:00.000Z',
      },
    }
    await projectCreatedReview(first)
    await projectCreatedReview({ ...first, review: { ...first.review, rating: 5 } })

    const [row] = await readCypher<ReviewEdgeRow>(
      `
      MATCH (:User {id: $userId})-[rating:RATED {reviewId: $reviewId}]->(:Product {id: $productId})
      RETURN count(rating) AS count, head(collect(rating.rating)) AS rating
      `,
      { userId: int(ids.viewer), productId: int(ids.product), reviewId: int(ids.review) },
    )
    expect(row).toEqual({ count: 1, rating: 5 })
  })
})
