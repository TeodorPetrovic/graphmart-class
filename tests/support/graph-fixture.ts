import type { OutboxPayload } from '../../shared/types/domain'
import { addressKey } from '../../shared/utils/address'
import { closeNeo4j, int, writeCypher } from '../../server/infrastructure/neo4j/client'
import { ensureNeo4jSchema } from '../../server/infrastructure/neo4j/schema'

export interface GraphIds {
  viewer: number
  followee: number
  second: number
  outsider: number
  product: number
  order: number
  orderWithoutCard: number
  review: number
}

export interface GraphFixture {
  ids: GraphIds
  deviceIds: string[]
  cardFingerprints: string[]
  addressKeys: string[]
  cleanupGraph: () => Promise<void>
  prepareGraph: () => Promise<void>
  seedBaseGraph: () => Promise<void>
  finishGraph: () => Promise<void>
  placedOrder: (
    orderId: number,
    userId: number,
    cardFingerprint: string | null,
  ) => Extract<OutboxPayload, { type: 'order.placed' }>
  viewedProduct: (userId: number, at: string) => Extract<OutboxPayload, { type: 'product.viewed' }>
}

/** Each test file gets its own ids and resource keys so parallel files cannot delete each other's data. */
export function createGraphFixture(name: string, baseId: number): GraphFixture {
  const ids: GraphIds = {
    viewer: baseId + 1,
    followee: baseId + 2,
    second: baseId + 3,
    outsider: baseId + 4,
    product: baseId + 1,
    order: baseId + 1,
    orderWithoutCard: baseId + 2,
    review: baseId + 1,
  }
  const deviceIds = [`test-device-${name}`, `test-device-${name}-2`]
  const cardFingerprints = [`test-card-${name}`]
  const addressKeys = [
    addressKey({ street: `${name} Street`, city: 'Test City', zip: '12345' }),
    addressKey({ street: `${name} Other Street`, city: 'Test City', zip: '54321' }),
  ]

  const cleanupGraph = async (): Promise<void> => {
    await writeCypher(
      `
      MATCH (node)
      WHERE (node:User AND node.id IN $userIds)
         OR (node:Product AND node.id = $productId)
         OR (node:Device AND node.id IN $deviceIds)
         OR (node:Card AND node.fingerprint IN $cardFingerprints)
         OR (node:Address AND node.key IN $addressKeys)
      DETACH DELETE node
      `,
      {
        userIds: [ids.viewer, ids.followee, ids.second, ids.outsider].map(int),
        productId: int(ids.product),
        deviceIds,
        cardFingerprints,
        addressKeys,
      },
    )
  }

  const prepareGraph = async (): Promise<void> => {
    await ensureNeo4jSchema()
    await cleanupGraph()
  }

  const seedBaseGraph = async (): Promise<void> => {
    await cleanupGraph()
    await writeCypher(
      `
      CREATE (viewer:User {id: $viewer, name: 'Test Viewer', city: 'Test City', tier: 'bronze'})
      CREATE (followee:User {id: $followee, name: 'Test Followee', city: 'Test City', tier: 'bronze'})
      CREATE (second:User {id: $second, name: 'Test Second', city: 'Test City', tier: 'bronze'})
      CREATE (outsider:User {id: $outsider, name: 'Test Outsider', city: 'Test City', tier: 'bronze'})
      CREATE (product:Product {id: $product, name: 'Test Product', priceCents: 1200, brand: 'Test Brand'})
      `,
      {
        viewer: int(ids.viewer),
        followee: int(ids.followee),
        second: int(ids.second),
        outsider: int(ids.outsider),
        product: int(ids.product),
      },
    )
  }

  const finishGraph = async (): Promise<void> => {
    await cleanupGraph()
    await closeNeo4j()
  }

  const placedOrder = (
    orderId: number,
    userId: number,
    cardFingerprint: string | null,
  ): Extract<OutboxPayload, { type: 'order.placed' }> => ({
    type: 'order.placed',
    order: {
      id: orderId,
      userId,
      at: '2026-01-01T00:00:00.000Z',
      items: [{ productId: ids.product, quantity: 2 }],
      deviceId: cardFingerprint ? deviceIds[0]! : deviceIds[1]!,
      cardFingerprint,
      addressKey: cardFingerprint ? addressKeys[0]! : addressKeys[1]!,
    },
  })

  const viewedProduct = (userId: number, at: string): Extract<OutboxPayload, { type: 'product.viewed' }> => ({
    type: 'product.viewed',
    view: { userId, productId: ids.product, at },
  })

  return {
    ids,
    deviceIds,
    cardFingerprints,
    addressKeys,
    cleanupGraph,
    prepareGraph,
    seedBaseGraph,
    finishGraph,
    placedOrder,
    viewedProduct,
  }
}
