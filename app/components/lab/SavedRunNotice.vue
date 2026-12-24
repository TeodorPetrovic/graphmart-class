<script setup lang="ts">
import type { BenchmarkReport, StatsResponse } from '#shared/types/api'
import { scaleCounts } from '~/pages/lab/.lib/benchmark'

/** Says where the saved numbers came from, next to what is loaded here, so they are not confused. */
const props = defineProps<{ report: BenchmarkReport; bundled: boolean }>()
const { data: stats } = useFetch<StatsResponse>('/api/system/stats', { server: false, lazy: true })

const describe = (users: number, products: number, orders: number) =>
  `${formatCount(users)} users, ${formatCount(products)} products, ${formatCount(orders)} orders`

const saved = computed(() => {
  const counts = scaleCounts(props.report.scale)
  const size = counts ? `: ${describe(counts.users, counts.products, counts.orders)}` : ''
  return `${props.report.scale} set${size}`
})
const loaded = computed(() => {
  const mysql = stats.value?.mysql
  return mysql ? describe(mysql.users ?? 0, mysql.products ?? 0, mysql.orders ?? 0) : ''
})
</script>

<template>
  <div class="space-y-3 rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
    <p class="font-semibold text-warning">
      {{
        bundled
          ? 'Recorded earlier on another computer. These are not the times Run measures here.'
          : 'Recorded by an earlier benchmark run. These are not the times Run measures.'
      }}
    </p>
    <dl class="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)]">
      <dt class="text-ink-muted">Saved data set</dt>
      <dd class="font-medium">{{ saved }}</dd>
      <template v-if="loaded">
        <dt class="text-ink-muted">Loaded here now</dt>
        <dd class="font-medium">{{ loaded }}</dd>
      </template>
      <dt class="text-ink-muted">Measured on</dt>
      <dd>{{ report.machine }}, {{ formatTimestamp(report.generatedAt) }}</dd>
    </dl>
  </div>
</template>
