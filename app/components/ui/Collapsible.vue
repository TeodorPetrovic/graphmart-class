<script setup lang="ts">
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'

/** Detail that stays out of the way until it is asked for. */
defineProps<{ label: string }>()
const open = ref(false)
</script>

<template>
  <CollapsibleRoot v-model:open="open">
    <CollapsibleTrigger
      class="gm-focus flex items-center gap-1.5 rounded-sm text-sm font-medium text-ink hover:text-accent"
    >
      <UIcon
        name="i-lucide-chevron-right"
        class="size-4 shrink-0 transition-transform"
        :class="open ? 'rotate-90' : ''"
        aria-hidden="true"
      />
      {{ label }}
    </CollapsibleTrigger>
    <CollapsibleContent class="pt-3">
      <slot />
    </CollapsibleContent>
  </CollapsibleRoot>
</template>
