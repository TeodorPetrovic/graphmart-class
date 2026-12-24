<script setup lang="ts">
import type { OrderView, UserOrdersResponse, UserProfileResponse } from '#shared/types/api'
import { formatPrice } from '#shared/utils/demo'
import { useActiveUser } from '~/composables/useActiveUser'
import { useQuery } from '@tanstack/vue-query'

type Status = OrderView['status']
const STATUSES: { value: Status | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]
const STATUS_STYLES: Record<Status, { variant: 'success' | 'destructive' | 'outline'; class?: string }> = {
  paid: { variant: 'outline' },
  shipped: { variant: 'outline', class: 'border-accent/40 bg-accent/10 text-accent' },
  delivered: { variant: 'success' },
  cancelled: { variant: 'destructive' },
}
/** Pictures shown in a closed order before the rest are only counted. */
const PREVIEW = 4
/** The most the endpoint returns. */
const LIMIT = 100

const userId = useActiveUser()
const statusFilter = ref<Status | 'all'>('all')

const profileQuery = useQuery(() => ({
  queryKey: ['user', userId.value],
  queryFn: () => $fetch<UserProfileResponse>(`/api/users/${userId.value}`),
  staleTime: 60_000,
}))
const ordersQuery = useQuery(() => ({
  queryKey: ['orders', userId.value],
  queryFn: () => $fetch<UserOrdersResponse>(`/api/users/${userId.value}/orders`, { query: { limit: LIMIT } }),
}))

const user = computed(() => profileQuery.data.value?.user)
const orders = computed(() => ordersQuery.data.value?.orders ?? [])
const visibleOrders = computed(() =>
  statusFilter.value === 'all' ? orders.value : orders.value.filter((order) => order.status === statusFilter.value),
)
const countOf = (status: Status | 'all') =>
  status === 'all' ? orders.value.length : orders.value.filter((order) => order.status === status).length

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const formatDay = (value: string) => day.format(new Date(value))

/** Cancelled orders were never paid for, so they are left out of the amount spent. */
const stats = computed(() => {
  if (!ordersQuery.data.value) return []
  const spent = orders.value
    .filter((order) => order.status !== 'cancelled')
    .reduce((sum, order) => sum + order.totalCents, 0)
  const newest = orders.value[0]
  return [
    { label: 'Orders', value: formatCount(orders.value.length) },
    { label: 'Spent', value: formatPrice(spent) },
    { label: 'Last order', value: newest ? formatDay(newest.createdAt) : 'none' },
  ]
})

function itemCountLabel(order: OrderView) {
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0)
  return `${count} ${count === 1 ? 'item' : 'items'}`
}
</script>

<template>
  <div class="space-y-5">
    <ShopPageHeader title="Orders" :crumbs="[{ label: 'Orders' }]" />
    <ShopProfileCard
      v-if="user"
      :user-id="user.id"
      :name="user.name"
      :details="`${user.email} · ${user.city}, ${user.country} · ${user.tier} tier`"
      :stats="stats"
    />

    <PageSection title="Order history">
      <template #aside>
        <InsightFeatureInsight feature="orders" :trace="ordersQuery.data.value?.trace" />
      </template>

      <ShopListSkeleton v-if="ordersQuery.isPending.value" :rows="4" />
      <ShopErrorAlert
        v-else-if="ordersQuery.isError.value"
        :error="ordersQuery.error.value"
        :on-retry="() => ordersQuery.refetch()"
      />

      <template v-else-if="orders.length">
        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          <UiButton
            v-for="status in STATUSES"
            :key="status.value"
            size="sm"
            :variant="statusFilter === status.value ? 'default' : 'outline'"
            :aria-pressed="statusFilter === status.value"
            @click="statusFilter = status.value"
          >
            {{ status.label }}
            <span class="tabular-nums opacity-70">{{ countOf(status.value) }}</span>
          </UiButton>
        </div>

        <ul v-if="visibleOrders.length" class="space-y-3">
          <li v-for="order in visibleOrders" :key="order.id">
            <details class="group rounded-lg border border-line bg-surface">
              <summary
                class="gm-focus flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-3 rounded-lg p-4 sm:gap-x-6"
              >
                <div class="sm:w-36">
                  <p class="text-sm font-semibold text-ink">Order #{{ order.id }}</p>
                  <p class="text-xs text-ink-muted">{{ formatDay(order.createdAt) }} · {{ itemCountLabel(order) }}</p>
                </div>
                <div class="order-last flex w-full items-center gap-2 sm:order-none sm:w-auto sm:flex-1">
                  <span
                    v-for="item in order.items.slice(0, PREVIEW)"
                    :key="item.productId"
                    class="w-12 overflow-hidden rounded-md border border-line"
                  >
                    <ShopProductImage :product-id="item.productId" :category-id="item.categoryId" />
                  </span>
                  <span v-if="order.items.length > PREVIEW" class="text-xs text-ink-muted tabular-nums">
                    +{{ order.items.length - PREVIEW }}
                  </span>
                </div>
                <div class="ml-auto flex items-center gap-2 sm:gap-3">
                  <UiBadge v-bind="STATUS_STYLES[order.status]" class="capitalize">{{ order.status }}</UiBadge>
                  <span class="text-right text-sm font-semibold tabular-nums text-ink sm:w-24">
                    {{ formatPrice(order.totalCents) }}
                  </span>
                  <UIcon
                    name="i-lucide-chevron-down"
                    class="size-4 text-ink-muted transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </div>
              </summary>
              <ul class="divide-y divide-line border-t border-line px-4 text-sm">
                <li v-for="item in order.items" :key="item.productId" class="flex items-center gap-3 py-3">
                  <span class="w-16 shrink-0 overflow-hidden rounded-md border border-line">
                    <ShopProductImage :product-id="item.productId" :category-id="item.categoryId" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <NuxtLink
                      :to="`/products/${item.productId}`"
                      class="gm-focus rounded-sm font-medium text-ink hover:underline"
                    >
                      {{ productName(item.name) }}
                    </NuxtLink>
                    <p class="text-xs text-ink-muted tabular-nums">
                      {{ item.quantity }} × {{ formatPrice(item.unitPriceCents) }}
                    </p>
                  </div>
                  <span class="font-medium tabular-nums text-ink">
                    {{ formatPrice(item.unitPriceCents * item.quantity) }}
                  </span>
                </li>
              </ul>
            </details>
          </li>
        </ul>

        <UiEmpty v-else title="No orders with this status" description="Choose All to see the other orders.">
          <UiButton variant="outline" size="sm" @click="statusFilter = 'all'">Show all orders</UiButton>
        </UiEmpty>
      </template>

      <UiEmpty v-else title="No orders yet" description="Place an order from the cart and it will appear here.">
        <UiButton to="/catalog">Browse products</UiButton>
      </UiEmpty>
    </PageSection>
  </div>
</template>
