<script setup lang="ts">
import type { CheckoutPreviewResponse, CreateOrderResponse, OrderView, SyncStatusResponse } from '#shared/types/api'
import { formatPrice } from '#shared/utils/demo'
import { projectionIsTerminal, projectionState } from '#shared/utils/projection-status'
import { apiErrorMessage } from '~/composables/useApiError'
import { useActiveUser } from '~/composables/useActiveUser'
import { useCart } from '~/composables/useCart'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'

const PAYMENTS = [
  { label: 'Card', value: 'card' },
  { label: 'PayPal', value: 'paypal' },
  { label: 'Cash on delivery', value: 'cash_on_delivery' },
]
const TRUST = {
  clear: { variant: 'default' as const, title: 'No shared payment or device details found' },
  review: { variant: 'warning' as const, title: 'One detail is shared with another account' },
  high: { variant: 'destructive' as const, title: 'Several accounts share these details' },
}

const cart = useCart()
const userId = useActiveUser()
const queryClient = useQueryClient()

const step = ref<'cart' | 'check' | 'done'>('cart')
const paymentMethod = ref<'card' | 'paypal' | 'cash_on_delivery'>('card')
const ownCard = (id: number) => `demo-card-${id.toString().padStart(4, '0')}`
const suspicious = ref(false)
const cardFingerprint = ref(ownCard(userId.value))
const deviceId = ref(`web-device-${userId.value}`)
const preview = ref<CheckoutPreviewResponse>()
const order = ref<OrderView>()
const orderTrace = ref<CreateOrderResponse['trace']>()
const eventId = ref<string | null>(null)

watch([userId, suspicious], ([id, enabled]) => {
  cardFingerprint.value = enabled ? 'card-ring-shared' : ownCard(id)
  deviceId.value = enabled ? 'device-ring-01' : `web-device-${id}`
})

const cartLines = computed(() => cart.lines.value)
const cartTotal = computed(() => cart.totalCents.value)
const unavailable = computed(() =>
  (preview.value?.items ?? []).filter((item) => !item.available).map((item) => productName(item.product.name)),
)

const checkoutBody = () => ({
  userId: userId.value,
  items: cartLines.value.map(({ productId, quantity }) => ({ productId, quantity })),
  cardFingerprint: paymentMethod.value === 'card' ? cardFingerprint.value : null,
  deviceId: deviceId.value,
})

const previewMutation = useMutation({
  mutationFn: () =>
    $fetch<CheckoutPreviewResponse>('/api/checkout/preview', {
      method: 'POST',
      body: checkoutBody(),
    }),
  onSuccess: (data) => {
    preview.value = data
    step.value = 'check'
  },
})

const orderMutation = useMutation({
  mutationFn: () =>
    $fetch<CreateOrderResponse>('/api/orders', {
      method: 'POST',
      body: { ...checkoutBody(), paymentMethod: paymentMethod.value },
    }),
  onSuccess: async (result) => {
    order.value = result.order
    orderTrace.value = result.trace
    eventId.value = result.eventId
    cart.clear()
    step.value = 'done'
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['orders'] }),
      queryClient.invalidateQueries({ queryKey: ['products'] }),
      queryClient.invalidateQueries({ queryKey: ['recommendations'] }),
    ])
  },
})

const previewError = computed(() => {
  if (!previewMutation.isError.value) return ''
  return apiErrorMessage(previewMutation.error.value, 'Could not check the order.')
})
const orderError = computed(() => {
  if (!orderMutation.isError.value) return ''
  return apiErrorMessage(orderMutation.error.value, 'Could not place the order. Check the stock and try again.')
})
const trust = computed(() => TRUST[preview.value?.trust.level ?? 'clear'])

const syncQuery = useQuery(() => ({
  queryKey: ['sync-status', eventId.value],
  queryFn: () => $fetch<SyncStatusResponse>('/api/sync/status'),
  enabled: step.value === 'done' && !!eventId.value,
  refetchInterval: (query) => {
    if (!eventId.value) return false
    const status = query.state.data as SyncStatusResponse | undefined
    const match = status?.recent.find((item) => item.id === eventId.value)
    if (projectionIsTerminal(match)) return false
    return query.state.dataUpdateCount >= 20 ? false : 1000
  },
}))

const syncEvent = computed(() => {
  if (!eventId.value) return undefined
  return syncQuery.data.value?.recent.find((item) => item.id === eventId.value)
})
const projection = computed(() => projectionState(syncEvent.value))
const copiedAt = computed(() => {
  const value = projection.value
  return value.state === 'copied' ? value.processedAt : null
})
const projectionFailure = computed(() => {
  const value = projection.value
  return value.state === 'failed' ? value.error : null
})

function updateQuantity(productId: number, raw: string | number) {
  const quantity = Number(raw)
  if (!Number.isFinite(quantity)) return
  cart.setQuantity(productId, Math.max(0, Math.min(99, Math.trunc(quantity))))
}
function startAnother() {
  order.value = undefined
  eventId.value = null
  preview.value = undefined
  previewMutation.reset()
  orderMutation.reset()
  step.value = 'cart'
}
</script>

<template>
  <div class="space-y-5">
    <ShopPageHeader
      title="Cart"
      :crumbs="[{ label: 'Cart' }]"
      :note="cart.count.value ? `${cart.count.value} ${cart.count.value === 1 ? 'item' : 'items'}` : undefined"
    />
    <div
      v-if="step === 'cart'"
      class="grid items-start gap-5"
      :class="cartLines.length ? 'lg:grid-cols-[minmax(0,1fr)_22rem]' : ''"
    >
      <section aria-label="Items in your cart">
        <template v-if="cartLines.length">
          <ul class="divide-y divide-line rounded-md border border-line bg-surface px-3 sm:px-4">
            <li
              v-for="line in cartLines"
              :key="line.productId"
              class="grid grid-cols-[4rem_minmax(0,1fr)] gap-x-3 gap-y-2 py-3 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:items-center"
            >
              <ShopProductImage :product-id="line.productId" :category-id="line.categoryId" />
              <div class="min-w-0">
                <NuxtLink
                  :to="`/products/${line.productId}`"
                  class="gm-focus rounded-sm text-sm font-semibold text-ink hover:text-accent"
                >
                  {{ productName(line.name) }}
                </NuxtLink>
                <p class="text-xs text-ink-muted">{{ formatPrice(line.priceCents) }} each</p>
              </div>
              <div class="col-span-2 flex flex-wrap items-center justify-end gap-2 sm:col-span-1">
                <div class="flex items-center gap-1">
                  <UiButton
                    size="icon"
                    variant="outline"
                    :aria-label="`Decrease quantity of ${productName(line.name)}`"
                    :disabled="line.quantity <= 1"
                    @click="updateQuantity(line.productId, line.quantity - 1)"
                  >
                    −
                  </UiButton>
                  <UiInput
                    type="number"
                    min="0"
                    max="99"
                    inputmode="numeric"
                    :model-value="line.quantity"
                    :aria-label="`Quantity of ${productName(line.name)}`"
                    class="w-16 text-center"
                    @update:model-value="updateQuantity(line.productId, $event)"
                  />
                  <UiButton
                    size="icon"
                    variant="outline"
                    :aria-label="`Increase quantity of ${productName(line.name)}`"
                    @click="updateQuantity(line.productId, line.quantity + 1)"
                  >
                    +
                  </UiButton>
                </div>
                <span class="min-w-24 text-right text-sm font-bold tabular-nums">
                  {{ formatPrice(line.priceCents * line.quantity) }}
                </span>
                <UiButton
                  size="sm"
                  variant="ghost"
                  :aria-label="`Remove ${productName(line.name)} from cart`"
                  @click="updateQuantity(line.productId, 0)"
                >
                  Remove
                </UiButton>
              </div>
            </li>
          </ul>
        </template>
        <UiEmpty
          v-else
          title="Your cart is empty"
          description="Add a product from the catalog to try the checkout flow."
        >
          <UiButton to="/catalog">Browse products</UiButton>
        </UiEmpty>
      </section>

      <section v-if="cartLines.length" class="rounded-md border border-line bg-surface p-4" aria-label="Order summary">
        <div class="space-y-4">
          <div class="flex items-baseline justify-between gap-4">
            <h2 class="text-base font-semibold">Total</h2>
            <span class="text-2xl font-bold tabular-nums">{{ formatPrice(cartTotal) }}</span>
          </div>
          <UiField label="Method" for="payment-method">
            <UiSelect id="payment-method" v-model="paymentMethod" :items="PAYMENTS" />
          </UiField>
          <UiField v-if="paymentMethod === 'card'" label="Card fingerprint" for="card-fingerprint">
            <UiInput id="card-fingerprint" v-model="cardFingerprint" />
          </UiField>
          <UiField label="Device" for="device-id">
            <UiInput id="device-id" v-model="deviceId" />
          </UiField>
          <label for="suspicious-checkout" class="flex cursor-pointer items-start gap-2 text-sm text-ink">
            <UiCheckbox id="suspicious-checkout" v-model="suspicious" />
            <span>Demo: use a card and device from a fraud ring</span>
          </label>
          <UiAlert v-if="previewError" variant="destructive" title="Could not check the order">
            {{ previewError }}
          </UiAlert>
          <UiButton
            class="w-full"
            :loading="previewMutation.isPending.value"
            :disabled="previewMutation.isPending.value || !cartLines.length"
            @click="previewMutation.mutate()"
          >
            Check order
          </UiButton>
          <p class="text-xs text-ink-muted">
            This checks stock, delivery routes and shared payment details before the order is saved.
          </p>
        </div>
      </section>
    </div>

    <template v-else-if="step === 'check' && preview">
      <PageSection title="Account check">
        <template #aside>
          <InsightFeatureInsight feature="trust" :trace="preview.trace" />
        </template>
        <UiAlert :variant="trust.variant" :title="trust.title">
          <p>Risk score {{ preview.trust.score }}.</p>
          <ul v-if="preview.trust.signals.length" class="mt-2 list-disc space-y-1 pl-5">
            <li v-for="signal in preview.trust.signals" :key="signal.label">{{ signal.label }}: {{ signal.detail }}</li>
          </ul>
          <ul v-if="preview.trust.linkedAccounts.length" class="mt-3 space-y-1 border-t border-current/20 pt-2">
            <li v-for="account in preview.trust.linkedAccounts" :key="account.id">
              {{ account.name }} shares {{ account.via.join(' and ') }}
            </li>
          </ul>
        </UiAlert>
      </PageSection>

      <PageSection title="Delivery">
        <template #aside>
          <InsightFeatureInsight feature="delivery" :trace="preview.trace" />
        </template>
        <ul class="divide-y divide-line border-y border-line">
          <li
            v-for="shipment in preview.delivery.shipments"
            :key="shipment.productId"
            class="grid gap-2 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start"
          >
            <div class="min-w-0">
              <p class="font-medium text-ink">{{ productName(shipment.productName) }}</p>
              <p class="text-ink-muted">
                {{
                  shipment.route
                    ? `Route: ${shipment.route.stops.map((stop) => stop.city).join(' → ')}`
                    : 'No warehouse can ship this item'
                }}
              </p>
            </div>
            <p v-if="shipment.route" class="text-right text-xs tabular-nums text-ink-muted">
              {{ shipment.route.durationMin }} min · {{ shipment.route.distanceKm }} km
            </p>
          </li>
        </ul>
        <p class="text-xs text-ink-muted">
          <template v-if="preview.delivery.estimatedMinutes !== null">
            Slowest shipment: {{ preview.delivery.estimatedMinutes }} minutes.
          </template>
          <template v-else>Nothing can be shipped from the current warehouses.</template>
        </p>
      </PageSection>

      <UiAlert v-if="unavailable.length" variant="destructive" title="Not enough stock">
        <p>Lower the quantity of {{ unavailable.join(', ') }} in your cart, then check the order again.</p>
      </UiAlert>

      <PageSection title="Place the order">
        <template #aside>
          <InsightFeatureInsight feature="checkout" :trace="preview.trace" />
        </template>
        <div class="space-y-4">
          <p class="text-xl font-semibold tabular-nums text-ink">{{ formatPrice(preview.totalCents) }}</p>
          <UiAlert v-if="orderError" variant="destructive" title="Could not place the order">
            {{ orderError }}
          </UiAlert>
          <div class="flex flex-wrap gap-2">
            <UiButton
              :loading="orderMutation.isPending.value"
              :disabled="orderMutation.isPending.value || unavailable.length > 0"
              @click="orderMutation.mutate()"
            >
              Place order
            </UiButton>
            <UiButton variant="outline" @click="step = 'cart'">Back to cart</UiButton>
          </div>
        </div>
      </PageSection>
    </template>

    <PageSection v-else-if="step === 'done' && order" :title="`Order #${order.id} placed`">
      <template #aside>
        <InsightFeatureInsight feature="checkout" :trace="orderTrace" />
      </template>
      <div class="space-y-4">
        <p class="text-xl font-semibold tabular-nums text-ink">{{ formatPrice(order.totalCents) }}</p>
        <ul class="divide-y divide-line border-y border-line text-sm">
          <li v-for="item in order.items" :key="item.productId" class="flex justify-between gap-4 py-2">
            <span>{{ item.quantity }} × {{ productName(item.name) }}</span>
            <span class="tabular-nums text-ink-muted">{{ formatPrice(item.unitPriceCents * item.quantity) }}</span>
          </li>
        </ul>
        <ul class="space-y-1.5 text-sm text-ink-muted">
          <li>Saved in MongoDB, stock updated.</li>
          <li v-if="copiedAt" role="status" aria-live="polite">
            Copied to Neo4j at {{ formatTimestamp(copiedAt) }}. Recommendations now include it.
          </li>
          <li v-else-if="!projectionFailure" role="status" aria-live="polite">
            <template v-if="syncQuery.isError.value">
              Could not check Neo4j sync status right now. The order is saved in MongoDB.
            </template>
            <template v-else>Waiting to be copied to Neo4j.</template>
          </li>
        </ul>
        <UiAlert v-if="projectionFailure" variant="destructive" title="Order not copied to Neo4j">
          <p>{{ projectionFailure }}</p>
          <p class="mt-1">The order is saved in MongoDB. An admin can check the graph sync status.</p>
        </UiAlert>
        <div class="flex flex-wrap gap-2">
          <UiButton to="/orders">View orders</UiButton>
          <UiButton to="/catalog" variant="outline">Continue shopping</UiButton>
          <UiButton variant="ghost" @click="startAnother">Start another cart</UiButton>
        </div>
      </div>
    </PageSection>
  </div>
</template>
