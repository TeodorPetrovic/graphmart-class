<script setup lang="ts">
import { DropdownMenuPortal, DropdownMenuSubContent } from 'reka-ui'
import { cn } from './cn'

const props = defineProps<{ class?: string }>()
</script>

<template>
  <DropdownMenuPortal>
    <DropdownMenuSubContent
      :side-offset="4"
      :class="
        cn(
          'z-50 min-w-44 overflow-hidden rounded-md border border-line bg-canvas p-1 text-ink shadow-lg outline-none',
          props.class,
        )
      "
    >
      <slot />
    </DropdownMenuSubContent>
  </DropdownMenuPortal>
</template>
