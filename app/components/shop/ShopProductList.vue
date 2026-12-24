<script setup lang="ts">
import type { ProductSummary } from '#shared/types/api'
import { formatPrice } from '#shared/utils/demo'
import { useAddToCart } from '~/composables/useAddToCart'

const props = withDefaults(
  defineProps<{
    items: { product: ProductSummary; reasons?: string[]; score?: number; peopleCount?: number }[]
    empty: string
    emptyTitle?: string
    showAdd?: boolean
    /** Shows the ranking score and the number of people behind each row. */
    showScore?: boolean
  }>(),
  {
    emptyTitle: 'No products',
    showAdd: true,
  },
)

const add = useAddToCart()
</script>

<template>
  <ul v-if="props.items.length" class="divide-y divide-line">
    <li
      v-for="item in props.items"
      :key="item.product.id"
      class="grid grid-cols-[4rem_minmax(0,1fr)] gap-x-4 gap-y-2 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:items-center"
    >
      <NuxtLink
        :to="`/products/${item.product.id}`"
        class="gm-focus self-start rounded-sm"
        :aria-label="`View ${productName(item.product.name)}`"
      >
        <ShopProductImage :product-id="item.product.id" :category-id="item.product.categoryId" />
      </NuxtLink>
      <div class="min-w-0 space-y-0.5">
        <NuxtLink
          :to="`/products/${item.product.id}`"
          class="gm-focus rounded-sm text-sm font-semibold text-ink hover:underline"
        >
          {{ productName(item.product.name) }}
        </NuxtLink>
        <p class="text-xs text-ink-muted">
          {{ item.product.brand }} · rated {{ item.product.rating.toFixed(1) }} ({{ item.product.ratingCount }}) ·
          {{ item.product.stock ? `${item.product.stock} in stock` : 'Out of stock' }}
        </p>
        <p v-if="item.reasons?.length" class="text-sm text-ink-muted">
          {{ item.reasons.join('. ') }}
        </p>
      </div>
      <div class="col-start-2 flex flex-wrap items-center gap-x-5 gap-y-2 sm:col-start-3 sm:justify-end">
        <dl v-if="props.showScore" class="flex gap-5 text-right tabular-nums">
          <div>
            <dt class="text-xs text-ink-muted">Score</dt>
            <dd class="text-lg font-semibold">{{ item.score }}</dd>
          </div>
          <div>
            <dt class="text-xs text-ink-muted">People</dt>
            <dd class="text-lg font-semibold">{{ item.peopleCount }}</dd>
          </div>
        </dl>
        <div class="flex items-center gap-3 sm:min-w-28 sm:flex-col sm:items-end sm:gap-1.5">
          <span class="text-sm font-semibold tabular-nums">{{ formatPrice(item.product.priceCents) }}</span>
          <UiButton
            v-if="props.showAdd"
            size="sm"
            variant="outline"
            :disabled="!item.product.stock"
            :aria-label="`Add ${productName(item.product.name)} to cart`"
            @click="add(item.product)"
          >
            Add
          </UiButton>
        </div>
      </div>
    </li>
  </ul>
  <UiEmpty v-else :title="props.emptyTitle" :description="props.empty" />
</template>
