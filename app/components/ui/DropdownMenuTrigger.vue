<script setup lang="ts">
import { DropdownMenuTrigger } from 'reka-ui'
import { cn } from './cn'

const props = withDefaults(defineProps<{ asChild?: boolean; class?: string }>(), { asChild: false })
</script>

<template>
  <DropdownMenuTrigger
    :as-child="props.asChild"
    :class="cn('gm-focus inline-flex items-center justify-center gap-2 rounded-sm text-sm', props.class)"
  >
    <slot />
  </DropdownMenuTrigger>
</template>
