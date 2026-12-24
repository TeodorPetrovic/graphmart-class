<script setup lang="ts">
import type { EngineId, ScenarioInfo } from '#shared/types/api'
import { fastestEngine, medianFor, savedRunsFor } from '~/pages/lab/.lib/benchmark'

const props = defineProps<{ scenario: ScenarioInfo }>()
const { report, bundled } = useLabReport()

const engines = computed(() => props.scenario.engines.map((item) => item.engine))
const runs = computed(() => savedRunsFor(report.value, props.scenario.id))

/** "From user 1, To user 50", using the same names as the form above. */
function settings(params: Record<string, number | string>): string {
  const named = Object.entries(params).map(([name, value]) => {
    const spec = props.scenario.params.find((item) => item.name === name)
    return `${spec?.label ?? name} ${value}`
  })
  return named.length ? named.join(', ') : 'Default settings'
}

const columns = computed(() => [
  { key: 'settings', label: 'Settings' },
  ...engines.value.map((engine) => ({ key: engine, label: `${ENGINE_NAMES[engine]} ms`, align: 'right' as const })),
  { key: 'runs', label: 'Runs', align: 'right' as const },
  { key: 'match', label: 'Same rows', align: 'right' as const },
])

const rows = computed(() =>
  runs.value.map((run) => ({
    id: JSON.stringify(run.params),
    settings: settings(run.params),
    times: new Map(engines.value.map((engine: EngineId) => [engine, medianFor(run, engine)])),
    fastest: fastestEngine(run),
    runs: run.results.find((item) => item.iterations > 0)?.iterations ?? 0,
    match: run.resultsMatch === null ? 'not checked' : run.resultsMatch ? 'yes' : 'no',
  })),
)
</script>

<template>
  <AdminCard v-if="rows.length" title="Saved measurements" muted>
    <LabSavedRunNotice :report="report" :bundled="bundled" />
    <DataTable :rows="rows" :columns="columns" :row-key="(row) => row.id">
      <template v-for="engine in engines" :key="engine" #[engine]="{ row }">
        <span v-if="row.times.get(engine) === null" class="text-ink-muted">did not finish</span>
        <LabMedian v-else :value="row.times.get(engine) ?? 0" :fastest="row.fastest === engine" />
      </template>
    </DataTable>
    <p class="text-xs text-ink-muted">
      Median after one warm-up per database. Runs with larger settings were repeated fewer times. The highlighted time
      is the lowest in its row.
    </p>
  </AdminCard>
</template>
