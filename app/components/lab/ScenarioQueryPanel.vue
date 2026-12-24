<script setup lang="ts">
import type { EngineId, ExplainResponse, ScenarioInfo } from '#shared/types/api'

/** The same question written for each database, in matching columns, each with its own query plan. */
const props = defineProps<{ scenario: ScenarioInfo; params: Record<string, number | string> }>()

const plans = reactive<Partial<Record<EngineId, ExplainResponse>>>({})
const errors = reactive<Partial<Record<EngineId, string>>>({})
const explaining = reactive<Partial<Record<EngineId, boolean>>>({})

async function explain(engine: EngineId) {
  explaining[engine] = true
  delete errors[engine]
  try {
    plans[engine] = await $fetch<ExplainResponse>(`/api/lab/scenarios/${props.scenario.id}/explain`, {
      method: 'POST',
      body: { engine, params: { ...props.params } },
    })
  } catch (cause) {
    errors[engine] = apiErrorMessage(cause, 'Could not get the query plan.')
  } finally {
    explaining[engine] = false
  }
}
</script>

<template>
  <AdminCard title="Queries" note="The same question, written for each database.">
    <div class="grid gap-x-4 gap-y-6 lg:grid-cols-2">
      <div v-for="item in scenario.engines" :key="item.engine" class="flex min-w-0 flex-col gap-3">
        <div>
          <h3 class="text-sm font-semibold">{{ ENGINE_NAMES[item.engine] }}</h3>
          <p class="text-sm text-ink-muted">{{ item.label }}</p>
        </div>
        <CodeBlock class="lg:h-80" :code="item.query" />
        <ul v-if="item.notes.length" class="list-inside list-disc text-sm text-ink-muted">
          <li v-for="text in item.notes" :key="text">{{ text }}</li>
        </ul>
        <div>
          <UiButton
            variant="outline"
            size="sm"
            :loading="explaining[item.engine]"
            :aria-label="`Show the query plan for ${ENGINE_NAMES[item.engine]}`"
            @click="explain(item.engine)"
          >
            Show the query plan
          </UiButton>
        </div>
        <UiAlert v-if="errors[item.engine]" variant="destructive">{{ errors[item.engine] }}</UiAlert>
        <template v-if="plans[item.engine]">
          <dl class="divide-y divide-line rounded-md border border-line text-sm">
            <div
              v-for="metric in plans[item.engine]!.metrics"
              :key="metric.label"
              class="flex justify-between gap-4 px-3 py-1.5"
            >
              <dt class="text-ink-muted">{{ metric.label }}</dt>
              <dd class="text-right font-medium tabular-nums">{{ metric.value }}</dd>
            </div>
          </dl>
          <UiCollapsible label="Full plan">
            <CodeBlock :code="plans[item.engine]!.plan" />
          </UiCollapsible>
        </template>
      </div>
    </div>
    <p v-if="Object.keys(plans).length" class="text-xs text-ink-muted">
      Each database reports its own counters, so a counter in one plan has no exact match in another.
    </p>
  </AdminCard>
</template>
