<script setup lang="ts">
definePageMeta({ layout: 'admin' })
import type {
  FulfillmentResponse,
  LogisticsNetworkResponse,
  ProductSearchResponse,
  RouteMetric,
  RouteResponse,
} from '#shared/types/api'
import { DEMO, formatPrice } from '#shared/utils/demo'
import { legsLabel, routeChoices, ROUTE_GOALS } from '#shared/utils/routes'

const METRICS = ROUTE_GOALS.map(({ metric, goal }) => ({ label: goal, value: metric }))
const from = ref(String(DEMO.warehouseFromId))
const to = ref(String(DEMO.warehouseToId))
const productId = ref(String(DEMO.productId))
const metric = ref<string | number>('duration')
const [{ data: network, status: networkStatus, error: networkError }, { data: products }] = await Promise.all([
  useFetch<LogisticsNetworkResponse>('/api/logistics/network'),
  useFetch<ProductSearchResponse>('/api/catalog/products', { query: { pageSize: 48 } }),
])
const routeFor = (goal: RouteMetric) =>
  useFetch<RouteResponse>('/api/logistics/route', { query: { from, to, metric: goal } })
const routes = { duration: routeFor('duration'), distance: routeFor('distance'), hops: routeFor('hops') }
const {
  data: fulfillment,
  status: fulfillmentStatus,
  error: fulfillmentError,
} = useFetch<FulfillmentResponse>('/api/logistics/fulfillment', { query: { productId, warehouseId: to } })

const warehouses = computed(() => network.value?.warehouses ?? [])
const warehouseOptions = computed(() =>
  warehouses.value.map((item) => ({ label: `${item.city}, ${item.name}`, value: String(item.id) })),
)
const productOptions = computed(() =>
  (products.value?.items ?? []).map((item) => ({
    label: `${item.name}, ${formatPrice(item.priceCents)}`,
    value: String(item.id),
  })),
)
const best = computed(() => fulfillment.value?.options[0])
const figures = computed(() => {
  const route = best.value?.route
  if (!route) return []
  return [
    { label: 'Distance', value: `${formatCount(route.distanceKm)} km` },
    { label: 'Driving time', value: `${formatCount(route.durationMin)} minutes` },
    { label: 'Route length', value: legsLabel(route.hops) },
  ]
})
const cities = (stops: { city: string }[]) => stops.map((stop) => stop.city).join(' → ')

const shown = computed(() => routes[metric.value as RouteMetric])
const choices = computed(() =>
  routeChoices({
    duration: routes.duration.data.value?.best,
    distance: routes.distance.data.value?.best,
    hops: routes.hops.data.value?.best,
  }),
)
const routeStatus = computed(() => {
  const statuses = Object.values(routes).map((item) => item.status.value)
  return statuses.find((status) => status === 'error') ?? statuses.find((status) => status !== 'success') ?? 'success'
})
const routeError = computed(() => Object.values(routes).find((item) => item.error.value)?.error.value)

const narrow = useNarrowScreen()
const routeGraph = computed(() =>
  placeWarehouses(shown.value.data.value?.graph ?? { nodes: [], edges: [] }, warehouses.value, narrow.value),
)
const mapGraph = computed(() =>
  placeWarehouses(network.value?.graph ?? { nodes: [], edges: [] }, warehouses.value, narrow.value),
)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Delivery" description="Routes between warehouses, read from Neo4j." />

    <AdminCard
      title="Ship from the best warehouse"
      note="The warehouse with stock that is the shortest distance from the destination."
    >
      <template #aside>
        <InsightFeatureInsight feature="delivery" :trace="shown.data.value?.trace" />
      </template>
      <div class="grid gap-3 sm:grid-cols-2">
        <UiField label="Product">
          <UiCombobox
            v-model="productId"
            :items="productOptions"
            label="Product"
            search-placeholder="Search products"
          />
        </UiField>
        <UiField label="Destination">
          <UiCombobox
            v-model="to"
            :items="warehouseOptions"
            label="Destination"
            search-placeholder="Search warehouses"
          />
        </UiField>
      </div>
      <LoadState :status="fulfillmentStatus" :error="fulfillmentError">
        <div v-if="best" class="space-y-3 rounded-md border border-accent p-4">
          <div>
            <p class="text-sm">
              <span class="text-lg font-semibold">{{ best.name }}</span> has {{ best.quantity }} in stock.
            </p>
            <p class="text-sm text-ink-muted">{{ cities(best.route.stops) }}</p>
          </div>
          <dl class="grid gap-3 sm:grid-cols-3">
            <div v-for="figure in figures" :key="figure.label">
              <dt class="text-xs text-ink-muted">{{ figure.label }}</dt>
              <dd class="text-xl font-semibold tabular-nums">{{ figure.value }}</dd>
            </div>
          </dl>
        </div>
        <UiEmpty v-else title="No warehouse can ship this product there" />
      </LoadState>
    </AdminCard>

    <AdminCard
      title="Compare routes"
      note="One row per goal. The highlighted number is the one that row's route keeps as low as possible."
    >
      <div class="flex flex-wrap items-end gap-3">
        <UiField label="Start" class="w-full sm:w-72">
          <UiCombobox v-model="from" :items="warehouseOptions" label="Start" search-placeholder="Search warehouses" />
        </UiField>
        <UiField label="Draw on the map" class="w-full sm:w-48">
          <UiSelect v-model="metric" :items="METRICS" aria-label="Draw on the map" />
        </UiField>
      </div>
      <LoadState :status="routeStatus" :error="routeError">
        <DataTable
          :rows="choices"
          :columns="[
            { key: 'goal', label: 'Goal' },
            { key: 'stops', label: 'Route' },
            { key: 'durationMin', label: 'Minutes', align: 'right' },
            { key: 'distanceKm', label: 'km', align: 'right' },
            { key: 'hops', label: 'Legs', align: 'right' },
          ]"
          empty="No route between these warehouses."
        >
          <template #stops="{ row }">{{ cities(row.stops) }}</template>
          <template #durationMin="{ row }">
            <span :class="row.metric === 'duration' ? 'rounded-sm bg-accent/15 px-1.5 py-0.5 font-semibold' : ''">
              {{ formatCount(row.durationMin) }}
            </span>
          </template>
          <template #distanceKm="{ row }">
            <span :class="row.metric === 'distance' ? 'rounded-sm bg-accent/15 px-1.5 py-0.5 font-semibold' : ''">
              {{ formatCount(row.distanceKm) }}
            </span>
          </template>
          <template #hops="{ row }">
            <span :class="row.metric === 'hops' ? 'rounded-sm bg-accent/15 px-1.5 py-0.5 font-semibold' : ''">
              {{ row.hops }}
            </span>
          </template>
        </DataTable>
        <p class="text-sm text-ink-muted">The map shows up to four of the best routes for the goal chosen above.</p>
        <ClientOnly>
          <GraphView
            v-if="choices.length"
            :graph="routeGraph"
            :height="narrow ? '520px' : '420px'"
            :edge-labels="false"
          />
        </ClientOnly>
      </LoadState>
    </AdminCard>

    <AdminCard title="All warehouses and routes">
      <LoadState :status="networkStatus" :error="networkError">
        <ClientOnly>
          <GraphView :graph="mapGraph" :height="narrow ? '520px' : '420px'" :edge-labels="false" />
        </ClientOnly>
      </LoadState>
    </AdminCard>
  </div>
</template>
