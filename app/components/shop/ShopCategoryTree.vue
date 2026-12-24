<script setup lang="ts">
import type { CategoryNode } from '#shared/types/api'

/** Sidebar tree. Only the branch leading to the current category is open. */
defineProps<{ nodes: CategoryNode[]; activeId: number }>()
</script>

<template>
  <ul class="space-y-0.5">
    <li v-for="node in nodes" :key="node.id">
      <NuxtLink
        :to="`/categories/${node.id}`"
        class="gm-focus flex items-baseline justify-between gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-canvas"
        :class="node.id === activeId ? 'bg-canvas font-semibold text-accent' : 'text-ink'"
        :aria-current="node.id === activeId ? 'page' : undefined"
      >
        <span>{{ node.name }}</span>
        <span class="text-xs tabular-nums text-ink-muted">{{ formatCount(node.productCount) }}</span>
      </NuxtLink>
      <ShopCategoryTree
        v-if="node.children.length && findCategory([node], activeId)"
        :nodes="node.children"
        :active-id="activeId"
        class="ml-3 mt-0.5"
      />
    </li>
  </ul>
</template>
