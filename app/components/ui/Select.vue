<script setup lang="ts">
import {
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from 'reka-ui'
import { cn } from './cn'

defineOptions({ inheritAttrs: false })

interface Item {
  label: string
  value: string | number
  /** Indents the option in the list, for nested choices such as categories. */
  depth?: number
}

const props = defineProps<{
  modelValue?: string | number
  items: Item[]
  placeholder?: string
  disabled?: boolean
  class?: string
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string | number] }>()

function onChange(value: unknown) {
  if (typeof value === 'string' || typeof value === 'number') emit('update:modelValue', value)
}
</script>

<template>
  <SelectRoot :model-value="props.modelValue" :disabled="props.disabled" @update:model-value="onChange">
    <SelectTrigger
      v-bind="$attrs"
      :class="
        cn(
          'gm-focus flex h-9 w-full items-center justify-between gap-2 rounded-sm border border-line bg-surface px-3 text-left text-sm text-ink disabled:cursor-not-allowed disabled:opacity-50',
          props.class,
        )
      "
    >
      <span class="truncate"><SelectValue :placeholder="props.placeholder" /></span>
      <UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
    </SelectTrigger>
    <SelectPortal>
      <SelectContent
        position="popper"
        :side-offset="4"
        class="z-[70] max-h-[min(20rem,var(--reka-select-content-available-height))] min-w-[var(--reka-select-trigger-width)] overflow-hidden rounded-md border border-line bg-surface text-ink shadow-lg"
      >
        <SelectViewport class="p-1">
          <SelectItem
            v-for="item in props.items"
            :key="String(item.value)"
            :value="item.value"
            class="relative flex cursor-default select-none items-center rounded-sm py-1.5 pr-8 text-sm outline-none data-[highlighted]:bg-canvas data-[state=checked]:font-semibold"
            :style="{ paddingLeft: `${0.5 + (item.depth ?? 0) * 0.75}rem` }"
          >
            <SelectItemText>{{ item.label }}</SelectItemText>
            <SelectItemIndicator class="absolute right-2 flex items-center">
              <UIcon name="i-lucide-check" class="size-4" aria-hidden="true" />
            </SelectItemIndicator>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
