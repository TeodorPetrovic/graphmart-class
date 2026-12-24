<script setup lang="ts">
import type { ProductSummary } from '#shared/types/api'
import { formatPrice } from '#shared/utils/demo'

const props = defineProps<{ product: ProductSummary; reasons?: string[] }>()
defineEmits<{ add: [product: ProductSummary] }>()

const name = computed(() => productName(props.product.name))
</script>

<template>
  <li class="flex min-w-0 flex-col rounded-md border border-line bg-surface p-2 sm:p-3">
    <NuxtLink :to="`/products/${product.id}`" class="gm-focus block rounded-sm" tabindex="-1" aria-hidden="true">
      <ShopProductImage :product-id="product.id" :category-id="product.categoryId" />
    </NuxtLink>
    <div class="flex flex-1 flex-col gap-1 pt-3">
      <NuxtLink
        :to="`/products/${product.id}`"
        class="gm-focus line-clamp-2 min-h-10 rounded-sm text-sm font-medium leading-5 text-ink hover:text-accent"
      >
        {{ name }}
      </NuxtLink>
      <p class="text-xs text-ink-muted">
        <template v-if="product.ratingCount">
          Rated {{ product.rating.toFixed(1) }} ({{ product.ratingCount }})
        </template>
        <template v-else>No reviews yet</template>
      </p>
      <p v-if="reasons?.length" class="line-clamp-4 text-xs text-ink-muted sm:line-clamp-3" :title="reasons.join('. ')">
        {{ reasons.join('. ') }}
      </p>
      <p class="mt-auto pt-2 text-lg font-bold tabular-nums text-ink">{{ formatPrice(product.priceCents) }}</p>
      <UiButton
        class="w-full"
        :disabled="!product.stock"
        :aria-label="product.stock ? `Add ${name} to cart` : `${name} is out of stock`"
        @click="$emit('add', product)"
      >
        {{ product.stock ? 'Add to cart' : 'Out of stock' }}
      </UiButton>
    </div>
  </li>
</template>
