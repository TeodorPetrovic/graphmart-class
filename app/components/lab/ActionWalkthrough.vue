<script setup lang="ts">
interface WalkthroughAction {
  id: string
  title: string
  place: { label: string; to: string }
  request: string
  steps: string[]
  cypher: string
  changes: string
  check: string
  source: string
}

const ACTIONS: WalkthroughAction[] = [
  {
    id: 'follow',
    title: 'Follow someone',
    place: { label: 'People → Suggestions → Follow', to: '/social' },
    request: 'POST /api/social/follow { followerId, followeeId }',
    steps: [
      'The Follow button sends the active shopper as followerId and the chosen account as followeeId.',
      'The server rejects following yourself, then runs the Cypher below in Neo4j. FOLLOWS is owned by Neo4j, so MongoDB has no copy to sync.',
    ],
    cypher: `
// MERGE makes following idempotent while preserving the original relationship timestamp.
OPTIONAL MATCH (follower:User {id:$followerId})
OPTIONAL MATCH (followee:User {id:$followeeId})
WITH follower, followee
FOREACH (_ IN CASE WHEN follower IS NOT NULL AND followee IS NOT NULL THEN [1] ELSE [] END |
  MERGE (follower)-[relationship:FOLLOWS]->(followee)
  ON CREATE SET relationship.since = datetime())
RETURN follower IS NOT NULL AS followerExists, followee IS NOT NULL AS followeeExists`,
    changes:
      'One FOLLOWS relationship from the follower to the followee, with a since timestamp. Pressing Follow again keeps the same relationship and its original timestamp.',
    check:
      'People → Network redraws with the new person and the larger counts at each depth. Follow suggestions drop the person you now follow. Sync does not list this action because FOLLOWS lives only in Neo4j.',
    source: 'server/modules/social/service.ts',
  },
  {
    id: 'view',
    title: 'Open a product',
    place: { label: 'Product 1 as the active shopper', to: '/products/1' },
    request: 'GET /api/catalog/products/:id?userId=:userId',
    steps: [
      'The product page requests the product with the active shopper id in the query string.',
      'MongoDB inserts a product_views event and an outbox event. The page renders from the product and review documents straight away.',
      'The projector reads the outbox event and runs the Cypher below in Neo4j. Sync shows the product.viewed event until it is copied.',
    ],
    cypher: `
MATCH (user:User {id: $userId})
MATCH (product:Product {id: $productId})
MERGE (user)-[view:VIEWED]->(product)
ON CREATE SET view.count = 0
// Rebuilt relationships predate event ids; start with an empty list so their next view is not lost.
SET view.eventIds = coalesce(view.eventIds, [])
WITH view, datetime($at) AS viewedAt
// Outbox delivery is at least once; the event id makes each increment idempotent.
WHERE NOT $eventId IN view.eventIds
SET view.count = coalesce(view.count, 0) + 1,
    view.lastAt = CASE WHEN view.lastAt IS NULL OR view.lastAt < viewedAt THEN viewedAt ELSE view.lastAt END,
    view.eventIds = view.eventIds + $eventId`,
    changes:
      'One VIEWED relationship from the shopper to the product. count goes up by one, lastAt keeps the newest view time, and eventIds stops a retried outbox event from counting twice.',
    check:
      'Sync lists the product.viewed event and its copied time. In a Neo4j query window, MATCH (:User {id: 7})-[v:VIEWED]->(:Product {id: 1}) RETURN v shows the count.',
    source: 'server/modules/catalog/catalog.repository.ts and server/modules/sync/projections/product-viewed.ts',
  },
  {
    id: 'order',
    title: 'Place an order',
    place: { label: 'Cart → Check order → Place order', to: '/cart' },
    request: 'POST /api/orders { userId, items, paymentMethod, cardFingerprint?, deviceId }',
    steps: [
      'The Cart page sends the active shopper, the cart items, the payment method, a card fingerprint and a device id.',
      'MongoDB reserves stock and saves the order document, which keeps its own copy of each item name and price, together with an order.placed outbox event. On a replica set this is one transaction. On a single server the app reverses the steps it already saved if a later one fails.',
      'The projector reads the outbox event and runs the Cypher below in Neo4j.',
    ],
    cypher: `
MATCH (user:User {id: $userId})
UNWIND $items AS item
MATCH (product:Product {id: item.productId})
MERGE (user)-[purchase:PURCHASED {orderId: $orderId}]->(product)
SET purchase.quantity = item.quantity,
    purchase.at = datetime($at)
WITH DISTINCT user
MERGE (device:Device {id: $deviceId})
MERGE (user)-[:USED_DEVICE]->(device)
WITH user
FOREACH (_ IN CASE WHEN $cardFingerprint IS NULL THEN [] ELSE [1] END |
  MERGE (card:Card {fingerprint: $cardFingerprint})
  MERGE (user)-[:PAID_WITH]->(card)
)
WITH user
MERGE (address:Address {key: $addressKey})
MERGE (user)-[:SHIPS_TO]->(address)`,
    changes:
      'One PURCHASED relationship per order line with orderId, quantity and at. The same query merges USED_DEVICE, PAID_WITH when a card is present, and SHIPS_TO relationships from the shopper.',
    check:
      'Orders lists the order from MongoDB with the price paid on that day. Sync shows the order.placed event copied. Fraud review can now link the shopper through a shared card, device or address.',
    source: 'server/modules/orders/orders.service.ts and server/modules/sync/projections/order-placed.ts',
  },
  {
    id: 'review',
    title: 'Write a review',
    place: { label: 'Product page → Write a review', to: '/products/1' },
    request: 'POST /api/catalog/products/:id/reviews { userId, rating, title, body }',
    steps: [
      'The review form sends the active shopper, the rating out of five, a title and the review text.',
      'MongoDB inserts the review and updates the product rating summary. Both writes and a review.created outbox event are saved together.',
      'The projector copies the event into Neo4j with the Cypher below.',
    ],
    cypher: `
MATCH (user:User {id: $userId})
MATCH (product:Product {id: $productId})
MERGE (user)-[rating:RATED {reviewId: $reviewId}]->(product)
SET rating.rating = $rating,
    rating.at = datetime($at)`,
    changes:
      'One RATED relationship is created for each review, keyed by reviewId, with rating and at. Writing another review adds another RATED relationship, and the latest rating is the one read for that shopper. The review title and text stay in MongoDB.',
    check:
      'The review appears in the product review list and the rating count rises from the MongoDB summary. In Neo4j, MATCH (:User {id: 7})-[r:RATED]->(:Product {id: 1}) RETURN r.rating, r.at ORDER BY r.at DESC shows the same reviews, newest first.',
    source: 'server/modules/catalog/reviews.service.ts and server/modules/sync/projections/review-created.ts',
  },
]

const selectedId = ref<string | number>(ACTIONS[0]!.id)
const choices = ACTIONS.map((action) => ({ label: action.title, value: action.id }))
const selected = computed(() => ACTIONS.find((action) => action.id === selectedId.value) ?? ACTIONS[0]!)
</script>

<template>
  <AdminCard
    title="From a click to a Cypher query"
    note="Pick an action from the shop to see the request it sends, the Cypher the server runs and the relationships it changes."
  >
    <UiField label="Action" class="max-w-md">
      <UiSelect v-model="selectedId" :items="choices" aria-label="Shop action" />
    </UiField>
    <div v-if="selected" class="space-y-4">
      <dl class="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[5rem_minmax(0,1fr)]">
        <dt class="text-ink-muted">Where</dt>
        <dd>
          <NuxtLink :to="selected.place.to" class="gm-focus rounded-sm underline">{{ selected.place.label }}</NuxtLink>
        </dd>
        <dt class="text-ink-muted">Request</dt>
        <dd class="min-w-0">
          <code class="break-words">{{ selected.request }}</code>
        </dd>
      </dl>
      <div class="space-y-1">
        <h3 class="text-sm font-semibold">What happens</h3>
        <ol class="list-inside list-decimal space-y-1 text-sm">
          <li v-for="step in selected.steps" :key="step">{{ step }}</li>
        </ol>
      </div>
      <div class="grid gap-6 lg:grid-cols-2">
        <div class="min-w-0 space-y-1">
          <h3 class="text-sm font-semibold">Cypher written by the server</h3>
          <CodeBlock :code="selected.cypher.trim()" />
          <p class="break-words text-sm text-ink-muted">
            Source: <code>{{ selected.source }}</code>
          </p>
        </div>
        <div class="space-y-4 text-sm">
          <div class="space-y-1">
            <h3 class="text-sm font-semibold">What changes in the graph</h3>
            <p>{{ selected.changes }}</p>
          </div>
          <div class="space-y-1">
            <h3 class="text-sm font-semibold">Where to check it</h3>
            <p>{{ selected.check }}</p>
          </div>
        </div>
      </div>
    </div>
  </AdminCard>
</template>
