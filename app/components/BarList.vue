<script setup lang="ts">
const props = defineProps<{ rows: { label: string; value: number; display: string }[] }>()
const largest = computed(() => Math.max(1, ...props.rows.map((row) => row.value)))
</script>

<template>
  <ul v-if="rows.length" class="space-y-2 text-sm">
    <li
      v-for="row in rows"
      :key="row.label"
      class="grid grid-cols-[7.5rem_minmax(0,1fr)_6.25rem] items-center gap-3 sm:grid-cols-[8rem_minmax(0,1fr)_7.5rem]"
    >
      <span class="truncate text-ink-muted" :title="row.label">{{ row.label }}</span>
      <span class="h-2.5 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
        <span class="block h-full rounded-full bg-accent" :style="{ width: `${(row.value / largest) * 100}%` }" />
      </span>
      <span class="text-right font-medium tabular-nums">{{ row.display }}</span>
    </li>
  </ul>
  <UiEmpty v-else title="Nothing to show" />
</template>
