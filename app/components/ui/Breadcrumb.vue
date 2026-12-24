<script setup lang="ts">
/** The last item is the current page. */
defineProps<{ items: { label: string; to?: string }[] }>()
</script>

<template>
  <nav aria-label="Breadcrumb">
    <ol class="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-ink-muted">
      <li v-for="(item, index) in items" :key="index" class="flex min-w-0 items-center gap-1.5">
        <UIcon v-if="index" name="i-lucide-chevron-right" class="size-3.5 shrink-0" aria-hidden="true" />
        <NuxtLink
          v-if="item.to && index < items.length - 1"
          :to="item.to"
          class="gm-focus rounded-sm hover:text-accent hover:underline"
        >
          {{ item.label }}
        </NuxtLink>
        <span v-else class="text-ink" aria-current="page">{{ item.label }}</span>
      </li>
    </ol>
  </nav>
</template>
