<script setup lang="ts">
import type { EngineId, RunScenarioResponse } from '#shared/types/api'
import { ENGINE_NAMES } from '~/utils/engine-names'
import { fastestEngine, medianFor } from '~/pages/lab/.lib/benchmark'

/** One question per row, with the earlier answer in the shop and why the engines differ there. */
interface Case {
  scenarioId: string
  title: string
  params?: Record<string, number | string>
  why: string
}

const CASES: Case[] = [
  {
    scenarioId: 'product-page',
    title: 'One product page',
    why: 'Both read one product quickly at this size. The table schema needs eight tables and attribute joins to return the same fields.',
  },
  {
    scenarioId: 'monthly-revenue',
    title: 'Monthly revenue report',
    why: 'A full-history grouped report with a running total favours SQL here. MongoDB computes the same answer in an aggregation pipeline.',
  },
  {
    scenarioId: 'friends-network',
    title: 'People reachable in five follow steps',
    params: { depth: 5 },
    why: 'Each extra hop multiplies the recursive SQL work. The graph follows stored FOLLOWS edges and the cost grows more slowly.',
  },
  {
    scenarioId: 'shortest-path',
    title: 'Shortest follow path, bound 5',
    params: { maxDepth: 5 },
    why: 'Neo4j stops once the shortest path is found. MySQL builds every level up to the bound first.',
  },
  {
    scenarioId: 'people-you-may-know',
    title: 'People you may know, two hops',
    why: 'Two indexed joins are cheap in SQL. The graph does not win every traversal, especially shallow ones.',
  },
  {
    scenarioId: 'delivery-route',
    title: 'Delivery route across 12 warehouses',
    why: 'A small route network runs faster in SQL here. The Cypher path stays shorter to read.',
  },
]

const { report, bundled } = useLabReport()
const ENGINES: EngineId[] = ['mysql', 'mongo', 'neo4j']

function matches(run: RunScenarioResponse, wanted?: Record<string, number | string>): boolean {
  return Object.entries(wanted ?? {}).every(([key, value]) => run.params[key] === value)
}

function findRun(item: Case): RunScenarioResponse | undefined {
  return [...report.value.results, ...(report.value.scaling ?? [])].find(
    (run) => run.scenarioId === item.scenarioId && matches(run, item.params),
  )
}

const cases = computed(() =>
  CASES.flatMap((item) => {
    const run = findRun(item)
    if (!run) return []
    const times = ENGINES.flatMap((engine) => {
      const ms = medianFor(run, engine)
      return ms === null ? [] : [{ engine, ms, fastest: fastestEngine(run) === engine }]
    })
    return [{ ...item, times, runs: run.results.find((result) => result.ok)?.iterations ?? 0 }]
  }),
)
</script>

<template>
  <AdminCard
    v-if="cases.length"
    title="Where each store fits"
    :note="`Saved measurements, ${bundled ? 'recorded on another computer' : 'from an earlier benchmark run'} with the ${report.scale} data set (${formatTimestamp(report.generatedAt)}). A different machine or data set can change the order.`"
    muted
  >
    <ul class="grid gap-3 lg:grid-cols-2">
      <li v-for="item in cases" :key="item.scenarioId" class="space-y-3 rounded-md border border-line bg-surface p-4">
        <h3 class="text-sm font-semibold">
          <NuxtLink :to="`/admin/lab/${item.scenarioId}`" class="gm-focus rounded-sm underline hover:text-accent">
            {{ item.title }}
          </NuxtLink>
        </h3>
        <dl class="grid grid-cols-2 gap-2">
          <div
            v-for="time in item.times"
            :key="time.engine"
            class="rounded-md border px-3 py-2"
            :class="time.fastest ? 'border-accent bg-accent/10' : 'border-line'"
          >
            <dt class="text-xs text-ink-muted">{{ ENGINE_NAMES[time.engine] }}{{ time.fastest ? ', faster' : '' }}</dt>
            <dd class="text-xl font-semibold tabular-nums">
              {{ time.ms.toFixed(2) }} <span class="text-xs font-normal text-ink-muted">ms</span>
            </dd>
          </div>
        </dl>
        <p class="text-sm">{{ item.why }}</p>
        <p class="text-xs text-ink-muted">Median of {{ item.runs }} runs</p>
      </li>
    </ul>
  </AdminCard>
</template>
