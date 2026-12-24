<script setup lang="ts">
import {
  ComboboxAnchor,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxPortal,
  ComboboxRoot,
  ComboboxTrigger,
  ComboboxViewport,
} from 'reka-ui'
import { cn } from './cn'

/** A select whose options can be narrowed by typing. */
const props = defineProps<{
  modelValue: string
  items: { label: string; value: string }[]
  label: string
  searchPlaceholder?: string
  class?: string
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const selected = computed(() => props.items.find((item) => item.value === props.modelValue)?.label ?? '')
function onChange(value: unknown) {
  if (typeof value === 'string') emit('update:modelValue', value)
}
</script>

<template>
  <ComboboxRoot :model-value="modelValue" @update:model-value="onChange">
    <ComboboxAnchor :class="cn('block w-full', props.class)">
      <ComboboxTrigger
        :aria-label="`${label}: ${selected}`"
        class="gm-focus flex h-9 w-full items-center justify-between gap-2 rounded-sm border border-line bg-surface px-3 text-left text-sm text-ink"
      >
        <span class="truncate">{{ selected }}</span>
        <UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
      </ComboboxTrigger>
    </ComboboxAnchor>
    <ComboboxPortal>
      <ComboboxContent
        position="popper"
        :side-offset="4"
        class="z-[70] w-[var(--reka-combobox-trigger-width)] min-w-64 overflow-hidden rounded-md border border-line bg-surface text-ink shadow-lg"
      >
        <ComboboxInput
          auto-focus
          :display-value="() => ''"
          :placeholder="searchPlaceholder ?? 'Search'"
          :aria-label="searchPlaceholder ?? 'Search'"
          class="h-9 w-full border-b border-line bg-transparent px-3 text-sm outline-none"
        />
        <ComboboxViewport class="max-h-72 p-1">
          <ComboboxEmpty class="px-2 py-3 text-sm text-ink-muted">Nothing matches.</ComboboxEmpty>
          <ComboboxItem
            v-for="item in items"
            :key="item.value"
            :value="item.value"
            :text-value="item.label"
            class="relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none data-[highlighted]:bg-canvas data-[state=checked]:font-semibold"
          >
            {{ item.label }}
            <ComboboxItemIndicator class="absolute right-2 flex items-center">
              <UIcon name="i-lucide-check" class="size-4" aria-hidden="true" />
            </ComboboxItemIndicator>
          </ComboboxItem>
        </ComboboxViewport>
      </ComboboxContent>
    </ComboboxPortal>
  </ComboboxRoot>
</template>
