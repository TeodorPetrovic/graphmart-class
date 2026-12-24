<script setup lang="ts">
/** Decorative: the person's name is always written next to it. */
const props = withDefaults(defineProps<{ userId: number; size?: 'xs' | 'sm' | 'md' | 'lg' }>(), { size: 'md' })
const SIZES = { xs: 'size-6', sm: 'size-9', md: 'size-12', lg: 'size-16' }
const src = computed(() => avatarSrc(props.userId))
</script>

<template>
  <img :src="src" alt="" width="64" height="64" class="shrink-0 rounded-full" :class="SIZES[size]" />
</template>
