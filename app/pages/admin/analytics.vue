<script setup lang="ts">
definePageMeta({ layout: 'admin' })
import type { AnalyticsResponse } from '#shared/types/api'
import { formatPrice } from '#shared/utils/demo'

const { data, status, error, refresh } = await useFetch<AnalyticsResponse>('/api/analytics/dashboard')
const totals = computed(() => {
  const months = data.value?.revenueByMonth ?? []
  const period = months.length ? `${months[0]!.month} to ${months.at(-1)!.month}` : ''
  return [
    { label: 'Revenue', value: formatPrice(months.at(-1)?.runningTotalCents ?? 0), note: period },
    { label: 'Orders', value: formatCount(months.reduce((sum, month) => sum + month.orders, 0)), note: period },
  ]
})
const months = computed(() =>
  (data.value?.revenueByMonth.slice(-24) ?? []).map((item) => ({
    label: item.month,
    value: item.revenueCents,
    display: formatPrice(item.revenueCents),
  })),
)
const categories = computed(() =>
  (data.value?.topCategories ?? []).map((item) => ({
    label: item.name,
    value: item.revenueCents,
    display: formatPrice(item.revenueCents),
  })),
)
const ratings = computed(() =>
  (data.value?.ratingDistribution ?? []).map((item) => ({
    label: `${item.rating} stars`,
    value: item.count,
    display: formatCount(item.count),
  })),
)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader
      title="Sales"
      description="Totals over every order in MongoDB that was not cancelled. Reviews and product views are counted from their own collections."
    >
      <template #actions>
        <InsightFeatureInsight v-if="data" feature="analytics" :trace="data.trace" />
      </template>
    </AdminPageHeader>
    <LoadState :status="status" :error="error" :on-retry="refresh">
      <div v-if="data" class="space-y-4">
        <StatRow :stats="totals" />
        <div class="grid items-start gap-4 lg:grid-cols-2">
          <AdminCard title="Revenue by month, last 24">
            <template #aside>
              <NuxtLink to="/admin/lab/monthly-revenue" class="gm-focus rounded-sm text-sm underline hover:text-accent">
                Compare with MySQL
              </NuxtLink>
            </template>
            <BarList :rows="months" />
          </AdminCard>
          <div class="min-w-0 space-y-4">
            <AdminCard title="Revenue by category" note="The eight categories with the most revenue.">
              <BarList :rows="categories" />
            </AdminCard>
            <AdminCard title="Reviews by rating">
              <BarList :rows="ratings" />
            </AdminCard>
          </div>
          <AdminCard title="Most viewed products">
            <DataTable
              :rows="data.mostViewed"
              :columns="[
                { key: 'name', label: 'Product' },
                { key: 'views', label: 'Views', align: 'right' },
              ]"
              :row-key="(product) => product.productId"
            >
              <template #name="{ row }">
                <NuxtLink :to="`/products/${row.productId}`" class="gm-focus rounded-sm hover:underline">
                  {{ row.name }}
                </NuxtLink>
              </template>
              <template #views="{ row }">{{ formatCount(row.views) }}</template>
            </DataTable>
          </AdminCard>
          <AdminCard title="Customers who spent the most">
            <template #aside>
              <NuxtLink to="/admin/lab/top-spenders" class="gm-focus rounded-sm text-sm underline hover:text-accent">
                Compare with MySQL
              </NuxtLink>
            </template>
            <DataTable
              :rows="data.topCustomers"
              :columns="[
                { key: 'name', label: 'Customer' },
                { key: 'orders', label: 'Orders', align: 'right' },
                { key: 'spentCents', label: 'Spent', align: 'right' },
              ]"
              :row-key="(customer) => customer.userId"
            >
              <template #spentCents="{ row }">{{ formatPrice(row.spentCents) }}</template>
            </DataTable>
          </AdminCard>
        </div>
      </div>
    </LoadState>
  </div>
</template>
