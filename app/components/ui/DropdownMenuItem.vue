<script setup lang="ts">
import { DropdownMenuItem } from 'reka-ui'
import { cn } from './cn'

const props = withDefaults(defineProps<{ asChild?: boolean; disabled?: boolean; class?: string }>(), {
  asChild: false,
  disabled: false,
})
</script>

<template>
  <DropdownMenuItem
    :as-child="props.asChild"
    :disabled="props.disabled"
    :class="
      cn(
        'gm-focus relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none',
        'focus:bg-surface focus:text-ink data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        props.class,
      )
    "
  >
    <slot />
  </DropdownMenuItem>
</template>
