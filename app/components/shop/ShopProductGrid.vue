<script setup lang="ts">
import type { ProductSummary } from '#shared/types/api'
import { useAddToCart } from '~/composables/useAddToCart'

defineProps<{
  items: { product: ProductSummary; reasons?: string[] }[]
  /** Use beside a sidebar, where there is room for one column less. */
  narrow?: boolean
}>()

const add = useAddToCart()
</script>

<template>
  <ul class="grid grid-cols-2 gap-2 sm:gap-3" :class="narrow ? 'md:grid-cols-3 xl:grid-cols-4' : 'md:grid-cols-4'">
    <ShopProductCard
      v-for="item in items"
      :key="item.product.id"
      :product="item.product"
      :reasons="item.reasons"
      @add="add"
    />
  </ul>
</template>
