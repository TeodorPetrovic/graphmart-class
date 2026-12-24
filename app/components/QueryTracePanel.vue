<script setup lang="ts">
import type { EngineId, QueryTrace } from '#shared/types/api'

const props = defineProps<{ trace: QueryTrace[] | undefined }>()
const total = computed(() => (props.trace ?? []).reduce((sum, entry) => sum + entry.ms, 0))
const LANGUAGE: Record<EngineId, string> = { mysql: 'SQL', mongo: 'MongoDB shell', neo4j: 'Cypher' }
const formatMs = (ms: number) => (ms < 0.01 ? '<0.01' : ms.toFixed(2))
</script>

<template>
  <PageSection
    v-if="trace?.length"
    title="Queries behind this screen"
    note="Each row is one database call the server made for this screen. Open a row to read the exact text sent to the database; comments inside a query explain each step."
  >
    <template #aside>
      <span class="text-sm text-muted tabular-nums">
        {{ trace.length }} {{ trace.length === 1 ? 'query' : 'queries' }}, {{ total.toFixed(1) }} ms
      </span>
    </template>
    <ul class="divide-y divide-default border-y border-default text-sm">
      <li v-for="(entry, index) in trace" :key="index">
        <details>
          <summary class="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <EngineBadge :engine="entry.engine" />
            <span class="grow">{{ entry.operation }}</span>
            <span class="text-muted">{{ LANGUAGE[entry.engine] }}</span>
            <span class="text-muted tabular-nums">{{ formatMs(entry.ms) }} ms</span>
          </summary>
          <CodeBlock class="mb-2" :code="entry.query" />
        </details>
      </li>
    </ul>
  </PageSection>
</template>
