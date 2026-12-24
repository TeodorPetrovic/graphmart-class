<script setup lang="ts">
definePageMeta({ layout: 'admin' })
import type { RebuildResponse, ReconcileResponse, SyncStatusResponse } from '#shared/types/api'

type Check = ReconcileResponse['checks'][number]

const { data, status, error, refresh } = useFetch<SyncStatusResponse>('/api/sync/status')
const loadError = useLoadError(error)
let refreshTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => (refreshTimer = setInterval(() => void refresh(), 3000)))
onBeforeUnmount(() => clearInterval(refreshTimer))

const working = ref(false)
const message = ref('')
const details = ref<string[]>([])
const checks = ref<Check[]>([])
const actionError = ref('')
async function maintain(work: () => Promise<{ message: string; details?: string[]; checks?: Check[] }>) {
  working.value = true
  actionError.value = ''
  message.value = ''
  details.value = []
  checks.value = []
  try {
    const outcome = await work()
    message.value = outcome.message
    details.value = outcome.details ?? []
    checks.value = outcome.checks ?? []
    await refresh()
  } catch (cause) {
    actionError.value = apiErrorMessage(cause, 'The action failed.')
  } finally {
    working.value = false
  }
}
const compareCounts = () =>
  maintain(async () => {
    const result = await $fetch<ReconcileResponse>('/api/sync/reconcile', { method: 'POST' })
    return {
      message: result.checks.every((check) => check.inSync) ? 'The counts match.' : 'Some counts differ.',
      checks: result.checks,
    }
  })
function rebuild() {
  if (!window.confirm('Delete and recreate the data Neo4j copies from MongoDB? This can take a few minutes.')) return
  return maintain(async () => {
    const result = await $fetch<RebuildResponse>('/api/sync/rebuild', { method: 'POST' })
    return {
      message: `Rebuilt in ${(result.ms / 1000).toFixed(1)} s.`,
      details: Object.entries(result.rebuilt).map(([name, count]) => `${name}: ${formatCount(count)}`),
    }
  })
}

const stats = computed(() => {
  if (!data.value) return []
  const { projector, counts } = data.value
  return [
    { label: 'Copier', value: projector.running ? 'Running' : 'Stopped', alert: !projector.running },
    { label: 'Delivery', value: projector.mode === 'change-stream' ? 'Change stream' : 'Checked every second' },
    { label: 'Waiting', value: formatCount(counts.pending), note: 'events' },
    { label: 'Copied', value: formatCount(counts.processed), note: 'events' },
    { label: 'Failed', value: formatCount(counts.failed), note: 'events', alert: counts.failed > 0 },
  ]
})
const delay = (ms: number | null) => (ms === null ? '' : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader
      title="Sync"
      description="Each change is saved in MongoDB with an outbox event. The app reads the event and updates Neo4j."
    />
    <LoadState :status="data ? 'success' : status" :error="loadError" :on-retry="refresh">
      <div v-if="data" class="space-y-4">
        <section class="space-y-3">
          <h2 class="text-base font-semibold">MongoDB to Neo4j</h2>
          <StatRow :stats="stats" />
          <UiAlert v-if="data.projector.mode === 'polling'" title="MongoDB is running as a single server">
            Transactions and change streams need a replica set. Until then the app saves in steps and checks the outbox
            every second. The README explains how to switch.
          </UiAlert>
          <UiAlert v-if="data.projector.lastError" variant="destructive">{{ data.projector.lastError }}</UiAlert>
        </section>

        <AdminCard title="Maintenance">
          <div class="flex flex-wrap gap-2">
            <UiButton variant="outline" :disabled="working" @click="compareCounts">Compare counts</UiButton>
            <UiButton variant="outline" :loading="working" @click="rebuild">Rebuild Neo4j copy</UiButton>
          </div>
          <p v-if="message" role="status" class="text-sm font-medium">{{ message }}</p>
          <DataTable
            v-if="checks.length"
            :rows="checks"
            :columns="[
              { key: 'name', label: 'Data' },
              { key: 'mongoCount', label: 'MongoDB', align: 'right' },
              { key: 'neo4jCount', label: 'Neo4j', align: 'right' },
              { key: 'inSync', label: 'Match', align: 'right' },
            ]"
            :row-key="(check) => check.name"
          >
            <template #mongoCount="{ row }">{{ formatCount(row.mongoCount) }}</template>
            <template #neo4jCount="{ row }">{{ formatCount(row.neo4jCount) }}</template>
            <template #inSync="{ row }">
              <span :class="row.inSync ? 'text-success' : 'font-semibold text-danger'">
                {{ row.inSync ? 'yes' : 'differs' }}
              </span>
            </template>
          </DataTable>
          <ul v-if="details.length" class="text-sm text-ink-muted tabular-nums">
            <li v-for="detail in details" :key="detail">{{ detail }}</li>
          </ul>
          <UiAlert v-if="actionError" variant="destructive">{{ actionError }}</UiAlert>
        </AdminCard>

        <AdminCard title="Recent events" note="Updates every 3 seconds.">
          <DataTable
            :rows="data.recent"
            :columns="[
              { key: 'type', label: 'Event' },
              { key: 'createdAt', label: 'Created' },
              { key: 'state', label: 'State' },
              { key: 'attempts', label: 'Failed tries', align: 'right' },
              { key: 'lagMs', label: 'Delay', align: 'right' },
            ]"
            :row-key="(event) => event.id"
            empty="No events yet. Place an order or write a review."
          >
            <template #createdAt="{ row }">{{ formatTimestamp(row.createdAt) }}</template>
            <template #state="{ row }">
              <span :class="row.error ? 'text-danger' : ''">
                {{ row.error ? row.error : row.processedAt ? 'Copied' : 'Waiting' }}
              </span>
            </template>
            <template #lagMs="{ row }">{{ delay(row.lagMs) }}</template>
          </DataTable>
        </AdminCard>
        <div v-if="data.trace.length" class="rounded-lg border border-line bg-surface p-4 sm:p-5">
          <QueryTracePanel :trace="data.trace" />
        </div>
      </div>
    </LoadState>
  </div>
</template>
