<script setup lang="ts">
import {
  PaginationEllipsis,
  PaginationList,
  PaginationListItem,
  PaginationNext,
  PaginationPrev,
  PaginationRoot,
} from 'reka-ui'
import { buttonVariants } from './button-variants'
import { cn } from './cn'

const props = defineProps<{ page: number; total: number; perPage: number }>()
const emit = defineEmits<{ 'update:page': [value: number] }>()

const cell = cn(buttonVariants({ variant: 'outline' }), 'h-9 min-w-8 px-1.5 tabular-nums sm:min-w-9 sm:px-2')
</script>

<template>
  <PaginationRoot
    :page="props.page"
    :total="props.total"
    :items-per-page="props.perPage"
    :sibling-count="1"
    show-edges
    aria-label="Product pages"
    @update:page="emit('update:page', $event)"
  >
    <PaginationList v-slot="{ items }" class="flex flex-wrap items-center justify-center gap-1">
      <PaginationPrev :class="cell" aria-label="Previous page">
        <UIcon name="i-lucide-chevron-left" class="size-4" aria-hidden="true" />
      </PaginationPrev>
      <template v-for="(item, index) in items" :key="index">
        <PaginationListItem
          v-if="item.type === 'page'"
          :value="item.value"
          :class="cn(cell, 'data-[selected]:border-accent data-[selected]:bg-accent data-[selected]:text-accent-ink')"
        >
          {{ item.value }}
        </PaginationListItem>
        <PaginationEllipsis v-else :index="index" class="px-1 text-ink-muted">…</PaginationEllipsis>
      </template>
      <PaginationNext :class="cell" aria-label="Next page">
        <UIcon name="i-lucide-chevron-right" class="size-4" aria-hidden="true" />
      </PaginationNext>
    </PaginationList>
  </PaginationRoot>
</template>
