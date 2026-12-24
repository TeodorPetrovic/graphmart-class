<script setup lang="ts">
import { BEFORE_AFTER } from '#shared/utils/before-after'

const selectedId = ref<string | number>(BEFORE_AFTER[0]!.id)
const selected = computed(() => BEFORE_AFTER.find((example) => example.id === selectedId.value) ?? BEFORE_AFTER[0]!)
const choices = BEFORE_AFTER.map((example) => ({ label: example.title, value: example.id }))
</script>

<template>
  <AdminCard title="Nested SQL queries and their Cypher versions">
    <UiSelect v-model="selectedId" :items="choices" aria-label="Example" class="max-w-md" />
    <p class="font-medium">{{ selected.question }}</p>
    <div class="grid gap-4 lg:grid-cols-2">
      <div class="min-w-0 space-y-2">
        <h3 class="text-sm font-semibold">MySQL</h3>
        <CodeBlock class="lg:h-96" :code="selected.sql.trim()" />
      </div>
      <div class="min-w-0 space-y-2">
        <h3 class="text-sm font-semibold">Neo4j</h3>
        <CodeBlock class="lg:h-96" :code="selected.cypher.trim()" />
      </div>
    </div>
    <p class="text-sm text-ink-muted">{{ selected.changes }}</p>
    <UiButton :to="`/admin/lab/${selected.scenarioId}`" variant="outline" size="sm">Compare their speed</UiButton>
  </AdminCard>
</template>
