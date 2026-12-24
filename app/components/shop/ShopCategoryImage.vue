<script setup lang="ts">
import type { CategoryNode } from '#shared/types/api'

const props = defineProps<{ category: CategoryNode }>()

/** A category shows the first photo found among itself and its subcategories. */
const photo = computed(() =>
  flattenCategories([props.category])
    .map(({ node }) => productPhoto(node.id, 1))
    .find(Boolean),
)
</script>

<template>
  <span class="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-white">
    <img v-if="photo" :src="photo.src" alt="" width="80" height="80" loading="lazy" class="size-full object-contain" />
  </span>
</template>
