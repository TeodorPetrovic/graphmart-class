<script setup lang="ts">
defineProps<{
  groups: { label: string; items: { label: string; to: string; icon: string }[] }[]
  isActive: (to: string) => boolean
  collapsed?: boolean
}>()
defineEmits<{ go: [] }>()
</script>

<template>
  <nav class="space-y-5 px-2 py-4" aria-label="Admin">
    <div
      v-for="group in groups"
      :key="group.label"
      class="space-y-1"
      :class="collapsed ? 'border-b border-line pb-4 last:border-b-0' : ''"
    >
      <p v-if="!collapsed" class="px-2.5 pb-1 text-xs font-medium text-ink-muted">{{ group.label }}</p>
      <NuxtLink
        v-for="item in group.items"
        :key="item.to"
        :to="item.to"
        class="gm-focus flex min-h-9 items-center gap-2.5 rounded-sm border-l-2 px-2.5 py-2 text-sm"
        :class="[
          isActive(item.to)
            ? 'border-accent bg-accent/10 font-semibold text-ink'
            : 'border-transparent text-ink-muted hover:bg-canvas hover:text-ink',
          collapsed ? 'justify-center' : '',
        ]"
        :aria-current="isActive(item.to) ? 'page' : undefined"
        :title="collapsed ? item.label : undefined"
        :aria-label="collapsed ? item.label : undefined"
        @click="$emit('go')"
      >
        <UIcon :name="item.icon" class="size-4 shrink-0" aria-hidden="true" />
        <span v-if="!collapsed" class="truncate">{{ item.label }}</span>
      </NuxtLink>
    </div>
  </nav>
</template>
