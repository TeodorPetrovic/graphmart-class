<script setup lang="ts">
definePageMeta({ layout: 'admin' })
import type { EngineId, ScenarioInfo, ScenarioListResponse } from '#shared/types/api'

const ENGINES: EngineId[] = ['mysql', 'mongo', 'neo4j']
const { data: list, status, error, refresh } = useFetch<ScenarioListResponse>('/api/lab/scenarios')
const { report, bundled } = useLabReport()
const lectures = computed(() =>
  ([1, 2] as const).map((lecture) => ({
    lecture,
    scenarios: (list.value?.scenarios ?? [])
      .filter((scenario) => scenario.lecture === lecture)
      .sort((a, b) => a.order - b.order),
  })),
)

const method = computed(
  () =>
    `Median of ${report.value.iterations} runs after one warm-up per engine, one database at a time. These numbers are measurements of that machine and data set, not general speedups. Run bun run bench to write a new saved run and update docs/BENCHMARKS.md.`,
)

const columns = [
  { key: 'title', label: 'Question' },
  ...ENGINES.map((engine) => ({ key: engine, label: `${ENGINE_NAMES[engine]} ms`, align: 'right' as const })),
]

function medians(scenarioId: string) {
  const results = report.value.results.find((item) => item.scenarioId === scenarioId)?.results ?? []
  return new Map(results.flatMap((r) => (r.ok && r.medianMs !== null ? [[r.engine, r.medianMs] as const] : [])))
}
/** One row per scenario: its title and the saved median time of each database. */
const rows = (scenarios: ScenarioInfo[]) =>
  scenarios.map((scenario) => {
    const times = medians(scenario.id)
    return {
      id: scenario.id,
      title: scenario.title,
      engines: scenario.engines.map((item) => item.engine),
      times,
      fastest: Math.min(...times.values()),
    }
  })
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader
      title="Comparisons"
      description="One question per row, answered by MySQL and by MongoDB or Neo4j. Open a question to run it on the data loaded here."
    />

    <AdminCard title="Saved measurements" muted>
      <LabSavedRunNotice :report="report" :bundled="bundled" />
      <p class="text-sm text-ink-muted">The highlighted time is the lowest median in its row.</p>
      <UiCollapsible label="How the saved run was measured">
        <p class="max-w-prose text-sm text-ink-muted">{{ method }}</p>
      </UiCollapsible>
      <LoadState :status="status" :error="error" :on-retry="refresh">
        <div class="space-y-4">
          <section v-for="group in lectures" :key="group.lecture" class="rounded-lg border border-line bg-surface p-4">
            <h3 class="mb-3 text-base font-semibold">Class {{ group.lecture }}</h3>
            <DataTable :rows="rows(group.scenarios)" :columns="columns" :row-key="(row) => row.id">
              <template #title="{ row }">
                <NuxtLink :to="`/admin/lab/${row.id}`" class="gm-focus rounded-sm underline hover:text-accent">
                  {{ row.title }}
                </NuxtLink>
              </template>
              <template v-for="engine in ENGINES" :key="engine" #[engine]="{ row }">
                <LabMedian
                  v-if="row.times.has(engine)"
                  :value="row.times.get(engine) ?? 0"
                  :fastest="row.times.get(engine) === row.fastest"
                />
                <span v-else class="px-1.5 text-ink-muted" :data-empty="!row.engines.includes(engine) || undefined">
                  {{ row.engines.includes(engine) ? 'not in this run' : 'not compared' }}
                </span>
              </template>
            </DataTable>
          </section>
        </div>
      </LoadState>
    </AdminCard>

    <LabStoreFit />
  </div>
</template>
