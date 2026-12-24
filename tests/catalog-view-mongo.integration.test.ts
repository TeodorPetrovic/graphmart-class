import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { closeMongo, collections } from '../server/infrastructure/mongo/client'
import { Tracer } from '../server/infrastructure/trace'
import { recordProductView } from '../server/modules/catalog/catalog.repository'

/** Real MongoDB check for the user validation added around `recordProductView`. */
const enabled = process.env.GRAPHMART_INTEGRATION_TESTS === '1'

const TEST_USER_ID = 990001
const UNKNOWN_USER_ID = 997001
const TEST_PRODUCT_ID = 990002
const TEST_EMAIL = 'graphmart-view-test@example.test'

async function cleanup(): Promise<void> {
  const db = collections()
  await db.productViews.deleteMany({ 'meta.userId': TEST_USER_ID, 'meta.productId': TEST_PRODUCT_ID })
  const events = (await db.outbox.find({ type: 'product.viewed' }).toArray()).filter(
    (event) =>
      event.event.type === 'product.viewed' &&
      (event.event.view.userId === TEST_USER_ID || event.event.view.userId === UNKNOWN_USER_ID),
  )
  if (events.length) await db.outbox.deleteMany({ _id: { $in: events.map((event) => event._id) } })
  await db.users.deleteMany({ _id: { $in: [TEST_USER_ID, UNKNOWN_USER_ID] } })
}

describe.skipIf(!enabled)('product view recording', () => {
  beforeAll(cleanup)

  afterAll(async () => {
    await cleanup()
    await closeMongo()
  })

  test('unknown users are rejected before writing a view or outbox event', async () => {
    const tracer = new Tracer()
    const recorded = await recordProductView(UNKNOWN_USER_ID, TEST_PRODUCT_ID, tracer)
    expect(recorded).toBe(false)

    const db = collections()
    expect(
      await db.productViews.countDocuments({ 'meta.userId': UNKNOWN_USER_ID, 'meta.productId': TEST_PRODUCT_ID }),
    ).toBe(0)
    const events = await db.outbox.find({ type: 'product.viewed' }).toArray()
    expect(
      events.some((event) => event.event.type === 'product.viewed' && event.event.view.userId === UNKNOWN_USER_ID),
    ).toBe(false)
  })

  test('an existing user gets one view event and one outbox event', async () => {
    const db = collections()
    await db.users.insertOne({
      _id: TEST_USER_ID,
      name: 'Test View User',
      email: TEST_EMAIL,
      city: 'Test City',
      country: 'RS',
      tier: 'bronze',
      createdAt: new Date(),
      interests: [],
      addresses: [],
      referredById: null,
    })

    const tracer = new Tracer()
    expect(await recordProductView(TEST_USER_ID, TEST_PRODUCT_ID, tracer)).toBe(true)

    const views = await db.productViews
      .find({ 'meta.userId': TEST_USER_ID, 'meta.productId': TEST_PRODUCT_ID })
      .toArray()
    expect(views).toHaveLength(1)
    expect(tracer.entries.map((entry) => entry.operation)).toEqual(
      expect.arrayContaining(['Check view user', 'Record product view', 'Write view outbox event']),
    )

    const events = (await db.outbox.find({ type: 'product.viewed' }).toArray()).filter(
      (event) => event.event.type === 'product.viewed' && event.event.view.userId === TEST_USER_ID,
    )
    expect(events).toHaveLength(1)
    expect(events[0]?.event.type).toBe('product.viewed')
  })
})
