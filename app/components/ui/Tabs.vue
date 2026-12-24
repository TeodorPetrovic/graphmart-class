<script setup lang="ts">
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'

const model = defineModel<string>('modelValue', { required: true })
defineProps<{ items: { label: string; value: string }[]; ariaLabel?: string }>()
</script>

<template>
  <TabsRoot :model-value="model" class="space-y-6" @update:model-value="model = String($event)">
    <TabsList :aria-label="ariaLabel" class="inline-flex flex-wrap gap-1 rounded-md border border-line bg-surface p-1">
      <TabsTrigger
        v-for="item in items"
        :key="item.value"
        :value="item.value"
        class="gm-focus rounded-sm px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink data-[state=active]:bg-canvas data-[state=active]:text-ink"
      >
        {{ item.label }}
      </TabsTrigger>
    </TabsList>
    <TabsContent
      v-for="item in items"
      :key="item.value"
      :value="item.value"
      class="gm-focus focus-visible:outline-none"
    >
      <slot :name="item.value" />
    </TabsContent>
  </TabsRoot>
</template>
