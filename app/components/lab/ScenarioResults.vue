<script setup lang="ts">
import type { EngineId, EngineRunResult, RunScenarioResponse } from '#shared/types/api'

const props = defineProps<{ result: RunScenarioResponse }>()

const milliseconds = (value: number | null) => (value === null ? '' : value.toFixed(2))
const iterations = computed(() => props.result.results.find((item) => item.iterations > 0)?.iterations ?? 0)
const medians = computed(() =>
  props.result.results.flatMap((item) => (item.ok && item.medianMs !== null ? [item.medianMs] : [])),
)
const isFastest = (item: EngineRunResult) =>
  medians.value.length > 1 && item.ok && item.medianMs === Math.min(...medians.value)
/** Bars share one linear scale, so their lengths compare the way the numbers do. */
const barWidth = (value: number) => `${(value / Math.max(...medians.value)) * 100}%`

const note = computed(
  () =>
    `Measured just now on the data loaded here. Median of ${iterations.value} ${iterations.value === 1 ? 'run' : 'runs'} after one warm-up per database, one database at a time. These times describe this machine and this run, not a general speedup.`,
)

const withRows = computed(() => props.result.results.filter((item) => item.ok))
const tab = ref<string>(withRows.value[0]?.engine ?? 'mysql')
const tabs = computed(() => withRows.value.map((item) => ({ label: ENGINE_NAMES[item.engine], value: item.engine })))
const columnsFor = (item: EngineRunResult) =>
  [...new Set(item.rows.flatMap((row) => Object.keys(row)))].map((key) => ({ key, label: key }))
const rowsOf = (engine: EngineId) => withRows.value.find((item) => item.engine === engine)
</script>

<template>
  <AdminCard title="Times in milliseconds" :note="note">
    <UiAlert v-if="result.resultsMatch === false" variant="warning" title="The databases returned different rows">
      Orders, reviews and follows made in the app reach MongoDB and Neo4j only. Run bun run seed --replace to reset all
      three.
    </UiAlert>
    <p v-else-if="result.resultsMatch === true" class="text-sm font-medium text-success">
      All databases returned the same rows.
    </p>
    <p v-else class="text-sm text-ink-muted">Fewer than two databases answered, so the rows were not compared.</p>

    <ul class="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
      <li
        v-for="item in result.results"
        :key="item.engine"
        class="space-y-3 rounded-md border p-4"
        :class="isFastest(item) ? 'border-accent' : 'border-line'"
      >
        <div class="flex items-baseline justify-between gap-2">
          <h3 class="text-sm font-semibold">{{ ENGINE_NAMES[item.engine] }}</h3>
          <span v-if="isFastest(item)" class="text-xs font-medium text-accent">Lowest median</span>
        </div>
        <template v-if="item.ok && item.medianMs !== null">
          <p class="tabular-nums">
            <span class="text-4xl font-semibold tracking-tight">{{ milliseconds(item.medianMs) }}</span>
            <span class="ml-1 text-sm text-ink-muted">ms median</span>
          </p>
          <div class="h-2.5 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
            <div class="h-full min-w-0.5 rounded-full bg-accent" :style="{ width: barWidth(item.medianMs) }" />
          </div>
          <dl class="space-y-1 text-sm tabular-nums">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-muted">Fastest run</dt>
              <dd>{{ milliseconds(item.minMs) }} ms</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-muted">95th percentile</dt>
              <dd>{{ milliseconds(item.p95Ms) }} ms</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-muted">Rows returned</dt>
              <dd>{{ formatCount(item.rowCount) }}</dd>
            </div>
          </dl>
        </template>
        <p v-else class="text-sm text-danger">{{ item.timedOut ? 'Timed out.' : '' }} {{ item.error }}</p>
      </li>
    </ul>
    <p v-if="medians.length > 1" class="text-xs text-ink-muted">A longer bar is a slower median.</p>

    <UiCollapsible v-if="tabs.length" label="Returned rows (up to 50 per database)">
      <UiTabs v-model="tab" :items="tabs" aria-label="Rows from">
        <template v-for="item in tabs" :key="item.value" #[item.value]>
          <div class="max-h-96 overflow-auto">
            <DataTable
              v-if="rowsOf(item.value)"
              :rows="rowsOf(item.value)!.rows"
              :columns="columnsFor(rowsOf(item.value)!)"
              empty="No rows returned."
            />
          </div>
        </template>
      </UiTabs>
    </UiCollapsible>
  </AdminCard>
</template>
