<script setup lang="ts">
const props = defineProps<{ productId: number; categoryId?: number }>()

const photo = computed(() =>
  props.categoryId === undefined ? undefined : productPhoto(props.categoryId, props.productId),
)
const failed = ref(false)
watch(photo, () => (failed.value = false))
</script>

<template>
  <!-- Photos have a white background, so the frame stays white in dark mode too. -->
  <span class="flex aspect-square w-full items-center justify-center overflow-hidden rounded-sm bg-white">
    <img
      v-if="photo && !failed"
      :src="photo.src"
      :alt="`Representative photo of a ${photo.kind}`"
      width="600"
      height="600"
      loading="lazy"
      decoding="async"
      class="size-full object-contain"
      @error="failed = true"
    />
    <span v-else class="p-1 text-center text-xs text-zinc-500">No photo</span>
  </span>
</template>
