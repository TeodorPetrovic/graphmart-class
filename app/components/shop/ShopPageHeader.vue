<script setup lang="ts">
defineProps<{ title: string; crumbs?: { label: string; to?: string }[]; note?: string }>()
</script>

<template>
  <header class="space-y-2">
    <UiBreadcrumb v-if="crumbs" :items="[{ label: 'Home', to: '/' }, ...crumbs]" />
    <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h1 class="text-2xl font-semibold tracking-tight text-ink">{{ title }}</h1>
      <p v-if="note" class="text-sm text-ink-muted tabular-nums">{{ note }}</p>
    </div>
  </header>
</template>
