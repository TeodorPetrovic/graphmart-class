<script setup lang="ts">
import { DropdownMenuSubTrigger } from 'reka-ui'
import { cn } from './cn'

const props = withDefaults(defineProps<{ class?: string }>(), {})
</script>

<template>
  <DropdownMenuSubTrigger
    :class="
      cn(
        'gm-focus flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none',
        'focus:bg-surface data-[state=open]:bg-surface',
        props.class,
      )
    "
  >
    <slot />
    <UIcon name="i-lucide-chevron-right" class="ml-auto size-4 text-ink-muted" aria-hidden="true" />
  </DropdownMenuSubTrigger>
</template>
