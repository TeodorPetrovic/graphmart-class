<script setup lang="ts">
definePageMeta({ layout: 'admin' })
import type { EngineId, RunScenarioResponse, ScenarioInfo, ScenarioListResponse } from '#shared/types/api'
import { shopLinksFor } from '~/pages/lab/.lib/shop-links'

const route = useRoute()
const scenarioId = computed(() => String(route.params.id))
// Awaited so the form is initialised from the scenario during setup, on the server and the client alike.
const {
  data: scenario,
  status,
  error,
  refresh,
} = await useFetch<ScenarioInfo>(() => `/api/lab/scenarios/${scenarioId.value}`)
const { data: scenarioList } = useFetch<ScenarioListResponse>('/api/lab/scenarios')
const params = reactive<Record<string, number | string>>({})
const iterations = ref(5)
const selectedEngines = ref<EngineId[]>([])
const running = ref(false)
const runError = ref('')
const result = ref<RunScenarioResponse | null>(null)

const ordered = computed(() =>
  [...(scenarioList.value?.scenarios ?? [])].sort((a, b) => a.lecture - b.lecture || a.order - b.order),
)
const currentIndex = computed(() => ordered.value.findIndex((item) => item.id === scenarioId.value))
const previous = computed(() => ordered.value[currentIndex.value - 1])
const next = computed(() => ordered.value[currentIndex.value + 1])
const otherEngines = computed(() =>
  (scenario.value?.engines ?? [])
    .filter((item) => item.engine !== 'mysql')
    .map((item) => ENGINE_NAMES[item.engine])
    .join(' and '),
)
const shopLinks = computed(() => (scenario.value ? shopLinksFor(scenario.value.id) : []))

watch(
  scenario,
  (value) => {
    if (!value) return
    for (const key of Object.keys(params)) delete params[key]
    for (const item of value.params) params[item.name] = item.default
    selectedEngines.value = value.engines.map((item) => item.engine)
    result.value = null
    runError.value = ''
  },
  { immediate: true },
)

function setParam(name: string, rawValue: string) {
  const spec = scenario.value?.params.find((item) => item.name === name)
  params[name] = spec?.type === 'number' ? Number(rawValue) : rawValue
}
function setEngine(engine: EngineId, selected: boolean) {
  const others = selectedEngines.value.filter((item) => item !== engine)
  selectedEngines.value = selected ? [...others, engine] : others
}
async function runScenario() {
  running.value = true
  runError.value = ''
  result.value = null
  try {
    result.value = await $fetch<RunScenarioResponse>(`/api/lab/scenarios/${scenarioId.value}/run`, {
      method: 'POST',
      body: { params: { ...params }, iterations: iterations.value, engines: selectedEngines.value },
    })
  } catch (cause) {
    runError.value = apiErrorMessage(cause, 'The comparison could not be run.')
  } finally {
    running.value = false
  }
}
</script>

<template>
  <LoadState :status="status" :error="error" :on-retry="refresh">
    <div v-if="scenario" class="space-y-6">
      <AdminPageHeader :title="scenario.title">
        <template #above>
          <NuxtLink to="/admin/lab" class="gm-focus rounded-sm text-sm text-ink-muted underline hover:text-ink">
            All comparisons
          </NuxtLink>
        </template>
        <p class="max-w-2xl">{{ scenario.question }}</p>
        <p class="text-sm text-ink-muted">
          Class {{ scenario.lecture }}:
          <NuxtLink to="/admin/present" class="gm-focus rounded-sm underline">lecture plan</NuxtLink>
        </p>
        <p v-for="link in shopLinks" :key="link.to" class="text-sm text-ink-muted">
          In the shop:
          <NuxtLink :to="link.to" class="gm-focus rounded-sm text-ink underline">{{ link.label }}</NuxtLink>.
          {{ link.note }}
        </p>
      </AdminPageHeader>

      <div class="grid gap-4 md:grid-cols-2">
        <AdminCard title="With MySQL tables">
          <p class="text-sm">{{ scenario.relationalPain }}</p>
        </AdminCard>
        <AdminCard :title="`With ${otherEngines || 'an index'}`">
          <p class="text-sm">{{ scenario.nosqlWin }}</p>
        </AdminCard>
      </div>

      <AdminCard title="Run it" note="Run times each database on the data loaded here.">
        <form class="space-y-4" @submit.prevent="runScenario">
          <div class="flex flex-wrap gap-3">
            <UiField v-for="param in scenario.params" :key="param.name" :label="param.label" :for="`p-${param.name}`">
              <UiInput
                :id="`p-${param.name}`"
                :model-value="String(params[param.name] ?? param.default)"
                :type="param.type === 'number' ? 'number' : 'text'"
                :min="param.min"
                :max="param.max"
                class="w-36"
                @update:model-value="setParam(param.name, $event)"
              />
            </UiField>
            <UiField label="Runs" for="runs">
              <UiInput
                id="runs"
                :model-value="iterations"
                type="number"
                min="1"
                max="30"
                class="w-20"
                @update:model-value="iterations = Number($event)"
              />
            </UiField>
          </div>
          <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div v-for="{ engine } in scenario.engines" :key="engine" class="flex items-center gap-2">
              <UiCheckbox
                :id="`engine-${engine}`"
                :model-value="selectedEngines.includes(engine)"
                @update:model-value="setEngine(engine, $event)"
              />
              <UiLabel :for="`engine-${engine}`">{{ ENGINE_NAMES[engine] }}</UiLabel>
            </div>
            <UiButton type="submit" class="px-6" :loading="running" :disabled="running || !selectedEngines.length">
              Run
            </UiButton>
          </div>
        </form>
        <div v-if="running" class="grid gap-3 sm:grid-cols-2" aria-busy="true">
          <span class="sr-only">Running</span>
          <UiSkeleton v-for="engine in selectedEngines" :key="engine" class="h-32 bg-line/60" />
        </div>
        <UiAlert v-if="runError" variant="destructive">{{ runError }}</UiAlert>
      </AdminCard>

      <LabScenarioResults v-if="result" :result="result" />
      <LabScenarioQueryPanel :key="scenario.id" :scenario="scenario" :params="params" />

      <AdminCard title="Points to make">
        <ul class="list-inside list-disc space-y-1 text-sm">
          <li v-for="point in scenario.talkingPoints" :key="point">{{ point }}</li>
        </ul>
      </AdminCard>

      <LabSavedMeasurements :scenario="scenario" />

      <nav class="flex flex-wrap justify-between gap-3 text-sm" aria-label="Other comparisons">
        <UiButton
          v-if="previous"
          :to="`/admin/lab/${previous.id}`"
          variant="outline"
          class="h-auto min-h-9 whitespace-normal py-1.5"
        >
          Previous: {{ previous.title }}
        </UiButton>
        <span v-else />
        <UiButton
          v-if="next"
          :to="`/admin/lab/${next.id}`"
          variant="outline"
          class="h-auto min-h-9 whitespace-normal py-1.5"
        >
          Next: {{ next.title }}
        </UiButton>
      </nav>
    </div>
  </LoadState>
</template>
