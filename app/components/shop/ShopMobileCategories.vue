<script setup lang="ts">
import type { CategoryNode } from '#shared/types/api'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'

const props = defineProps<{ categories: CategoryNode[]; activeId: number | null }>()

function containsActive(root: CategoryNode) {
  return props.activeId !== null && !!findCategory([root], props.activeId)
}
</script>

<template>
  <nav aria-label="Product categories">
    <h2 class="mb-1 px-3 text-sm font-semibold text-ink">Shop by category</h2>
    <CollapsibleRoot v-for="root in categories" :key="root.id" :default-open="containsActive(root)">
      <CollapsibleTrigger
        class="gm-focus group flex w-full items-center justify-between rounded-sm px-3 py-2 text-left text-sm hover:bg-surface"
        :class="containsActive(root) ? 'font-semibold text-accent' : 'text-ink'"
      >
        {{ root.name }}
        <UIcon name="i-lucide-chevron-down" class="size-4 group-data-[state=open]:rotate-180" aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <NuxtLink
          :to="`/categories/${root.id}`"
          class="gm-focus block rounded-sm py-2 pl-6 pr-3 text-sm text-ink-muted hover:bg-surface"
        >
          All {{ root.name }}
        </NuxtLink>
        <NuxtLink
          v-for="row in flattenCategories(root.children)"
          :key="row.node.id"
          :to="`/categories/${row.node.id}`"
          class="gm-focus block rounded-sm py-2 pr-3 text-sm hover:bg-surface"
          :class="row.node.id === activeId ? 'bg-surface font-semibold text-accent' : 'text-ink-muted'"
          :style="{ paddingLeft: `${24 + row.depth * 12}px` }"
        >
          {{ row.node.name }}
        </NuxtLink>
      </CollapsibleContent>
    </CollapsibleRoot>
  </nav>
</template>
